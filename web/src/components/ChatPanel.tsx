"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Role = "user" | "assistant" | "system";
type Message = {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
};

export default function ChatPanel({ noteId }: { noteId: string | null }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Reset conversation when the note changes
  useEffect(() => {
    setMessages([]);
    setInput("");
    setIsTyping(false);
  }, [noteId]);

  // Load persisted minimized state (per session/device)
  useEffect(() => {
    try {
      const v = localStorage.getItem("chatpanel:minimized");
      if (v === "1") setIsMinimized(true);
    } catch {}
  }, []);

  function toggleMinimized() {
    setIsMinimized((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("chatpanel:minimized", next ? "1" : "0");
      } catch {}
      return next;
    });
  }

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight + 1000;
  }, [messages, isTyping]);

  const canSend = useMemo(() => {
    return !!noteId && input.trim().length > 0 && !isTyping;
  }, [noteId, input, isTyping]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void onSend();
    }
  }

  async function onSend() {
    if (!canSend) return;
    const text = input.trim();
    setInput("");
    const userMsg: Message = {
      id: `m_${Date.now()}_u`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    // UI-only placeholder assistant response to demonstrate the flow
    setIsTyping(true);
    await new Promise((r) => setTimeout(r, 650));
    const assistantMsg: Message = {
      id: `m_${Date.now()}_a`,
      role: "assistant",
      content: "This is a placeholder response. Wire this panel to your backend (e.g., /api/notes/[id]/ask) to get real answers.",
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setIsTyping(false);
  }

  const asideBase = "border-l border-black/10 dark:border-white/10 flex flex-col transition-[width,padding] duration-200 ease-in-out";
  const asideWide = "w-[28rem] max-w-[34rem] min-w-[20rem] p-4";
  const asideNarrow = "w-10 p-2 items-center";

  return (
    <aside className={`${asideBase} ${isMinimized ? asideNarrow : asideWide}`}>
      {isMinimized ? (
        <div className="flex-1 flex flex-col items-center gap-2">
          <button
            onClick={toggleMinimized}
            title="Expand assistant"
            className="h-8 w-8 rounded-md border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/10 hover:bg-white/80 dark:hover:bg-white/15 text-sm"
          >
            ❯
          </button>
          <div className="text-[10px] text-gray-500 rotate-90 whitespace-nowrap mt-4">Assistant</div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded bg-black/5 dark:bg-white/10 grid place-items-center text-xs">AI</div>
              <div className="text-sm font-medium">Assistant</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-[10px] text-gray-500 mr-1">
                {noteId ? `Note ${noteId.slice(0, 6)}…` : "No note selected"}
              </div>
              <button
                onClick={toggleMinimized}
                title="Minimize"
                className="px-2 py-1 text-xs rounded border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10"
              >
                Minimize
              </button>
            </div>
          </div>

          {/* Transcript */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto pr-1 space-y-3"
          >
            {messages.length === 0 ? (
              <div className="text-xs text-gray-500 mt-6">
                Start a conversation about the current note. This is UI-only.
              </div>
            ) : null}

            {messages.map((m) => (
              <MessageBubble key={m.id} role={m.role} content={m.content} />
            ))}

            {isTyping ? <TypingBubble /> : null}
          </div>

          {/* Composer */}
          <div className="mt-3 border-t border-black/10 dark:border-white/10 pt-3">
            <div className="rounded-md border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/5 focus-within:ring-1 focus-within:ring-blue-500">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={noteId ? "Ask a question…" : "Select a note to chat"}
                className="w-full resize-none bg-transparent p-2 text-sm outline-none placeholder:text-gray-400"
                rows={3}
                disabled={!noteId || isTyping}
              />
              <div className="flex items-center justify-between px-2 pb-2">
                <div className="text-[10px] text-gray-500">Enter to send • Shift+Enter for new line</div>
                <button
                  onClick={onSend}
                  disabled={!canSend}
                  className="px-2 py-1 text-xs rounded bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}

function MessageBubble({ role, content }: { role: Role; content: string }) {
  const isUser = role === "user";
  const isAssistant = role === "assistant";
  return (
    <div className={`flex items-start gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser ? (
        <div className="h-6 w-6 flex-shrink-0 rounded-full bg-emerald-600 text-white grid place-items-center text-[10px]">AI</div>
      ) : null}
      <div
        className={
          "max-w-[80%] rounded-md px-3 py-2 text-sm whitespace-pre-wrap " +
          (isUser
            ? "bg-blue-600 text-white"
            : isAssistant
            ? "bg-black/5 dark:bg-white/10 text-inherit"
            : "bg-amber-100 text-amber-900")
        }
      >
        {content}
      </div>
      {isUser ? (
        <div className="h-6 w-6 flex-shrink-0 rounded-full bg-blue-600 text-white grid place-items-center text-[10px]">U</div>
      ) : null}
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-start gap-2">
      <div className="h-6 w-6 flex-shrink-0 rounded-full bg-emerald-600 text-white grid place-items-center text-[10px]">AI</div>
      <div className="bg-black/5 dark:bg-white/10 rounded-md px-3 py-2">
        <div className="flex items-center gap-1">
          <Dot />
          <Dot className="animation-delay-150" />
          <Dot className="animation-delay-300" />
        </div>
      </div>
    </div>
  );
}

function Dot({ className = "" }: { className?: string }) {
  return (
    <span
      className={
        "inline-block h-1.5 w-1.5 rounded-full bg-gray-500 animate-bounce " + className
      }
      style={{ animationDuration: "1s" }}
    />
  );
}

