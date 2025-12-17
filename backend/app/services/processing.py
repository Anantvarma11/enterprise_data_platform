from sqlalchemy import text
from app.db.session import engine
import logging

logger = logging.getLogger(__name__)


class ProcessingService:
    @staticmethod
    def run_sql_transformation(sql: str, target_table: str = None) -> dict:
        """
        Executes a SQL transformation.
        If target_table is provided, it creates/replaces that table with results.
        """
        try:
            with engine.connect() as connection:
                trans = connection.begin()
                try:
                    if target_table:
                        # Drop if exists
                        connection.execute(text(f"DROP TABLE IF EXISTS {target_table}"))
                        # Create as select
                        create_sql = f"CREATE TABLE {target_table} AS {sql}"
                        connection.execute(text(create_sql))
                        rows = connection.execute(
                            text(f"SELECT COUNT(*) FROM {target_table}")
                        ).scalar()
                    else:
                        # Just execute (e.g. UPDATE/DELETE)
                        result = connection.execute(text(sql))
                        rows = result.rowcount

                    trans.commit()
                    return {
                        "status": "success",
                        "rows_affected": rows,
                        "target_table": target_table,
                    }
                except Exception as e:
                    trans.rollback()
                    raise e
        except Exception as e:
            logger.error(f"Processing failed: {str(e)}")
            raise e
