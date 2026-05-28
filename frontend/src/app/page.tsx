"use client";

import Sidebar from "@/components/Sidebar";
import Chat from "@/components/Chat";
import RequestHealthPanel from "@/components/RequestHealthPanel";
import ExceptionPanel from "@/components/ExceptionHighlightsPanel";
import TracePanel from "@/components/TraceSignalsPanel";

import { useEffect, useState } from "react";
import {
  getMetrics,
  getRequestInsights,
  getExceptionInsights,
  getTraceInsights,
} from "@/lib/api";

export default function Home() {
  const [metrics, setMetrics] = useState({
    requests_24h: 0,
    successful_requests_24h: 0,
    traces_24h: 0,
    exceptions_24h: 0,
    overall_health: "Unknown",
  });

  const [requestInsights, setRequestInsights] = useState<any[]>([]);
  const [exceptionInsights, setExceptionInsights] = useState<any[]>([]);
  const [traceInsights, setTraceInsights] = useState<any[]>([]);

  async function loadData() {
    try {
      const [m, r, e, t] = await Promise.all([
        getMetrics(),
        getRequestInsights(),
        getExceptionInsights(),
        getTraceInsights(),
      ]);

      setMetrics(m);
      setRequestInsights(r);
      setExceptionInsights(e);
      setTraceInsights(t);
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    }
  }

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-screen flex bg-slate-100">
      <Sidebar metrics={metrics} />

      <main className="flex-1 min-w-0 flex flex-col p-4 gap-4">
        {/* Chat */}
        <section className="flex-1 min-h-0 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <Chat />
        </section>

        {/* Panels */}
        <section className="h-64 grid grid-cols-3 gap-4">
          <RequestHealthPanel rows={requestInsights} />
          <ExceptionPanel rows={exceptionInsights} />
          <TracePanel rows={traceInsights} />
        </section>
      </main>
    </div>
  );
}