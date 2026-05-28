const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function getMetrics() {
  const res = await fetch(`${API_BASE}/metrics`);
  if (!res.ok) throw new Error("Failed to fetch metrics");
  return res.json();
}

export interface RequestInsightRow {
  endpoint: string;
  result_code: string;
  count: number;
  avg_duration_ms: number;
  last_seen: string;
}

export async function getRequestInsights(): Promise<RequestInsightRow[]> {
  const res = await fetch(`${API_BASE}/insights/requests`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch request insights");
  return res.json();
}

export interface ExceptionInsightRow {
  exception_type: string;
  message: string;
  component: string;
  count: number;
  last_seen: string;
}

export async function getExceptionInsights(): Promise<ExceptionInsightRow[]> {
  const res = await fetch(`${API_BASE}/insights/exceptions`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch exception insights");
  return res.json();
}

export interface TraceInsightRow {
  component: string;
  count: number;
  last_seen: string;
}

export async function getTraceInsights(): Promise<TraceInsightRow[]> {
  const res = await fetch(`${API_BASE}/insights/traces`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch trace insights");
  return res.json();
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function sendChat(history: ChatMessage[]): Promise<ChatMessage[]> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ history }),
  });

  if (!res.ok) throw new Error("Chat request failed");

  const data = await res.json();
  return data.history;
}