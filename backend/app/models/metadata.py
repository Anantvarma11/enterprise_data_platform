from datetime import datetime
from typing import Optional, List, Dict
from sqlmodel import SQLModel, Field, Column, JSON, Relationship
from enum import Enum


class DataSourceType(str, Enum):
    CSV = "csv"
    API = "api"
    STREAM = "stream"


class PipelineStatus(str, Enum):
    IDLE = "idle"
    RUNNING = "running"
    FAILED = "failed"
    SUCCESS = "success"


class DataSource(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    type: DataSourceType
    config: Dict = Field(default={}, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)

    pipelines: List["Pipeline"] = Relationship(back_populates="source")


class Pipeline(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    source_id: int = Field(foreign_key="datasource.id")
    schedule_cron: Optional[str] = None
    status: PipelineStatus = Field(default=PipelineStatus.IDLE)
    last_run: Optional[datetime] = None

    source: Optional[DataSource] = Relationship(back_populates="pipelines")
    runs: List["PipelineRun"] = Relationship(back_populates="pipeline")


class PipelineRun(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    pipeline_id: int = Field(foreign_key="pipeline.id")
    start_time: datetime = Field(default_factory=datetime.utcnow)
    end_time: Optional[datetime] = None
    status: PipelineStatus = Field(default=PipelineStatus.RUNNING)
    metrics: Dict = Field(default={}, sa_column=Column(JSON))
    rows_processed: int = 0

    pipeline: Optional[Pipeline] = Relationship(back_populates="runs")


class IngestionLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    source_id: int = Field(foreign_key="datasource.id")
    filename: str
    rows_ingested: int
    created_at: datetime = Field(default_factory=datetime.utcnow)
