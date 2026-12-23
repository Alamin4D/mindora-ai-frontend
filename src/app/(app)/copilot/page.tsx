
"use client";

import * as React from "react";
import {
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Send,
  Sparkles,
  Square,
  Trash2,
  User as UserIcon,
} from "lucide-react";

import {
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/shared/state-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { copilotApi } from "@/lib/api/endpoints";
import type {
  ChatMessage,
  ChatSession,
  CopilotMode,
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

/**
 * Supports:
 * - [...]
 * - { data: [...] }
 * - { data: { sessions: [...] } }
 * - { data: { messages: [...] } }
 * - { sessions: [...] } or { messages: [...] }
 */
function extractArray<T>(
  response: unknown,
  keys: string[]
): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  const obj = response as Record<string, unknown>;

  for (const key of keys) {
    if (Array.isArray(obj[key])) {
      return obj[key] as T[];
    }
  }

  if (obj.data !== undefined) {
    return extractArray<T>(obj.data, keys);
  }

  return [];
}

export default function CopilotPage() {
  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] =
    React.useState<string | undefined>();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [mode, setMode] = React.useState<CopilotMode>("general");
  const [input, setInput] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const msgCounterRef = React.useRef(0);

  const loadSessions = React.useCallback(async () => {
    try {
      const response: unknown = await copilotApi.listSessions();

      setSessions(
        extractArray<ChatSession>(response, ["sessions", "items"])
      );
    } catch {
      setSessions([]);
    }
  }, []);

  React.useEffect(() => {
    let active = true;

    copilotApi
      .listSessions()
      .then((response: unknown) => {
        if (active) {
          setSessions(
            extractArray<ChatSession>(response, ["sessions", "items"])
          );
        }
      })
      .catch(() => {
        if (active) {
          setSessions([]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isStreaming]);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectSession = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    setError(null);

    try {
      const response: unknown =
        await copilotApi.getMessages(sessionId);

      setMessages(
        extractArray<ChatMessage>(response, ["messages", "items"])
      );
    } catch (err) {
      setError(err);
    }
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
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

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();

    if (!text || isStreaming) return;

    setError(null);

    if (!promptOverride) {
      setInput("");
    }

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
        },
        (chunk) => {
          if (chunk.type === "session" && chunk.sessionId) {
            setActiveSessionId(chunk.sessionId);
          } else if (chunk.type === "token" && chunk.content) {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? {
                      ...message,
                      content: message.content + chunk.content,
                    }
                  : message
              )
            );
          } else if (chunk.type === "error") {
            setError(
              new Error(chunk.error || "Streaming error from backend")
            );
          }
        },
        controller.signal
      );

      void loadSessions();
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err);
        setMessages((prev) =>
          prev.filter(
            (message) =>
              message.id !== assistantId || Boolean(message.content)
          )
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);

      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1500);
    } catch {
      // Ignore clipboard errors.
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
        <Card className="hidden h-[calc(100vh-14rem)] flex-col p-3 lg:flex">
          <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Sessions
          </p>

          <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="px-2 py-4 text-xs text-muted-foreground">
                Your saved Copilot conversations will appear here.
              </p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={cn(
                    "group flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors",
                    activeSessionId === session.id
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-foreground hover:bg-muted"
                  )}
                  onClick={() => void selectSession(session.id)}
                >
                  <div className="min-w-0">
                    <p className="truncate">{session.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {session.mode} ·{" "}
                      {formatRelativeTime(session.updatedAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      void handleDeleteSession(session.id);
                    }}
                    className="cursor-pointer p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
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
        <Card className="flex h-[calc(100vh-14rem)] min-h-[500px] flex-col overflow-hidden">
          {/* Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/30 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {MODES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setMode(item.value)}
                  className={cn(
                    "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                    mode === item.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {isStreaming && (
              <Badge variant="default" className="animate-pulse">
                Streaming response...
              </Badge>
            )}
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
          >
            {error != null && (
              <ErrorState
                error={error}
                onRetry={() => setError(null)}
              />
            )}

            {messages.length === 0 && !error && (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <EmptyState
                  icon={Sparkles}
                  title="How can Mindora Copilot help today?"
                  description="Select a mode above and send a prompt. Responses stream directly from your backend AI service."
                  className="border-none bg-transparent shadow-none"
                />

                <div className="mt-2 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                  {PROMPT_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void handleSend(starter)}
                      className="cursor-pointer rounded-xl border border-border bg-background/70 p-3 text-left text-xs font-medium transition-all hover:border-primary/40 hover:bg-accent/50"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={message.id}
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
                      "group relative max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed",
                      isUser
                        ? "rounded-tr-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm border border-border/80 bg-muted/40 text-foreground"
                    )}
                  >
                    {message.content ||
                      (isStreaming && !isUser ? "Thinking..." : "")}

                    {!isUser && message.content && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(message.id, message.content)
                        }
                        className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        {copiedId === message.id ? (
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
          <div className="border-t border-border/70 bg-card p-3 sm:p-4">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleSend();
              }}
              className="flex items-end gap-2"
            >
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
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
