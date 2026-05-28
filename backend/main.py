from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from azure.identity import DefaultAzureCredential
from azure.monitor.query import LogsQueryClient
from dotenv import load_dotenv
import os
from datetime import timedelta
from pydantic import BaseModel
from typing import Literal, List
from agents.log_agent import run_agent


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str
class ChatRequest(BaseModel):
    history: List[ChatMessage]

load_dotenv()

app = FastAPI(title="Log Scanner API")

credential = DefaultAzureCredential()
client = LogsQueryClient(credential)

WORKSPACE_ID = os.getenv("LOG_ANALYTICS_WORKSPACE_ID")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/chat")
def chat(request: ChatRequest):
    updated_history = run_agent([m.dict() for m in request.history])
    return {"history": updated_history}

    
@app.get("/metrics")
def get_metrics():
    try:
        request_query = """
        AppRequests
        | where TimeGenerated > ago(24h)
        | summarize total=count(), success=countif(Success == true)
        """

        response = client.query_workspace(
            WORKSPACE_ID,
            request_query,
            timespan=timedelta(hours=24)
        )

        total = 0
        success = 0

        if response.tables and response.tables[0].rows:
            row = response.tables[0].rows[0]
            total = row[0]
            success = row[1]

        trace_query = """
        AppTraces
        | where TimeGenerated > ago(24h)
        | summarize count()
        """

        trace_res = client.query_workspace(
            WORKSPACE_ID,
            trace_query,
            timespan=timedelta(hours=24)
        )

        traces = 0
        if trace_res.tables and trace_res.tables[0].rows:
            traces = trace_res.tables[0].rows[0][0]

        exception_query = """
        AppExceptions
        | where TimeGenerated > ago(24h)
        | summarize count()
        """

        ex_res = client.query_workspace(
            WORKSPACE_ID,
            exception_query,
            timespan=timedelta(hours=24)
        )

        exceptions = 0
        if ex_res.tables and ex_res.tables[0].rows:
            exceptions = ex_res.tables[0].rows[0][0]

        health = "Healthy"
        if exceptions > 0:
            health = "Warning"
        if exceptions > 10:
            health = "Critical"

        return {
            "requests_24h": total,
            "successful_requests_24h": success,
            "traces_24h": traces,
            "exceptions_24h": exceptions,
            "overall_health": health
        }

    except Exception as e:
        return {
            "requests_24h": 0,
            "successful_requests_24h": 0,
            "traces_24h": 0,
            "exceptions_24h": 0,
            "overall_health": "Error",
            "error": str(e)
        }
    
@app.get("/insights/requests")
def get_request_insights():
    try:
        query = """
        AppRequests
        | where TimeGenerated > ago(24h)
        | summarize 
            count=count(),
            avg_duration_ms=avg(DurationMs),
            last_seen=max(TimeGenerated)
          by Name, ResultCode
        | order by count desc
        | take 10
        """

        response = client.query_workspace(
            WORKSPACE_ID,
            query,
            timespan=timedelta(hours=24)
        )

        rows = []

        if response.tables and response.tables[0].rows:
            for row in response.tables[0].rows:
                rows.append({
                    "endpoint": row[0],
                    "result_code": str(row[1]),
                    "count": row[2],
                    "avg_duration_ms": round(row[3] or 0, 2),
                    "last_seen": str(row[4])
                })

        return rows

    except Exception as e:
        return [{"error": str(e)}]


@app.get("/insights/exceptions")
def get_exception_insights():
    try:
        query = """
        AppExceptions
        | where TimeGenerated > ago(24h)
        | summarize 
            count=count(),
            last_seen=max(TimeGenerated)
          by Type, OuterMessage, AppRoleInstance
        | order by count desc
        | take 10
        """

        response = client.query_workspace(
            WORKSPACE_ID,
            query,
            timespan=timedelta(hours=24)
        )

        rows = []

        if response.tables and response.tables[0].rows:
            for row in response.tables[0].rows:
                rows.append({
                    "exception_type": row[0],
                    "message": row[1],
                    "component": row[2],
                    "count": row[3],
                    "last_seen": str(row[4])
                })

        return rows

    except Exception as e:
        return [{"error": str(e)}]
    
@app.get("/insights/traces")
def get_trace_insights():
    try:
        query = """
        AppTraces
        | where TimeGenerated > ago(24h)
        | summarize 
            count=count(),
            last_seen=max(TimeGenerated)
          by AppRoleInstance
        | order by count desc
        | take 10
        """

        response = client.query_workspace(
            WORKSPACE_ID,
            query,
            timespan=timedelta(hours=24)
        )

        rows = []

        if response.tables and response.tables[0].rows:
            for row in response.tables[0].rows:
                rows.append({
                    "component": row[0],
                    "count": row[1],
                    "last_seen": str(row[2])
                })

        return rows

    except Exception as e:
        return [{"error": str(e)}]