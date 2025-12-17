from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.session import create_db_and_tables
from app.api import ingestion, pipelines, query, metrics, warehouse
import logging

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.PROJECT_NAME, openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# CORS
# CORS - Unconditionally enabled for MVP
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    ingestion.router, prefix=f"{settings.API_V1_STR}/ingestion", tags=["ingestion"]
)
app.include_router(
    pipelines.router, prefix=f"{settings.API_V1_STR}/pipelines", tags=["pipelines"]
)
app.include_router(query.router, prefix=f"{settings.API_V1_STR}/query", tags=["query"])
app.include_router(
    metrics.router, prefix=f"{settings.API_V1_STR}/metrics", tags=["metrics"]
)
app.include_router(
    warehouse.router, prefix=f"{settings.API_V1_STR}/warehouse", tags=["warehouse"]
)


@app.on_event("startup")
def on_startup():
    create_db_and_tables()
    logger.info("Database tables created.")


@app.get("/")
def root():
    return {"message": "Enterprise Data Platform API is running", "status": "ok"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
