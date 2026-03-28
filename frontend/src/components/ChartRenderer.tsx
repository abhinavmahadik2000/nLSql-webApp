"use client";

import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { ChartSpec } from "@/lib/api";

interface Props {
  spec: ChartSpec;
  columns: string[];
  rows: (string | number | null)[][];
}

const COLORS = ["#6366f1", "#22d3ee", "#f59e0b", "#10b981", "#f43f5e", "#a78bfa", "#fb923c"];

const isIdCol = (col: string) => /^(id|.*_id)$/i.test(col.trim());
const isNumeric = (col: string, data: Record<string, unknown>[]) =>
  data.length > 0 && typeof data[0][col] === "number";

// Prefer name/label columns over raw ID columns for X axis
function resolveXKey(
  specX: string | null,
  columns: string[],
  data: Record<string, unknown>[],
): string {
  // If spec.x is already a non-id column, use it
  if (specX && !isIdCol(specX)) return specX;

  // Prefer columns ending in _name, _label, _title (string cols)
  const nameCol = columns.find(
    (c) => /(_name|_label|_title)$/i.test(c) && !isNumeric(c, data)
  );
  if (nameCol) return nameCol;

  // Fall back to first non-id, non-numeric column
  const catCol = columns.find((c) => !isIdCol(c) && !isNumeric(c, data));
  if (catCol) return catCol;

  return specX || columns[0];
}

// Numeric columns that are codes/ordinals, not measures (bad Y for bar charts)
const isBadYCol = (col: string) =>
  isIdCol(col) || /(_rank|_index|_row_number|_dow|_hod|_dom|_num)$/i.test(col.trim());

// Return the best numeric (Y) column.
// Priority: meaningful measure keyword > spec.y (if not a code) > first numeric non-code col
function resolveYKey(
  specY: string | null,
  columns: string[],
  data: Record<string, unknown>[],
): string {
  // Always prefer an explicit count/total/amount/lines column first
  const measureCol = columns.find(
    (c) => !isBadYCol(c) && isNumeric(c, data) && /count|total|amount|qty|revenue|sales|lines|orders/i.test(c)
  );
  if (measureCol) return measureCol;

  // Use spec.y if it's not an ordinal code
  if (specY && !isBadYCol(specY) && isNumeric(specY, data)) return specY;

  // Fall back: first numeric non-code column
  const numericCols = columns.filter((c) => !isBadYCol(c) && isNumeric(c, data));
  if (numericCols.length > 0) return numericCols[0];

  return specY || columns[1] || columns[0];
}

// Longest label length drives the bottom margin for rotated ticks
function bottomMargin(data: Record<string, unknown>[], xKey: string): number {
  const maxLen = data.reduce((m, d) => {
    const v = String(d[xKey] ?? "");
    return v.length > m ? v.length : m;
  }, 0);
  return Math.max(50, Math.min(maxLen * 5, 130));
}

export default function ChartRenderer({ spec, columns, rows }: Props) {
  const data = rows.map((row) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => (obj[col] = row[i]));
    return obj;
  });

  const xKey = resolveXKey(spec.x, columns, data);
  const yKey = resolveYKey(spec.y, columns, data);
  const bMargin = bottomMargin(data, xKey);

  const common = { data, margin: { top: 8, right: 24, left: 8, bottom: bMargin } };

  let chart: React.ReactNode;
  switch (spec.chart_type) {
    case "bar":
      chart = (
        <BarChart {...common}>
          <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
          <XAxis dataKey={xKey} tick={{ fill: "#a1a1aa", fontSize: 11 }} angle={-30} textAnchor="end" />
          <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46" }} />
          <Legend verticalAlign="top" wrapperStyle={{ color: "#a1a1aa", paddingBottom: 8 }} />
          <Bar dataKey={yKey} fill="#6366f1" radius={[3, 3, 0, 0]} />
        </BarChart>
      );
      break;
    case "line":
      chart = (
        <LineChart {...common}>
          <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
          <XAxis dataKey={xKey} tick={{ fill: "#a1a1aa", fontSize: 11 }} angle={-30} textAnchor="end" />
          <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46" }} />
          <Legend verticalAlign="top" wrapperStyle={{ color: "#a1a1aa", paddingBottom: 8 }} />
          <Line type="monotone" dataKey={yKey} stroke="#6366f1" dot={false} strokeWidth={2} />
        </LineChart>
      );
      break;
    case "pie":
      chart = (
        <PieChart margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <Pie data={data} dataKey={yKey} nameKey={xKey} cx="50%" cy="50%" outerRadius={100} label>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46" }} />
          <Legend verticalAlign="top" wrapperStyle={{ color: "#a1a1aa", paddingBottom: 8 }} />
        </PieChart>
      );
      break;
    case "scatter":
      chart = (
        <ScatterChart {...common}>
          <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
          <XAxis dataKey={xKey} tick={{ fill: "#a1a1aa", fontSize: 11 }} name={xKey} />
          <YAxis dataKey={yKey} tick={{ fill: "#a1a1aa", fontSize: 11 }} name={yKey} />
          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46" }} cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={data} fill="#6366f1" />
        </ScatterChart>
      );
      break;
    default:
      return null;
  }

  // Total height = fixed chart area (240) + dynamic bottom margin for rotated labels
  const containerHeight = 240 + bMargin;

  return (
    <div className="w-full mt-2 mb-2">
      {spec.title && <p className="text-zinc-400 text-xs mb-1">{spec.title}</p>}
      <div style={{ width: "100%", height: containerHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          {chart as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
