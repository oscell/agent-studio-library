"use client";

import {
  MagnifyingGlass,
  SpinnerGap,
  Package,
  Warning,
} from "@phosphor-icons/react";
import { liteClient, type LiteClient } from "algoliasearch/lite";
import React, { createContext, memo, useContext, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// ============================================================================
// Algolia Context — provides client + indexName to ToolUI descendants
// ============================================================================

interface AlgoliaContextValue {
  client: LiteClient;
  indexName: string;
}

const AlgoliaContext = createContext<AlgoliaContextValue | null>(null);

export function AlgoliaProvider({
  applicationId,
  apiKey,
  indexName,
  children,
}: {
  applicationId: string;
  apiKey: string;
  indexName: string;
  children: React.ReactNode;
}) {
  const client = React.useMemo(
    () => (applicationId && apiKey ? liteClient(applicationId, apiKey) : null),
    [applicationId, apiKey]
  );
  if (!client) {
    return <>{children}</>;
  }
  return (
    <AlgoliaContext.Provider value={{ client, indexName }}>
      {children}
    </AlgoliaContext.Provider>
  );
}

// ============================================================================
// Types — tool input/output shapes from Agent Studio
// ============================================================================

export interface SearchIndexInput {
  query: string;
}

export interface SearchIndexOutput {
  query: string;
  hits: SearchHit[];
}

export interface SearchHit {
  objectID: string;
  name?: string;
  title?: string;
  brand?: string;
  image_urls?: string[];
  imageUrl?: string;
  url?: string;
  price?: number;
  [key: string]: unknown;
}

export interface CombinationItem {
  imageUrl: string;
  name: string;
  objectID: string;
}

export interface CombinationGroup {
  title: string;
  items: CombinationItem[];
}

export interface ComposeCombinationsInput {
  combinations: CombinationGroup[];
}

export interface ToolUIPart {
  type: string;
  toolCallId?: string;
  toolName?: string;
  state:
    | "input-streaming"
    | "input-available"
    | "output-available"
    | "output-error"
    | string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
}

// ============================================================================
// useGetObjects — fetches full records by objectIDs via search
// ============================================================================

function useGetObjects(objectIDs: string[]): {
  records: Record<string, SearchHit>;
  loading: boolean;
} {
  const algolia = useContext(AlgoliaContext);
  const [records, setRecords] = useState<Record<string, SearchHit>>({});
  const [loading, setLoading] = useState(false);

  // Stable key to avoid re-fetching
  const idsKey = objectIDs.sort().join(",");

  useEffect(() => {
    if (!algolia || objectIDs.length === 0) return;

    let cancelled = false;
    setLoading(true);

    const filters = objectIDs
      .map((id) => `objectID:${id}`)
      .join(" OR ");

    algolia.client
      .search<SearchHit>({
        requests: [
          {
            indexName: algolia.indexName,
            filters,
            hitsPerPage: objectIDs.length,
            attributesToRetrieve: [
              "objectID",
              "name",
              "title",
              "brand",
              "image_urls",
              "imageUrl",
              "url",
              "price",
            ],
          },
        ],
      })
      .then(({ results }) => {
        if (cancelled) return;
        const first = results[0];
        if ("hits" in first) {
          const map: Record<string, SearchHit> = {};
          for (const hit of first.hits) {
            map[hit.objectID] = hit;
          }
          setRecords(map);
        }
      })
      .catch((err) => {
        if (!cancelled) console.error("Failed to fetch objects:", err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, algolia]);

  return { records, loading };
}

// ============================================================================
// Hit Card — shows image, name, brand
// ============================================================================

function getHitImage(hit: SearchHit): string | undefined {
  if (hit.image_urls?.[0]) return hit.image_urls[0];
  if (hit.imageUrl) return hit.imageUrl;
  return undefined;
}

function getHitName(hit: SearchHit): string {
  return hit.name || hit.title || hit.objectID;
}

const HitCard = memo(function HitCard({ hit }: { hit: SearchHit }) {
  const image = getHitImage(hit);
  const name = getHitName(hit);

  return (
    <a
      href={hit.url ?? "#"}
      target={hit.url ? "_blank" : undefined}
      rel="noopener noreferrer"
      className="flex items-center gap-2 rounded-sm border border-border bg-card p-2 no-underline text-foreground transition-colors hover:bg-muted"
    >
      {image ? (
        <div className="size-12 shrink-0 overflow-hidden rounded-sm bg-muted">
          <img src={image} alt={name} className="size-full object-contain" />
        </div>
      ) : (
        <div className="size-12 shrink-0 overflow-hidden rounded-sm bg-muted flex items-center justify-center text-muted-foreground">
          <Package size={16} />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs font-medium leading-tight truncate m-0">{name}</p>
        {hit.brand && (
          <p className="text-[10px] text-muted-foreground m-0 mt-0.5">
            {hit.brand}
          </p>
        )}
      </div>
    </a>
  );
});

// ============================================================================
// SearchHitsGrid — fetches full records then renders cards
// ============================================================================

const SearchHitsGrid = memo(function SearchHitsGrid({
  hits,
}: {
  hits: SearchHit[];
}) {
  const objectIDs = hits.map((h) => h.objectID).filter(Boolean);
  const { records, loading } = useGetObjects(objectIDs);
  const hasAlgolia = useContext(AlgoliaContext) !== null;

  if (!hits?.length) return null;

  // If no Algolia context, render with whatever data we have from the tool output
  const displayHits = hasAlgolia && Object.keys(records).length > 0
    ? hits.map((h) => ({ ...h, ...records[h.objectID] }))
    : hits;

  return (
    <div className="mt-1.5">
      {loading && (
        <div className="flex items-center gap-2 py-1 text-xs text-muted-foreground mb-1">
          <SpinnerGap className="size-3 animate-spin" />
          Loading items...
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        {displayHits.slice(0, 6).map((hit) => (
          <HitCard key={hit.objectID} hit={hit} />
        ))}
      </div>
    </div>
  );
});

// ============================================================================
// Combination Cards — also fetches full records for images
// ============================================================================

const CombinationItemCard = memo(function CombinationItemCard({
  item,
  enriched,
}: {
  item: CombinationItem;
  enriched?: SearchHit;
}) {
  const image = enriched
    ? getHitImage(enriched) ?? item.imageUrl
    : item.imageUrl;
  const name = enriched?.name ?? item.name;

  return (
    <div className="flex flex-col items-center gap-1 rounded-sm border border-border bg-card p-2">
      {image ? (
        <div className="size-14 overflow-hidden rounded-sm bg-muted">
          <img src={image} alt={name} className="size-full object-contain" />
        </div>
      ) : (
        <div className="size-14 overflow-hidden rounded-sm bg-muted flex items-center justify-center text-muted-foreground">
          <Package size={16} />
        </div>
      )}
      <span className="text-[10px] font-medium leading-tight text-center line-clamp-2">
        {name}
      </span>
    </div>
  );
});

const CombinationGroupUI = memo(function CombinationGroupUI({
  group,
}: {
  group: CombinationGroup;
}) {
  const objectIDs = group.items.map((i) => i.objectID).filter(Boolean);
  const { records } = useGetObjects(objectIDs);

  return (
    <div className="mt-1">
      {group.title && (
        <p className="text-xs font-medium text-muted-foreground mb-1 m-0">
          {group.title}
        </p>
      )}
      <div className="grid grid-cols-3 gap-1.5">
        {group.items.map((item) => (
          <CombinationItemCard
            key={item.objectID}
            item={item}
            enriched={records[item.objectID]}
          />
        ))}
      </div>
    </div>
  );
});

// ============================================================================
// Tool Status Indicator
// ============================================================================

function ToolStatus({
  icon,
  children,
  className,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 py-1.5 text-xs text-muted-foreground",
        className
      )}
    >
      {icon}
      <span>{children}</span>
    </div>
  );
}

// ============================================================================
// Main ToolUI — renders any tool part
// ============================================================================

export const ToolUI = memo(function ToolUI({ part }: { part: ToolUIPart }) {
  const toolName = part.toolName ?? part.type.replace(/^tool-/, "");

  // ---- searchIndex ----
  if (toolName === "searchIndex" || toolName === "search_index") {
    if (part.state === "input-streaming") {
      return (
        <ToolStatus icon={<SpinnerGap className="size-3 animate-spin" />}>
          Searching...
        </ToolStatus>
      );
    }
    if (part.state === "input-available") {
      const input = part.input as SearchIndexInput | undefined;
      return (
        <ToolStatus icon={<MagnifyingGlass className="size-3" />}>
          Looking for{" "}
          <mark className="bg-transparent text-muted-foreground underline decoration-1 underline-offset-4">
            &quot;{input?.query || ""}&quot;
          </mark>
        </ToolStatus>
      );
    }
    if (part.state === "output-available") {
      const output = part.output as SearchIndexOutput | undefined;
      return (
        <div>
          <ToolStatus icon={<MagnifyingGlass className="size-3" />}>
            Searched for{" "}
            <mark className="bg-transparent text-muted-foreground underline decoration-1 underline-offset-4">
              &quot;{output?.query}&quot;
            </mark>
            {" — "}
            {output?.hits?.length || "no"} results
          </ToolStatus>
          <SearchHitsGrid hits={output?.hits ?? []} />
        </div>
      );
    }
    if (part.state === "output-error") {
      return (
        <ToolStatus
          icon={<Warning className="size-3 text-destructive" />}
          className="text-destructive"
        >
          {part.errorText || "Search failed"}
        </ToolStatus>
      );
    }
    return null;
  }

  // ---- compose-combinations ----
  if (
    toolName === "compose-combinations" ||
    toolName === "compose_combinations"
  ) {
    if (
      part.state === "input-streaming" ||
      part.state === "input-available"
    ) {
      return (
        <ToolStatus icon={<SpinnerGap className="size-3 animate-spin" />}>
          Composing combinations...
        </ToolStatus>
      );
    }
    if (part.state === "output-available") {
      const input = part.input as ComposeCombinationsInput | undefined;
      const groups = input?.combinations ?? [];
      if (!groups.length) return null;
      return (
        <div className="flex flex-col gap-2">
          {groups.map((group, i) => (
            <CombinationGroupUI key={i} group={group} />
          ))}
        </div>
      );
    }
    if (part.state === "output-error") {
      return (
        <ToolStatus
          icon={<Warning className="size-3 text-destructive" />}
          className="text-destructive"
        >
          {part.errorText || "Failed to compose combinations"}
        </ToolStatus>
      );
    }
    return null;
  }

  // ---- Unknown tool: generic fallback ----
  if (part.state === "input-streaming" || part.state === "input-available") {
    return (
      <ToolStatus icon={<SpinnerGap className="size-3 animate-spin" />}>
        Running {toolName}...
      </ToolStatus>
    );
  }
  if (part.state === "output-available") {
    return (
      <ToolStatus icon={<Package className="size-3" />}>
        {toolName} completed
      </ToolStatus>
    );
  }
  if (part.state === "output-error") {
    return (
      <ToolStatus
        icon={<Warning className="size-3 text-destructive" />}
        className="text-destructive"
      >
        {part.errorText || `${toolName} failed`}
      </ToolStatus>
    );
  }

  return null;
});
