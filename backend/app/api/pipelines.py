from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from app.db.session import get_db
from sqlmodel import Session
from app.models.metadata import Pipeline, PipelineRun, PipelineStatus
from app.services.processing import ProcessingService
from pydantic import BaseModel

router = APIRouter()


class PipelineCreate(BaseModel):
    name: str
    source_id: int
    sql_transformation: str
    target_table: str


@router.post("/", response_model=Pipeline)
def create_pipeline(pipeline_in: PipelineCreate, db: Session = Depends(get_db)):
    # Create metadata
    pipeline = Pipeline(
        name=pipeline_in.name,
        source_id=pipeline_in.source_id,
        status=PipelineStatus.IDLE,
    )
    db.add(pipeline)
    db.commit()
    db.refresh(pipeline)

    return pipeline


@router.post("/{pipeline_id}/run")
def run_pipeline(
    pipeline_id: int,
    sql: str,  # Pass SQL dynamically for MVP experimentation
    target_table: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    pipeline = db.get(Pipeline, pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")

    # Create generic run entry
    run = PipelineRun(pipeline_id=pipeline.id, status=PipelineStatus.RUNNING)
    db.add(run)
    db.commit()

    # For MVP synchronous execution is easier to debug
    # Let's run synchronously to ensure data is ready for dashboard
    try:
        result = ProcessingService.run_sql_transformation(sql, target_table)
        run.status = PipelineStatus.SUCCESS
        run.rows_processed = result.get("rows_affected", 0)
        run.end_time = datetime.utcnow()
        db.add(run)
        db.commit()
        return {"status": "success", "rows": run.rows_processed}
    except Exception as e:
        run.status = PipelineStatus.FAILED
        db.add(run)
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))
