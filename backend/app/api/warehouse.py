from fastapi import APIRouter, HTTPException
from app.db.session import engine
from sqlalchemy import text

router = APIRouter()


@router.get("/tables")
def list_tables():
    """
    List all base tables in the public schema.
    """
    try:
        with engine.connect() as connection:
            # Query pg_class/pg_namespace or information_schema
            query = text("""
                SELECT table_name, 
                       (SELECT count(*) FROM information_schema.columns WHERE table_name=t.table_name) as column_count
                FROM information_schema.tables t
                WHERE table_schema = 'public' 
                  AND table_type = 'BASE TABLE'
                ORDER BY table_name;
            """)
            result = connection.execute(query)
            tables = []
            for row in result:
                # Get row count estimate or exact count (limit to raw_ tables for exact count if needed, but estimate is faster)
                # For MVP transparency, let's get exact count for raw_ tables as they are small
                count_query = text(f"SELECT count(*) FROM {row.table_name}")
                row_count = connection.execute(count_query).scalar()

                tables.append(
                    {
                        "name": row.table_name,
                        "columns": row.column_count,
                        "rows": row_count,
                    }
                )
            return tables
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{table_name}/schema")
def get_table_schema(table_name: str):
    """
    Get column details for a table.
    """
    # Sanitize table name (basic check)
    if not table_name.isidentifier():
        raise HTTPException(status_code=400, detail="Invalid table name")

    try:
        with engine.connect() as connection:
            query = text("""
                SELECT column_name, data_type, is_nullable
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :table_name
                ORDER BY ordinal_position;
            """)
            result = connection.execute(query, {"table_name": table_name})
            columns = [dict(zip(result.keys(), row)) for row in result.fetchall()]
            return columns
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{table_name}/preview")
def preview_table(table_name: str):
    """
    Get first 10 rows of a table.
    """
    if not table_name.isidentifier():
        raise HTTPException(status_code=400, detail="Invalid table name")

    try:
        with engine.connect() as connection:
            query = text(f"SELECT * FROM {table_name} LIMIT 10")
            result = connection.execute(query)
            columns = list(result.keys())
            data = [dict(zip(columns, row)) for row in result.fetchall()]
            return {"columns": columns, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
