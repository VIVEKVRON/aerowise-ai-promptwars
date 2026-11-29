import React, { useState, useRef, useEffect } from "react";
import { Bot, Send, Route, LayoutGrid, ShieldCheck } from "lucide-react";
import { ChatMessage } from "@/types/aerowise";

interface AssistantPanelProps {
  messages: ChatMessage[];
  isSending: boolean;
  onSendMessage: (text: string) => void;
}

const QUICK_ACTIONS = [
  { label: "Generate Cleanest Commute Route", icon: Route },
  { label: "Calculate Indoor Ventilation Window", icon: LayoutGrid },
  { label: "DIY Air Purifier Instructions", icon: ShieldCheck },
] as const;

function renderFormattedText(text: string) {
  return text.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;
    const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ");
    const content = isBullet ? trimmed.slice(2) : trimmed;

    const parts = content.split(/(\*\*.*?\*\*)/g).map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });

    if (isBullet) {
      return (
        <div key={i} className="flex items-start gap-2 pl-1 text-[13px] leading-relaxed text-slate-200">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>{parts}</span>
        </div>
      );
    }

    return (
      <p key={i} className="text-[13px] leading-relaxed text-slate-200">
        {parts}
      </p>
    );
  });
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  messages,
  isSending,
  onSendMessage,
}) => {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <section
      aria-labelledby="assistant-panel-heading"
      className="flex h-full flex-col rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl"
    >
      {/* Header */}
      <div className="mb-3 flex items-center gap-3 border-b border-[#1E2D45] pb-3">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/15 text-teal-300"
          aria-hidden="true"
        >
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h2 id="assistant-panel-heading" className="text-sm font-semibold text-white">
            AeroWise AI Assistant
          </h2>
          <p className="text-xs text-slate-300">Your personalized smog navigator</p>
        </div>
      </div>

      {/* Chat Stream */}
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="AeroWise AI assistant conversation"
        className="flex-1 space-y-3 overflow-y-auto pr-1"
        style={{ maxHeight: "420px", minHeight: "280px" }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-xl border p-3 ${
              msg.role === "assistant"
                ? "border-[#1E2D45] bg-[#0E1726]"
                : "ml-6 border-emerald-500/30 bg-emerald-500/10"
            }`}
          >
            <div className="space-y-1">{renderFormattedText(msg.content)}</div>
          </div>
        ))}

        {isSending && (
          <div
            role="status"
            aria-label="Generating AI response"
            className="animate-pulse rounded-xl border border-[#1E2D45] bg-[#0E1726] p-3"
          >
            <div className="h-3 w-3/4 rounded bg-slate-700" />
            <div className="mt-2 h-3 w-1/2 rounded bg-slate-700" />
          </div>
        )}
      </div>

      {/* Recommended AI Actions */}
      <div className="mt-3 border-t border-[#1E2D45] pt-3">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-300">
          Recommended AI Actions
        </p>
        <div className="space-y-1.5">
          {QUICK_ACTIONS.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              disabled={isSending}
              onClick={() => onSendMessage(label)}
              className="flex w-full items-center gap-2.5 rounded-lg border border-[#1E2D45] bg-[#0E1726] px-3 py-2 text-left text-xs font-medium text-slate-200 transition hover:border-emerald-500/40 hover:bg-[#17253B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-teal-300" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
        <label htmlFor="chat-prompt-input" className="sr-only">
          Ask AeroWise about smog hacks or daily routine
        </label>
        <input
          id="chat-prompt-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask AeroWise about smog hacks or daily routine..."
          data-testid="chat-input"
          className="flex-1 rounded-xl border border-[#1E2D45] bg-[#0B1220] px-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          data-testid="chat-send-btn"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
};
