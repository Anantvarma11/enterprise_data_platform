from fastapi import APIRouter, Depends
from typing import Dict, List, Any
from sqlmodel import Session, select, func
from app.db.session import get_db
from app.models.metadata import (
    IngestionLog,
    Pipeline,
    PipelineRun,
    PipelineStatus,
    DataSource,
)
from sqlalchemy import desc

router = APIRouter()


@router.get("/kpi")
def get_kpis(db: Session = Depends(get_db)):
    """
    Returns high-level KPIs for the dashboard.
    """
    total_ingested = db.exec(select(func.sum(IngestionLog.rows_ingested))).one() or 0
    active_pipelines = (
        db.exec(
            select(func.count(Pipeline.id)).where(
                Pipeline.status == PipelineStatus.RUNNING
            )
        ).one()
        or 0
    )
    total_pipelines = db.exec(select(func.count(Pipeline.id))).one() or 0

    # Calculate avg processing time (mock logic for MVP if no runs, or avg of duration)
    # real logic:
    # avg_duration = db.exec(select(func.avg(PipelineRun.end_time - PipelineRun.start_time)).where(PipelineRun.status == PipelineStatus.SUCCESS)).one()
    # keeping it simple:
    completed_runs = (
        db.exec(
            select(func.count(PipelineRun.id)).where(
                PipelineRun.status == PipelineStatus.SUCCESS
            )
        ).one()
        or 0
    )

    return {
        "kpis": [
            {
                "label": "Total Rows Ingested",
                "value": f"{total_ingested:,}",
                "delta": "Live",
            },
            {
                "label": "Active Pipelines",
                "value": str(active_pipelines),
                "delta": f"of {total_pipelines} total",
            },
            {
                "label": "Completed Jobs",
                "value": str(completed_runs),
                "delta": "All time",
            },
            {
                "label": "Data Sources",
                "value": str(db.exec(select(func.count(DataSource.id))).one() or 0),
                "delta": "Active",
            },
        ]
    }


@router.get("/ingestion-history")
def get_ingestion_history(db: Session = Depends(get_db)):
    """
    Returns ingestion volume over time (grouped by hour/time for the chart).
    For MVP, we just return the raw log entries as points.
    """
    logs = db.exec(
        select(IngestionLog).order_by(desc(IngestionLog.created_at)).limit(50)
    ).all()
    # Reversed to show oldest to newest on chart
    data = []
    for log in reversed(logs):
        data.append(
            {"name": log.created_at.strftime("%H:%M:%S"), "value": log.rows_ingested}
        )
    return data


@router.get("/ingestion-cumulative")
def get_ingestion_cumulative(db: Session = Depends(get_db)):
    """
    Returns cumulative ingestion volume over time.
    """
    logs = db.exec(select(IngestionLog).order_by(IngestionLog.created_at)).all()
    data = []
    total = 0
    for log in logs:
        total += log.rows_ingested
        data.append({"name": log.created_at.strftime("%H:%M:%S"), "value": total})
    # Return last 50 points to keep chart readable if many points
    return data[-50:]


@router.get("/insight")
def get_insight(db: Session = Depends(get_db)):
    """
    Returns a lightweight insight for the dashboard.
    """
    # Insight: Top Data Source by total rows
    top_source = db.exec(
        select(
            DataSource.name, func.sum(IngestionLog.rows_ingested).label("total_rows")
        )
        .join(IngestionLog, DataSource.id == IngestionLog.source_id)
        .group_by(DataSource.name)
        .order_by(desc("total_rows"))
        .limit(1)
    ).first()

    if top_source:
        return {
            "title": "Top Data Source",
            "value": top_source.name,
            "subtext": f"{top_source.total_rows:,} rows total",
        }
    else:
        return {"title": "Top Data Source", "value": "N/A", "subtext": "No data yet"}


@router.get("/pipeline-status")
def get_pipeline_status(db: Session = Depends(get_db)):
    """
    Returns recent pipeline runs.
    """
    runs = db.exec(
        select(PipelineRun).order_by(desc(PipelineRun.start_time)).limit(5)
    ).all()
    # We need to join with Pipeline name, but lazy loading might require attention.
    # explicit join:
    results = []
    for run in runs:
        # manual fetch for simplicity or rely on lazy load if session attached
        pipeline = db.get(Pipeline, run.pipeline_id)
        results.append(
            {
                "name": pipeline.name if pipeline else f"Pipeline {run.pipeline_id}",
                "status": run.status,
                "time": run.start_time.strftime(
                    "%H:%M"
                ),  # relative time formatting happens in frontend usually
            }
        )
    return results
