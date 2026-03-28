import os
import uuid
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# Import agent modules — these are copied as-is and must not be modified
from agent.config import AppConfig
from agent.db import InstacartDB
from agent.graph import build_graph
from agent.memory import ConversationMemory
from agent.chart_selector import ChartSpec

# --- App state ---
db: Optional[InstacartDB] = None
compiled_graph = None
config: Optional[AppConfig] = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global db, compiled_graph, config
    config = AppConfig.from_env()
    # InstacartDB only takes db_path; dataset_dir is passed to ensure_ingested
    db = InstacartDB(config.db_path)
    db.ensure_ingested(config.dataset_dir)
    compiled_graph = build_graph(config, db)
    yield

app = FastAPI(title="nLSQL API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session storage
sessions: dict[str, ConversationMemory] = {}


class QueryRequest(BaseModel):
    question: str
    session_id: Optional[str] = None
    max_retries: int = 2


class ChartSpecOut(BaseModel):
    chart_type: str
    x: Optional[str] = None
    y: Optional[str] = None
    title: str = ""


class QueryResponse(BaseModel):
    session_id: str
    sql: Optional[str] = None
    columns: list[str] = []
    rows: list[list] = []
    chart_spec: Optional[ChartSpecOut] = None
    warnings: list[str] = []
    error: Optional[str] = None


@app.get("/api/health")
def health():
    return {"status": "ok", "db": db is not None, "graph": compiled_graph is not None}


@app.post("/api/query", response_model=QueryResponse)
def query(req: QueryRequest):
    # Resolve or create session
    session_id = req.session_id or str(uuid.uuid4())
    if session_id not in sessions:
        sessions[session_id] = ConversationMemory()

    memory = sessions[session_id]
    memory_context = memory.to_prompt_context()

    initial_state = {
        "question": req.question,
        "memory_context": memory_context,
        "plan": "",
        "sql": "",
        "correction_context": "",
        "retry_count": 0,
        "max_retries": req.max_retries,
        "validation_passed": False,
        "df": None,
        "chart_spec": None,
        "error": None,
        "warnings": [],
    }

    try:
        final_state = compiled_graph.invoke(initial_state)
    except Exception as e:
        return QueryResponse(session_id=session_id, error=str(e))

    df = final_state.get("df")
    columns: list[str] = []
    rows: list[list] = []
    if df is not None:
        columns = list(df.columns)
        rows = df.where(df.notna(), None).values.tolist()
        # ConversationMemory.add() takes (question, sql, df: pd.DataFrame)
        memory.add(
            question=req.question,
            sql=final_state.get("sql", ""),
            df=df,
        )

    chart_spec_out: Optional[ChartSpecOut] = None
    raw_chart = final_state.get("chart_spec")
    if raw_chart is not None:
        chart_spec_out = ChartSpecOut(
            chart_type=raw_chart.chart_type,
            x=raw_chart.x,
            y=raw_chart.y,
            title=raw_chart.title or "",
        )

    return QueryResponse(
        session_id=session_id,
        sql=final_state.get("sql"),
        columns=columns,
        rows=rows,
        chart_spec=chart_spec_out,
        warnings=final_state.get("warnings", []),
        error=final_state.get("error"),
    )


@app.delete("/api/session/{session_id}")
def clear_session(session_id: str):
    sessions.pop(session_id, None)
    return {"cleared": session_id}
