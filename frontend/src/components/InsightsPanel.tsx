interface InsightsPanelProps {
  title: string;
  rows: string[];
}

export default function InsightsPanel({ title, rows }: InsightsPanelProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col min-h-0">
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      </div>

      <div className="overflow-y-auto min-h-0">
        {rows.length === 0 ? (
          <div className="px-4 py-3 text-xs text-gray-500">No data yet</div>
        ) : (
          <table className="w-full text-xs">
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-gray-100">
                  <td className="px-4 py-2 text-gray-700">{row}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}