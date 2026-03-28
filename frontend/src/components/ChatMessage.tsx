import { QueryResponse } from "@/lib/api";
import ResultsTable from "./ResultsTable";
import ChartRenderer from "./ChartRenderer";

interface Message {
  role: "user" | "assistant";
  content: string;
  response?: QueryResponse;
}

export default function ChatMessage({ message }: { message: Message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end mb-4">
        <div className="bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 max-w-[70%] text-sm">
          {message.content}
        </div>
      </div>
    );
  }

  const r = message.response;
  return (
    <div className="flex justify-start mb-4">
      <div className="bg-zinc-800 border border-zinc-700 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[90%] w-full text-sm space-y-3">
        {r?.error && (
          <p className="text-red-400 font-medium">Error: {r.error}</p>
        )}
        {r?.warnings && r.warnings.length > 0 && (
          <div className="text-yellow-400 text-xs space-y-0.5">
            {r.warnings.map((w, i) => <p key={i}>⚠ {w}</p>)}
          </div>
        )}
        {r?.sql && (
          <div>
            <p className="text-zinc-400 text-xs mb-1 uppercase tracking-wide">SQL</p>
            <pre className="bg-zinc-900 rounded p-2 text-xs text-green-300 overflow-x-auto whitespace-pre-wrap">{r.sql}</pre>
          </div>
        )}
        {r?.columns && r.columns.length > 0 && (
          <div>
            <p className="text-zinc-400 text-xs mb-1 uppercase tracking-wide">
              Results ({r.rows.length} rows)
            </p>
            {r.chart_spec && r.chart_spec.chart_type !== "table" && (
              <ChartRenderer
                spec={r.chart_spec}
                columns={r.columns}
                rows={r.rows}
              />
            )}
            <ResultsTable columns={r.columns} rows={r.rows} />
          </div>
        )}
        {!r && <p className="text-zinc-300">{message.content}</p>}
      </div>
    </div>
  );
}
