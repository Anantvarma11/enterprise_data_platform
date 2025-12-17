from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    Depends,
    HTTPException,
    BackgroundTasks,
)
from app.db.session import get_db
from sqlmodel import Session
from app.services.ingestion import IngestionService

router = APIRouter()


@router.post("/upload")
async def upload_csv(
    file: UploadFile = File(...),
    source_name: str = Form(...),
    background_tasks: BackgroundTasks = None,
    db: Session = Depends(get_db),
):
    """
    Upload a CSV file to be ingested.
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    contents = await file.read()

    service = IngestionService(db)
    try:
        result = await service.process_csv_upload(contents, file.filename, source_name)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sources")
def list_sources(db: Session = Depends(get_db)):
    from app.models.metadata import DataSource

    return db.query(DataSource).all()
