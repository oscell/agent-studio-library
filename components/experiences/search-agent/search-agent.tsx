"use client";

import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { liteClient as algoliasearch } from "algoliasearch/lite";
import {
  ArrowLeft,
  MagnifyingGlass,
  Sparkle,
} from "@phosphor-icons/react";
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Markdown from "react-markdown";
import {
  Configure,
  Highlight,
  InstantSearch,
  useHits,
  useSearchBox,
} from "react-instantsearch";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlgoliaProvider, ToolUI, type ToolUIPart as ToolUIPartType } from "@/components/ui/tool-ui/tool-ui";
import { useAgentStudio, type AgentStudioConfig } from "@/hooks/use-agent-studio";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

export interface SearchAgentConfig {
  applicationId: string;
  apiKey: string;
  agentId: string;
  indexName: string;
  placeholder?: string;
  hitsPerPage?: number;
  attributes: HitsAttributesMapping;
}

export interface HitsAttributesMapping {
  primaryText: string;
  secondaryText?: string;
  image?: string;
  url?: string;
}

// ============================================================================
// Utilities
// ============================================================================

function getByPath<T>(obj: Record<string, unknown>, path: string): T | undefined {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj) as T | undefined;
}

// ============================================================================
// Chat View (AI responses)
// ============================================================================

