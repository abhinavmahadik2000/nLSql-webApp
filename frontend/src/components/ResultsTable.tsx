interface Props {
  columns: string[];
  rows: (string | number | null)[][];
}

export default function ResultsTable({ columns, rows }: Props) {
  if (!columns.length) return null;
  const display = rows.slice(0, 300);

  return (
    <div className="overflow-x-auto max-h-64 overflow-y-auto rounded border border-zinc-700 mt-2">
      <table className="min-w-full text-xs text-zinc-200">
        <thead className="sticky top-0 bg-zinc-900">
          <tr>
            {columns.map((c) => (
              <th key={c} className="px-3 py-2 text-left font-semibold text-zinc-400 whitespace-nowrap border-b border-zinc-700">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {display.map((row, i) => (
            <tr key={i} className={i % 2 === 0 ? "bg-zinc-800/40" : ""}>
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-1.5 whitespace-nowrap border-b border-zinc-700/50">
                  {cell === null ? <span className="text-zinc-600">NULL</span> : String(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > 300 && (
        <p className="text-zinc-500 text-xs p-2">{rows.length - 300} more rows not shown</p>
      )}
    </div>
  );
}
