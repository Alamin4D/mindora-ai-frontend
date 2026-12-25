"use client";

import * as React from "react";
import {
  Bot,
  Check,
  Copy,
  FileText,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { MarkdownContent } from "@/components/shared/markdown-content";
import {
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/shared/state-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { copilotApi, documentsApi } from "@/lib/api/endpoints";
import type {
  ChatMessage,
  ChatSession,
  CopilotMode,
  DocumentItem,
} from "@/lib/api/types";
import { cn, formatRelativeTime } from "@/lib/utils";

const MODES: { value: CopilotMode; label: string }[] = [
  { value: "general", label: "General" },
  { value: "productivity", label: "Productivity" },
  { value: "career", label: "Career" },
  { value: "study", label: "Study" },
  { value: "writing", label: "Writing" },
];

const PROMPT_STARTERS = [
  "Plan my top 3 deep-work blocks for today",
  "Critique my system design study plan",
  "Draft 3 high-impact resume bullets for a frontend lead role",
  "Summarize key trade-offs between REST and GraphQL",
];

export default function CopilotPage() {
  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [documents, setDocuments] = React.useState<DocumentItem[]>([]);
  const [selectedDocIds, setSelectedDocIds] = React.useState<string[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string | undefined>();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [mode, setMode] = React.useState<CopilotMode>("general");
  const [input, setInput] = React.useState("");
  const [lastPrompt, setLastPrompt] = React.useState<string | null>(null);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = React.useRef(true);
  const msgCounterRef = React.useRef(0);

  const loadSessions = React.useCallback(async () => {
    try {
      const list = await copilotApi.listSessions();
      setSessions(list);
    } catch {
      // Sessions list is optional if backend is offline; surface error on send
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    copilotApi
      .listSessions()
      .then((list) => {
        if (active) setSessions(list);
      })
      .catch(() => {
        // Optional on initial load
      });
    documentsApi
      .list()
      .then((docs) => {
        if (active) setDocuments(docs);
      })
      .catch(() => {
        // Optional context docs
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el || !shouldAutoScrollRef.current) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isStreaming]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 80;
  };

  const selectSession = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    setError(null);
    shouldAutoScrollRef.current = true;
    try {
      const history = await copilotApi.getMessages(sessionId);
      setMessages(history);
    } catch (err) {
      setError(err);
    }
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    setActiveSessionId(undefined);
    setMessages([]);
    setError(null);
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await copilotApi.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        startNewChat();
      }
    } catch (err) {
      setError(err);
    }
  };

  const toggleDocContext = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((d) => d !== docId) : [...prev, docId]
    );
  };

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || isStreaming) return;

    setError(null);
    setLastPrompt(text);
    shouldAutoScrollRef.current = true;
    if (!promptOverride) setInput("");

    msgCounterRef.current += 1;
    const userMsg: ChatMessage = {
      id: `user-${msgCounterRef.current}`,
      sessionId: activeSessionId ?? "pending",
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    msgCounterRef.current += 1;
    const assistantId = `assistant-${msgCounterRef.current}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      sessionId: activeSessionId ?? "pending",
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await copilotApi.streamChat(
        {
          sessionId: activeSessionId,
          mode,
          message: text,
          contextDocumentIds:
            selectedDocIds.length > 0 ? selectedDocIds : undefined,
        },
        (chunk) => {
          if (chunk.type === "session" && chunk.sessionId) {
            setActiveSessionId(chunk.sessionId);
          } else if (chunk.type === "token" && chunk.content) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + chunk.content }
                  : m
              )
            );
          } else if (chunk.type === "error") {
            setError(new Error(chunk.error || "Streaming error from backend"));
          }
        },
        controller.signal
      );
      void loadSessions();
    } catch (err) {
      setError(err);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content));
      if (!promptOverride) {
        setInput(text);
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Copilot"
        description="Real-time streaming assistant connected to your Mindora backend."
        badge={<Badge variant="success">SSE Streaming</Badge>}
        actions={
          <Button variant="outline" size="sm" onClick={startNewChat}>
            <MessageSquarePlus className="h-4 w-4" />
            New Chat
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        {/* Sessions Sidebar */}
        <Card className="p-3 h-[calc(100vh-14rem)] hidden lg:flex flex-col">
          <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Sessions
          </p>
          <div className="mt-2 flex-1 overflow-y-auto space-y-1">
            {sessions.length === 0 ? (
              <p className="px-2 py-4 text-xs text-muted-foreground">
                Your saved Copilot conversations will appear here.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    "group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer",
                    activeSessionId === s.id
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted text-foreground"
                  )}
                  onClick={() => void selectSession(s.id)}
                >
                  <div className="min-w-0">
                    <p className="truncate">{s.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {s.mode} · {formatRelativeTime(s.updatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteSession(s.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                    aria-label="Delete session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Main Chat Area */}
        <Card className="flex flex-col h-[calc(100vh-14rem)] min-h-[500px] overflow-hidden">
          {/* Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3 bg-muted/30">
            <div className="flex flex-wrap items-center gap-1.5">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMode(m.value)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    mode === m.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {isStreaming && (
              <Badge variant="default" className="animate-pulse">
                Streaming response...
              </Badge>
            )}
          </div>

          {/* Context Documents Strip */}
          {documents.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto border-b border-border/60 px-4 py-2 text-xs bg-background/50">
              <span className="inline-flex items-center gap-1 shrink-0 text-muted-foreground font-medium">
                <FileText className="h-3.5 w-3.5" />
                Context:
              </span>
              {documents.slice(0, 6).map((doc) => {
                const active = selectedDocIds.includes(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => toggleDocContext(doc.id)}
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-0.5 transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary/10 text-primary font-medium"
                        : "border-border text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {doc.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Messages */}
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5"
          >
            {error != null && (
              <div className="space-y-2">
                <ErrorState
                  error={error}
                  onRetry={() => {
                    setError(null);
                    if (lastPrompt) {
                      void handleSend(lastPrompt);
                    }
                  }}
                />
              </div>
            )}

            {messages.length === 0 && !error && (
              <div className="flex h-full flex-col items-center justify-center text-center py-8">
                <EmptyState
                  icon={Sparkles}
                  title="How can Mindora Copilot help today?"
                  description="Select a mode above and send a prompt. Responses stream directly from your backend AI service."
                  className="border-none shadow-none bg-transparent"
                />
                <div className="mt-2 grid gap-2 sm:grid-cols-2 max-w-2xl w-full">
                  {PROMPT_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void handleSend(starter)}
                      className="rounded-xl border border-border bg-background/70 p-3 text-left text-xs font-medium hover:border-primary/40 hover:bg-accent/50 transition-all cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3",
                    isUser ? "justify-end" : "justify-start"
                  )}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "group relative max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                      isUser
                        ? "bg-primary text-primary-foreground rounded-tr-sm whitespace-pre-wrap"
                        : "border border-border/80 bg-muted/40 text-foreground rounded-tl-sm"
                    )}
                  >
                    {isUser ? (
                      msg.content
                    ) : msg.content ? (
                      <MarkdownContent content={msg.content} />
                    ) : (
                      <span className="text-muted-foreground animate-pulse">
                        Thinking...
                      </span>
                    )}
                    {!isUser && msg.content && (
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                        {lastPrompt && !isStreaming && (
                          <button
                            type="button"
                            onClick={() => void handleSend(lastPrompt)}
                            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Retry
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                      <UserIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Composer */}
          <div className="border-t border-border/70 p-3 sm:p-4 bg-card">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-end gap-2"
            >
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={`Message Mindora Copilot (${mode} mode)...`}
                className="min-h-[48px] max-h-36 resize-none"
                rows={1}
              />
              {isStreaming ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Stop generation"
                >
                  <Square className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="gradient"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  disabled={!input.trim()}
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