function ChatView({
  messages,
  isGenerating,
}: {
  messages: UIMessage[];
  isGenerating: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col gap-3 overflow-y-auto bg-muted p-4 h-[50vh]">
      {messages.map((message) => (
        <div
          key={message.id}
          className={cn(
            "max-w-[90%] rounded-sm px-3 py-2 text-sm",
            message.role === "user"
              ? "self-end bg-primary text-primary-foreground"
              : "self-start bg-background text-foreground"
          )}
        >
          {message.parts.map((part, i) => {
            if (part.type === "text") {
              return (
                <div
                  key={i}
                  className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5"
                >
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
      ))}
      {isGenerating && messages[messages.length - 1]?.role === "user" && (
        <div className="self-start flex gap-2 rounded-sm bg-background px-3 py-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}

// ============================================================================
// Hits List
// ============================================================================

const AskAIRow = memo(function AskAIRow({
  query,
  isSelected,
  onClick,
  onHover,
}: {
  query: string;
  isSelected: boolean;
  onClick: () => void;
  onHover: () => void;
}) {
  return (
    <article
      onClick={onClick}
      onMouseMove={onHover}
      className="my-1 p-3 rounded-lg bg-background flex items-center gap-3 cursor-pointer select-none transition-all duration-150 hover:bg-accent/10 hover:shadow-md hover:-translate-y-px aria-selected:bg-accent/10 aria-selected:shadow-md aria-selected:-translate-y-px"
      role="option"
      aria-selected={isSelected}
    >
      <Sparkle size={18} weight="fill" className="text-primary shrink-0" />
      <p className="text-sm text-foreground m-0">
        Ask AI:{" "}
        <span className="text-primary underline underline-offset-4 decoration-1">
          &quot;{query}&quot;
        </span>
      </p>
    </article>
  );
});

const HitRow = memo(function HitRow({
  hit,
  isSelected,
  onHover,
  attributes,
}: {
  hit: Record<string, unknown>;
  isSelected: boolean;
  onHover: () => void;
  attributes: HitsAttributesMapping;
}) {
  const imageUrl = getByPath<string>(hit, attributes.image ?? "");
  const url = getByPath<string>(hit, attributes.url ?? "");

  return (
    <a
      href={url ?? "#"}
      target={url ? "_blank" : undefined}
      rel="noopener noreferrer"
      onMouseMove={onHover}
      className={cn(
        "my-1 p-3 rounded-lg bg-background flex items-center gap-3 cursor-pointer no-underline text-foreground transition-all duration-150 hover:bg-accent/10 hover:shadow-md hover:-translate-y-px aria-selected:bg-accent/10 aria-selected:shadow-md aria-selected:-translate-y-px",
      )}
      role="option"
      aria-selected={isSelected}
    >
      {imageUrl && (
        <div className="size-16 shrink-0 overflow-hidden rounded-sm bg-muted">
          <img
            src={imageUrl}
            alt=""
            className="size-full object-contain"
          />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm font-normal m-0 truncate [&_mark]:text-primary [&_mark]:bg-transparent [&_mark]:underline [&_mark]:underline-offset-4 [&_mark]:decoration-1">
          <Highlight
            attribute={attributes.primaryText.split(".")}
            hit={hit as Parameters<typeof Highlight>[0]["hit"]}
          />
        </p>
        {attributes.secondaryText && (
          <p className="text-xs text-muted-foreground m-0 mt-1 truncate">
            {getByPath<string>(hit, attributes.secondaryText)}
          </p>
        )}
      </div>
    </a>
  );
});

// ============================================================================
// Search Input
// ============================================================================

function SearchInput({
  showChat,
  setShowChat,
  isGenerating,
  inputRef,
  onClose,
  onArrowDown,
  onArrowUp,
  onEnter,
  placeholder,
}: {
  showChat: boolean;
  setShowChat: (v: boolean) => void;
  isGenerating?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onArrowDown?: () => void;
  onArrowUp?: () => void;
  onEnter?: (value: string) => boolean;
  placeholder?: string;
}) {
  const { query, refine } = useSearchBox();
  const [chatInput, setChatInput] = useState("");

  const currentValue = showChat ? chatInput : query;

  return (
    <search className="flex items-center gap-2 border-b border-border px-4 py-3">
      {showChat ? (
        <button
          type="button"
          onClick={() => setShowChat(false)}
          className="shrink-0 border-none bg-transparent cursor-pointer text-muted-foreground hover:text-foreground p-0"
        >
          <ArrowLeft size={18} />
        </button>
      ) : (
        <MagnifyingGlass size={18} className="shrink-0 text-muted-foreground" />
      )}

      <input
        ref={inputRef}
        type="search"
        className="flex-1 border-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        placeholder={showChat ? "Ask a follow-up..." : (placeholder ?? "Search...")}
        value={currentValue}
        onChange={(e) => {
          if (showChat) {
            setChatInput(e.target.value);
          } else {
            refine(e.target.value);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
            return;
          }
          if (!showChat && e.key === "ArrowDown") {
            e.preventDefault();
            onArrowDown?.();
            return;
          }
          if (!showChat && e.key === "ArrowUp") {
            e.preventDefault();
            onArrowUp?.();
            return;
          }
          if (e.key === "Enter") {
            e.preventDefault();
            const val = showChat ? chatInput : query || "";
            if (onEnter?.(val)) {
              if (showChat) setChatInput("");
              return;
            }
            if (val.trim()) setShowChat(true);
          }
        }}
        autoFocus
      />

      <div className="flex items-center gap-1">
        {currentValue && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              if (showChat) setChatInput("");
              else refine("");
              inputRef.current?.focus();
            }}
          >
            Clear
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={onClose}
        >
          esc
        </Button>
      </div>
    </search>
  );
}

// ============================================================================
// Results Panel
// ============================================================================

function ResultsPanel({
  showChat,
  setShowChat,
  config,
  messages,
  isGenerating,
  sendMessage,
  selectedIndex,
  onHoverIndex,
}: {
  showChat: boolean;
  setShowChat: (v: boolean) => void;
  config: SearchAgentConfig;
  messages: UIMessage[];
  isGenerating: boolean;
  sendMessage: (opts: { text: string }) => void;
  selectedIndex: number;
  onHoverIndex: (i: number) => void;
}) {
  const { query, refine } = useSearchBox();
  const { items } = useHits();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastSentRef = useRef<string | null>(null);

  // When switching to chat, send the search query as the first message
  useEffect(() => {
    if (!showChat) return;
    const trimmed = (query ?? "").trim();
    if (!trimmed || lastSentRef.current === trimmed) return;
    refine("");
    sendMessage({ text: trimmed });
    lastSentRef.current = trimmed;
  }, [showChat, query, sendMessage, refine]);

  useEffect(() => {
    if (messages.length === 0) lastSentRef.current = null;
  }, [messages]);

  if (showChat) {
    return <ChatView messages={messages} isGenerating={isGenerating} />;
  }

  if (!query) return null;

  return (
    <div className="flex flex-col h-[50vh] bg-muted p-4 overflow-y-auto" role="listbox">
      <AskAIRow
        query={query}
        isSelected={selectedIndex === 0}
        onClick={() => setShowChat(true)}
        onHover={() => onHoverIndex(0)}
      />
      {items.length > 0 && (
        <>
          <p className="text-muted-foreground text-xs mt-3 mb-1">Results</p>
          {items.map((hit, idx) => (
            <HitRow
              key={(hit as Record<string, unknown>).objectID as string}
              hit={hit as unknown as Record<string, unknown>}
              isSelected={selectedIndex === idx + 1}
              onHover={() => onHoverIndex(idx + 1)}
              attributes={config.attributes}
            />
          ))}
        </>
      )}
      {items.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 flex-1 text-muted-foreground">
          <MagnifyingGlass size={24} />
          <p className="text-sm">No results for &quot;{query}&quot;</p>
          <Button size="sm" onClick={() => setShowChat(true)}>
            Ask AI instead
          </Button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Search Modal (inner)
// ============================================================================

function SearchModalInner({
  config,
  onClose,
}: {
  config: SearchAgentConfig;
  onClose: () => void;
}) {
  const { query } = useSearchBox();
  const { items } = useHits();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const agentConfig: AgentStudioConfig = {
    applicationId: config.applicationId,
    apiKey: config.apiKey,
    agentId: config.agentId,
  };
  const { messages, setMessages, sendMessage, isGenerating } = useAgentStudio(agentConfig);

  // Reset selection on query change
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, showChat]);

  const totalItems = items.length + 1; // +1 for Ask AI row

  const handleEnter = useCallback(
    (value: string): boolean => {
      if (showChat) {
        const trimmed = value.trim();
        if (trimmed && !isGenerating) {
          sendMessage({ text: trimmed });
          return true;
        }
        return false;
      }
      // In search mode, Enter on Ask AI row activates chat
      if (selectedIndex === 0) {
        setShowChat(true);
        return true;
      }
      // Enter on a hit opens it
      const hit = items[selectedIndex - 1] as Record<string, unknown> | undefined;
      const url = hit ? getByPath<string>(hit, config.attributes.url ?? "") : undefined;
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        return true;
      }
      return false;
    },
    [showChat, selectedIndex, items, config.attributes.url, isGenerating, sendMessage]
  );

  return (
    <>
      <SearchInput
        showChat={showChat}
        setShowChat={(v) => {
          if (!v) {
            setMessages([]);
          }
          setShowChat(v);
        }}
        isGenerating={isGenerating}
        inputRef={inputRef}
        onClose={onClose}
        placeholder={config.placeholder}
        onArrowDown={() =>
          setSelectedIndex((p) => (p + 1) % totalItems)
        }
        onArrowUp={() =>
          setSelectedIndex((p) => (p - 1 + totalItems) % totalItems)
        }
        onEnter={handleEnter}
      />
      <ResultsPanel
        showChat={showChat}
        setShowChat={setShowChat}
        config={config}
        messages={messages}
        isGenerating={isGenerating}
        sendMessage={sendMessage}
        selectedIndex={selectedIndex}
        onHoverIndex={setSelectedIndex}
      />
      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-background px-4 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>
            <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">↵</kbd>{" "}
            {showChat ? "Ask" : "Open"}
          </span>
          <span>
            <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">↑↓</kbd>{" "}
            Navigate
          </span>
        </div>
      </div>
    </>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function SearchAgent(config: SearchAgentConfig) {
  const [isOpen, setIsOpen] = useState(false);

  const searchClient = useMemo(
    () => algoliasearch(config.applicationId, config.apiKey),
    [config.applicationId, config.apiKey]
  );

  // Keyboard shortcut: Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        onClick={() => setIsOpen(true)}
        className="md:min-w-[200px] justify-between gap-2 py-3 h-auto cursor-pointer hover:bg-transparent hover:translate-y-[-2px] transition-transform duration-400 shadow-none hover:shadow-md"
      >
        <span className="flex items-center gap-2 text-muted-foreground">
          <MagnifyingGlass size={18} />
          <span className="hidden sm:block">Search</span>
        </span>
        <span className="hidden md:block rounded bg-muted px-1.5 py-0.5 text-xs font-mono text-muted-foreground">
          ⌘ K
        </span>
      </Button>
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/20 dark:bg-black/60 pt-[10vh] animate-in fade-in-0"
      style={{ animationDuration: "0.15s" }}
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-border bg-background shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-top-2"
        style={{ animationDuration: "0.2s" }}
        onClick={(e) => e.stopPropagation()}
      >
        <AlgoliaProvider applicationId={config.applicationId} apiKey={config.apiKey} indexName={config.indexName}>
          <InstantSearch searchClient={searchClient} indexName={config.indexName}>
            <Configure hitsPerPage={config.hitsPerPage ?? 8} />
            <SearchModalInner config={config} onClose={() => setIsOpen(false)} />
          </InstantSearch>
        </AlgoliaProvider>
      </div>
    </div>,
    document.body
  );
}
