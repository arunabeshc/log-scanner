"use client";

import { useEffect, useRef, useState } from "react";
import { sendChat, type ChatMessage } from "@/lib/api";

const INITIAL_MESSAGE: ChatMessage = {
  role: "assistant",
  content:
    "Hello. Ask about failures, exceptions, job runs, slow endpoints, or overall system health.",
};

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSend() {
    const value = input.trim();
    if (!value || loading) return;

    const newHistory: ChatMessage[] = [
      ...messages,
      { role: "user", content: value },
    ];

    setMessages(newHistory);
    setInput("");
    setLoading(true);

    try {
      const updated = await sendChat(newHistory);
      setMessages(updated);
    } catch {
      setMessages([
        ...newHistory,
        {
          role: "assistant",
          content:
            "⚠️ Something went wrong while querying the log scanner backend.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Log Intelligence Assistant
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Powered by Azure Monitor + Application Insights + Azure OpenAI
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-slate-50 px-6 py-6 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-800"
              }`}
            >
              {/* ✅ FIX: preserve formatting */}
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
          </div>
        ))}

        {/* Loading */}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
              Thinking...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 bg-white px-6 py-4">
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask about logs, failures, jobs, or system health..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="rounded-xl bg-slate-900 px-4 py-3 text-sm text-white disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}