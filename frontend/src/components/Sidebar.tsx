"use client";

type Metrics = {
  requests_24h: number;
  successful_requests_24h: number;
  traces_24h: number;
  exceptions_24h: number;
  overall_health: string;
};

export default function Sidebar({ metrics }: { metrics: Metrics }) {
  return (
    <aside className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col">
      <div className="mb-6">
        <h1 className="text-sm font-semibold text-slate-900">
          Log Scanner
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Azure log intelligence dashboard
        </p>
      </div>

      <div className="space-y-4 text-sm">
        <Metric label="Requests (24h)" value={metrics.requests_24h} />
        <Metric label="Successful Requests" value={metrics.successful_requests_24h} />
        <Metric label="Traces" value={metrics.traces_24h} />
        <Metric label="Exceptions" value={metrics.exceptions_24h} />

        <div className="pt-2 border-t border-slate-200">
          <p className="text-xs text-slate-500">Overall Health</p>
          <p
            className={`mt-1 font-semibold ${
              metrics.overall_health === "Healthy"
                ? "text-green-600"
                : metrics.overall_health === "Warning"
                ? "text-yellow-600"
                : metrics.overall_health === "Critical"
                ? "text-red-600"
                : "text-slate-600"
            }`}
          >
            {metrics.overall_health}
          </p>
        </div>
      </div>
    </aside>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}