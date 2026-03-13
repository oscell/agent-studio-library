import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ChatCircleDots, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr"

export default function Page() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="flex max-w-lg min-w-0 flex-col items-center gap-6 text-center text-sm">
        <h1 className="text-lg font-medium">Agent Studio Inspiration Library</h1>
        <p className="text-muted-foreground">
          Explore reusable UI experiences powered by Algolia Agent Studio.
        </p>

        <div className="flex items-center gap-3">
          <Button asChild>
            <Link href="/chat">
              <ChatCircleDots className="size-4" />
              Sidepanel Chat
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/search">
              <MagnifyingGlass className="size-4" />
              Search with AI
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
