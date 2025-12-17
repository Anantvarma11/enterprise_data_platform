from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from app.db.session import engine
from typing import List, Dict, Any

router = APIRouter()


class QueryRequest(BaseModel):
    sql: str


class QueryResponse(BaseModel):
    columns: List[str]
    data: List[Dict[str, Any]]


@router.post("/execute", response_model=QueryResponse)
def execute_query(request: QueryRequest):
    """
    Execute a read-only SQL query for analytics.
    """
    # Basic safety check for MVP
    unsafe_keywords = [
        "DROP",
        "DELETE",
        "TRUNCATE",
        "ALTER",
        "INSERT",
        "UPDATE",
        "GRANT",
    ]
    if any(keyword in request.sql.upper() for keyword in unsafe_keywords):
        raise HTTPException(
            status_code=400, detail="Only SELECT queries are allowed here."
        )

    try:
        with engine.connect() as connection:
            result = connection.execute(text(request.sql))
            columns = list(result.keys())
            data = [dict(zip(columns, row)) for row in result.fetchall()]
            return {"columns": columns, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
