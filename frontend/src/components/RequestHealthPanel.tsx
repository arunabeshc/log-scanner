import type { RequestInsightRow } from "@/lib/api";

interface Props {
  rows: RequestInsightRow[];
}

export default function RequestHealthPanel({ rows }: Props) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 overflow-hidden">
      <h3 className="text-sm font-semibold text-slate-800">Request Health</h3>

      <div className="mt-3 overflow-y-auto max-h-44">
        {rows.length === 0 ? (
          <p className="text-xs text-slate-500">No request data found</p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="py-2 pr-2">Endpoint</th>
                <th className="py-2 pr-2">Code</th>
                <th className="py-2 pr-2">Count</th>
                <th className="py-2 pr-2">Avg ms</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-b border-slate-100 last:border-0">
                  <td className="py-2 pr-2 text-slate-700 truncate max-w-[160px]">
                    {row.endpoint}
                  </td>
                  <td className="py-2 pr-2 text-slate-700">{row.result_code}</td>
                  <td className="py-2 pr-2 text-slate-700">{row.count}</td>
                  <td className="py-2 pr-2 text-slate-700">
                    {row.avg_duration_ms}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}