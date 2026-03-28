const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface ChartSpec {
  chart_type: "bar" | "line" | "pie" | "scatter" | "histogram" | "table";
  x: string | null;
  y: string | null;
  title: string;
}

export interface QueryResponse {
  session_id: string;
  sql: string | null;
  columns: string[];
  rows: (string | number | null)[][];
  chart_spec: ChartSpec | null;
  warnings: string[];
  error: string | null;
}

export async function runQuery(
  question: string,
  sessionId: string | null
): Promise<QueryResponse> {
  const res = await fetch(`${API_BASE}/api/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, session_id: sessionId }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json();
}

export async function clearSession(sessionId: string): Promise<void> {
  await fetch(`${API_BASE}/api/session/${sessionId}`, { method: "DELETE" });
}
