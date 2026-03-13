"use client";

import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import {
  ArrowUp,
  ChatCircleDots,
  SpinnerGap,
  X,
  Sparkle,
  ArrowsOutSimple,
  ArrowsInSimple,
  StackSimple,
  Browser,
} from "@phosphor-icons/react";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Markdown from "react-markdown";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AlgoliaProvider, ToolUI, type ToolUIPart as ToolUIPartType } from "@/components/ui/tool-ui/tool-ui";
import { useAgentStudio, type AgentStudioConfig } from "@/hooks/use-agent-studio";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

export interface SidepanelAgentProps {
  applicationId: string;
  apiKey: string;
  agentId: string;
  indexName?: string;
  /** Initial variant — defaults to 'floating' */
  defaultVariant?: "floating" | "inline";
}

// ============================================================================
// Message Bubble
// ============================================================================

function MessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-sm px-3 py-2 text-xs",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground"
        )}
      >
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <div key={i} className="prose prose-xs dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5 [&_h1]:text-sm [&_h2]:text-xs [&_h3]:text-xs [&_code]:text-[10px] [&_pre]:text-[10px]">
                <Markdown>{part.text}</Markdown>
              </div>
            );
          }
          if (isToolUIPart(part)) {
            return <ToolUI key={i} part={part as unknown as ToolUIPartType} />;
          }
          return null;
        })}
      </div>
    </div>
  );
}

// ============================================================================
// Panel (portaled to body)
// ============================================================================

const PANEL_WIDTH = 360;
const PANEL_WIDTH_MAXIMIZED = 580;

function Panel({
  isOpen,
  onClose,
  variant,
  onVariantChange,
  messages,
  isGenerating,
  inputValue,
  setInputValue,
  onSubmit,
  messagesEndRef,
}: {
  isOpen: boolean;
  onClose: () => void;
  variant: "floating" | "inline";
  onVariantChange: (v: "floating" | "inline") => void;
  messages: UIMessage[];
  isGenerating: boolean;
  inputValue: string;
  setInputValue: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [shouldRender, setShouldRender] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  // Mount/unmount with animation
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      requestAnimationFrame(() => setIsVisible(true));
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 280);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Inline variant: push page content by adjusting body padding-right
  useEffect(() => {
    if (variant !== "inline") return;
    if (typeof window === "undefined") return;

    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const panelWidth = isMaximized ? PANEL_WIDTH_MAXIMIZED : PANEL_WIDTH;

    if (isOpen && isDesktop) {
      const prevPadding = document.body.style.paddingRight;
      const prevTransition = document.body.style.transition;
      document.body.style.transition =
        "padding-right 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
      document.body.style.paddingRight = `${panelWidth}px`;

      return () => {
        document.body.style.paddingRight = prevPadding;
        // Clean up transition after it completes
        setTimeout(() => {
          document.body.style.transition = prevTransition;
        }, 280);
      };
    }
  }, [isOpen, variant, isMaximized]);

  if (!shouldRender) return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-end pointer-events-none",
        variant === "inline"
          ? "bg-transparent md:p-0"
          : "bg-black/20 dark:bg-black/60 md:p-4",
        isVisible
          ? "animate-in fade-in-0"
          : "animate-out fade-out-0"
      )}
      style={{ animationDuration: "0.2s" }}
      onClick={variant === "floating" ? onClose : undefined}
    >
      <div
        className={cn(
          "bg-background h-screen w-full md:h-full flex flex-col pointer-events-auto transition-all duration-300 ease-out",
          variant === "inline"
            ? "border-l border-border"
            : "md:rounded-lg shadow-2xl",
          isVisible
            ? "animate-in slide-in-from-right"
            : "animate-out slide-out-to-right",
        )}
        style={{
          width: typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
            ? (isMaximized ? PANEL_WIDTH_MAXIMIZED : PANEL_WIDTH)
            : "100%",
          animationDuration: "0.28s",
          animationTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
          animationFillMode: "both",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkle className="size-4 text-primary" weight="fill" />
            <span className="text-sm font-medium">AI Assistant</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="flex overflow-hidden rounded-sm border">
              <button
                className={cn(
                  "flex items-center justify-center p-1",
                  variant === "floating"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
                onClick={() => onVariantChange("floating")}
                title="Floating"
              >
                <StackSimple size={14} />
              </button>
              <button
                className={cn(
                  "flex items-center justify-center p-1",
                  variant === "inline"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
                onClick={() => onVariantChange("inline")}
                title="Inline"
              >
                <Browser size={14} />
              </button>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setIsMaximized((m) => !m)}
              title={isMaximized ? "Minimize" : "Maximize"}
            >
              {isMaximized ? (
                <ArrowsInSimple size={16} />
              ) : (
                <ArrowsOutSimple size={16} />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              title="Close"
            >
              <X size={16} />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ChatCircleDots className="size-8" />
              <p className="text-xs">Ask me anything</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isGenerating && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start">
                  <div className="flex gap-2 rounded-sm bg-muted px-3 py-2">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-border p-4">
          <form onSubmit={onSubmit}>
            <div className="flex gap-2">
              <Input
                name="prompt"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type a message..."
                className="flex-1"
                autoComplete="off"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!inputValue.trim() || isGenerating}
              >
                {isGenerating ? (
                  <SpinnerGap className="size-4 animate-spin" />
                ) : (
                  <ArrowUp className="size-4" />
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function SidepanelAgent({
  applicationId,
  apiKey,
  agentId,
  indexName,
  defaultVariant = "floating",
}: SidepanelAgentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [variant, setVariant] = useState<"floating" | "inline">(defaultVariant);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const config: AgentStudioConfig = { applicationId, apiKey, agentId };
  const { messages, sendMessage, isGenerating } = useAgentStudio(config);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const text = inputValue.trim();
      if (!text || isGenerating) return;
      setInputValue("");
      sendMessage({ text });
    },
    [inputValue, isGenerating, sendMessage]
  );

  const closeSidepanel = useCallback(() => setIsOpen(false), []);

  const content = (
    <>
      {/* Floating trigger button */}
      <Button
        onClick={() => setIsOpen(true)}
        size="icon-lg"
        className="fixed right-6 bottom-6 z-40 shadow-lg"
      >
        <Sparkle className="size-5" weight="fill" />
      </Button>

      {/* Panel */}
      <Panel
        isOpen={isOpen}
        onClose={closeSidepanel}
        variant={variant}
        onVariantChange={setVariant}
        messages={messages}
        isGenerating={isGenerating}
        inputValue={inputValue}
        setInputValue={setInputValue}
        onSubmit={onSubmit}
        messagesEndRef={messagesEndRef}
      />
    </>
  );

  if (indexName) {
    return (
      <AlgoliaProvider applicationId={applicationId} apiKey={apiKey} indexName={indexName}>
        {content}
      </AlgoliaProvider>
    );
  }

  return content;
}
