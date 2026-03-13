"use client"

import { SearchAgent } from "@/components/experiences/search-agent/search-agent"

export default function Page() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="flex max-w-lg min-w-0 flex-col items-center gap-6 text-center text-sm">
        <h1 className="text-lg font-medium">Search with AI</h1>
        <p className="text-muted-foreground">
          Search products, then ask AI for help.
        </p>

        <SearchAgent
          applicationId={process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || "3FKQCCIUWO"}
          apiKey={process.env.NEXT_PUBLIC_ALGOLIA_API_KEY || "7005f0d871ffbbb2a5d62b566bec42c5"}
          agentId={process.env.NEXT_PUBLIC_SEARCH_AGENT_ID || "3db1f581-4e8d-4570-a856-dd46204d360a"}
          indexName={process.env.NEXT_PUBLIC_INDEX_NAME || "fashion_ns"}
          placeholder="Search products..."
          attributes={{
            primaryText: "name",
            secondaryText: "brand",
            image: "image_urls.0",
            url: "url",
          }}
        />
      </div>
    </div>
  )
}
