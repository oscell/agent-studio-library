"use client"

import { SidepanelAgent } from "@/components/experiences/sidepanel-agent/sidepanel-agent"
import { ProductCard, type Product } from "@/components/ui/product-card"

const SAMPLE_PRODUCT: Product = {
  name: "Classic Denim Jacket",
  category: "Outerwear",
  description: "Timeless medium-wash denim with a relaxed fit",
  price: 89,
  imageUrl:
    "https://res.cloudinary.com/hilnmyskv/image/upload/v1744120588/outerwear_jacket_1_mxfkcd.jpg",
}

export default function Page() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="flex max-w-lg min-w-0 flex-col items-center gap-6 text-center text-sm">
        <h1 className="text-lg font-medium">
          Agent Studio Inspiration Library
        </h1>
        <p className="text-muted-foreground">
          Click the button in the bottom-right corner to open the AI assistant.
        </p>

        <ProductCard product={SAMPLE_PRODUCT} />
      </div>

      <SidepanelAgent
        applicationId={process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || "3FKQCCIUWO"}
        apiKey={process.env.NEXT_PUBLIC_ALGOLIA_API_KEY || "7005f0d871ffbbb2a5d62b566bec42c5"}
        agentId={process.env.NEXT_PUBLIC_CHAT_AGENT_ID || "3db1f581-4e8d-4570-a856-dd46204d360a"}
        indexName={process.env.NEXT_PUBLIC_INDEX_NAME || "fashion_ns"}
      />
    </div>
  )
}
