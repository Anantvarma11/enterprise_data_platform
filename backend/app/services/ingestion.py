import pandas as pd
from app.db.session import engine
from app.models.metadata import DataSource, DataSourceType, IngestionLog
from sqlmodel import Session, select
import logging

logger = logging.getLogger(__name__)


class IngestionService:
    def __init__(self, db: Session):
        self.db = db

    async def process_csv_upload(
        self, file_content: bytes, filename: str, source_name: str
    ) -> dict:
        """
        Reads a CSV, detects schema, and loads it into a raw_ table.
        """
        try:
            # 1. Create Data Source Entry if not exists
            statement = select(DataSource).where(DataSource.name == source_name)
            existing = self.db.exec(statement).first()
            if not existing:
                source = DataSource(
                    name=source_name,
                    type=DataSourceType.CSV,
                    config={"filename": filename},
                )
                self.db.add(source)
                self.db.commit()
                self.db.refresh(source)
            else:
                source = existing

            # 2. Parse CSV
            from io import BytesIO

            df = pd.read_csv(BytesIO(file_content))

            # Basic validation: Check if empty
            if df.empty:
                raise ValueError("CSV is empty")

            # 3. Write to Postgres (Raw Zone)
            safe_name = "".join(
                c for c in source_name if c.isalnum() or c == "_"
            ).lower()
            table_name = f"raw_{source.id}_{safe_name}"

            # Add metadata columns
            df["_ingested_at"] = pd.Timestamp.utcnow()
            df["_source_id"] = source.id

            # Write to DB
            df.to_sql(
                table_name,
                engine,
                if_exists="append",  # Append for incremental MVP
                index=False,
                chunksize=1000,
            )

            # 4. Log the ingestion event
            log_entry = IngestionLog(
                source_id=source.id, filename=filename, rows_ingested=len(df)
            )
            self.db.add(log_entry)
            self.db.commit()

            logger.info(f"Ingested {len(df)} rows into {table_name}")

            return {
                "status": "success",
                "source_id": source.id,
                "table_name": table_name,
                "rows_ingested": len(df),
            }

        except Exception as e:
            logger.error(f"Ingestion failed: {str(e)}")
            raise e
