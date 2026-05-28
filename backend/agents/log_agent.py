import os
import json
from openai import AzureOpenAI
from dotenv import load_dotenv

from datetime import timedelta
from azure.identity import DefaultAzureCredential
from azure.monitor.query import LogsQueryClient

# -----------------------------
# Setup
# -----------------------------
load_dotenv(override=True)

credential = DefaultAzureCredential()
client_logs = LogsQueryClient(credential)

WORKSPACE_ID = os.getenv("LOG_ANALYTICS_WORKSPACE_ID")

client_ai = AzureOpenAI(
    api_key=os.getenv("AZURE_OPENAI_API_KEY"),
    api_version="2024-02-01",
    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT")
)

MODEL = os.getenv("AZURE_CHAT_DEPLOYMENT", "rag-chat-model")


# -----------------------------
# TOOL FUNCTIONS
# -----------------------------

def get_health_summary():
    query = """
    AppRequests
    | where TimeGenerated > ago(24h)
    | summarize 
        total=count(),
        failures=countif(Success == false),
        avg_duration=avg(DurationMs)
    """

    res = client_logs.query_workspace(WORKSPACE_ID, query, timespan=timedelta(hours=24))

    if not res.tables:
        return {"type": "health", "error": "No data"}

    row = res.tables[0].rows[0]

    return {
        "type": "health",
        "total_requests": row[0],
        "failures": row[1],
        "avg_latency_ms": round(row[2] or 0, 2)
    }


def get_request_summary():
    query = """
    AppRequests
    | where TimeGenerated > ago(24h)
    | summarize count=count() by Name
    | order by count desc
    | take 5
    """

    res = client_logs.query_workspace(WORKSPACE_ID, query, timespan=timedelta(hours=24))

    if not res.tables:
        return {"type": "requests", "top_endpoints": []}

    return {
        "type": "requests",
        "top_endpoints": [
            {"name": r[0], "count": r[1]} for r in res.tables[0].rows
        ]
    }


def get_exception_summary():
    query = """
    AppExceptions
| where TimeGenerated > ago(7d)
| join kind=leftouter (
    AppRequests
    | where TimeGenerated > ago(7d)
    | project OperationId, Name, ResultCode, DurationMs
) on OperationId
| project
    Type,
    OuterMessage,
    Name,
    ResultCode,
    DurationMs
    """

    res = client_logs.query_workspace(WORKSPACE_ID, query, timespan=timedelta(hours=24))

    if not res.tables:
        return {"type": "exceptions", "top_exceptions": []}

    return {
        "type": "exceptions",
        "top_exceptions": [
            {"type": r[0], "count": r[1]} for r in res.tables[0].rows
        ]
    }


def get_trace_summary():
    query = """
    AppTraces
    | where TimeGenerated > ago(24h)
    | summarize count=count() by AppRoleInstance
    | order by count desc
    | take 5
    """

    res = client_logs.query_workspace(WORKSPACE_ID, query, timespan=timedelta(hours=24))

    if not res.tables:
        return {"type": "traces", "top_components": []}

    return {
        "type": "traces",
        "top_components": [
            {"component": r[0], "count": r[1]} for r in res.tables[0].rows
        ]
    }


# -----------------------------
# TOOL REGISTRY
# -----------------------------
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_health_summary",
            "description": "Get system health summary",
            "parameters": {"type": "object", "properties": {}}
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_request_summary",
            "description": "Get request insights",
            "parameters": {"type": "object", "properties": {}}
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_exception_summary",
            "description": "Get exception insights",
            "parameters": {"type": "object", "properties": {}}
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_trace_summary",
            "description": "Get trace insights",
            "parameters": {"type": "object", "properties": {}}
        }
    }
]


# -----------------------------
# TOOL EXECUTION
# -----------------------------
def run_tool(name):
    if name == "get_health_summary":
        return get_health_summary()
    if name == "get_request_summary":
        return get_request_summary()
    if name == "get_exception_summary":
        return get_exception_summary()
    if name == "get_trace_summary":
        return get_trace_summary()

    return {"error": "Unknown tool"}


# -----------------------------
# MAIN AGENT
# -----------------------------
def run_agent(history):

    system_prompt = """
You are an advanced log intelligence assistant.

You MUST use tools before answering.

Analyze telemetry and provide clear, structured insights.

Respond in a clean, readable format like this:

System Status:
<one line summary>

Key Observations:
- bullet
- bullet

Request Insights:
- bullet
- bullet

Exception Insights:
- bullet OR None

Trace Insights:
- bullet

Potential Issues:
- bullet OR None

Likely Cause:
- explanation OR "No root cause detected"

RULES:
- Do NOT use markdown symbols like ## or **
- Do NOT write everything in one paragraph
- Use clear sections and bullet points
- Keep it readable for humans
"""

    messages = [{"role": "system", "content": system_prompt}] + history

    # Initial call (auto tool selection — same as working agent)
    response = client_ai.chat.completions.create(
        model=MODEL,
        messages=messages,
        tools=TOOLS,
        tool_choice="auto"
    )

    # Tool execution loop
    while response.choices[0].finish_reason == "tool_calls":
        assistant_msg = response.choices[0].message
        tool_msgs = []

        for tool_call in assistant_msg.tool_calls:
            result = run_tool(tool_call.function.name)

            tool_msgs.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(result)
            })

        messages.append(assistant_msg)
        messages.extend(tool_msgs)

        response = client_ai.chat.completions.create(
            model=MODEL,
            messages=messages,
            tools=TOOLS
        )

    # Final response
    reply = response.choices[0].message.content

    if not reply:
        reply = "⚠️ No response generated"

    return history + [
        {"role": "assistant", "content": reply}
    ]