# CLAUDE.md — Agent Studio Inspiration Library

## What is this?
A Next.js app showcasing reusable UI components/experiences that integrate with Algolia's Agent Studio API. It serves as a component library and demo gallery for Agent Studio-powered experiences.

## Tech Stack
- **Next.js 16** (App Router, RSC, Turbopack)
- **pnpm** (package manager)
- **Tailwind CSS v4** + **shadcn** (radix-lyra style preset)
- **Phosphor Icons** (`@phosphor-icons/react`) — NOT lucide
- **Vercel AI SDK v5** (`ai@^6`, `@ai-sdk/react@^3`)
- **react-markdown** for markdown rendering (not marked)
- **algoliasearch v5**

## Commands
```bash
pnpm dev          # Dev server (Turbopack)
pnpm build        # Production build
pnpm typecheck    # Type check (tsc --noEmit)
pnpm lint         # ESLint
pnpm format       # Prettier
```

## Project Structure
```
app/page.tsx                          # Demo page wiring up experiences
components/experiences/{name}/        # Self-contained experience components
components/ui/                        # shadcn primitives (button, input, card, skeleton, sheet)
hooks/use-agent-studio.ts             # Core hook for Agent Studio API
lib/                                  # Utilities (cn, etc.)
```

## Key Architecture

### Agent Studio Hook (`hooks/use-agent-studio.ts`)
Wraps AI SDK v5 `useChat` with `DefaultChatTransport` targeting the Agent Studio completions endpoint:
```
https://{appId}.algolia.net/agent-studio/1/agents/{agentId}/completions?stream=true&compatibilityMode=ai-sdk-5
```

### AI SDK v5 Patterns (important differences from v4)
- Use `sendMessage()` — NOT `handleSubmit`
- Tool parts: use `isToolUIPart()` helper for type guards
- Tool states: `output-available`, `input-available`
- Transport: `useChat` + `DefaultChatTransport`

### Agent Studio API Auth
Headers: `x-algolia-application-id` + `x-algolia-api-key` (direct API key auth, no token exchange).

POC credentials are hardcoded in `app/page.tsx` (App ID: `3FKQCCIUWO`, Agent ID: `3db1f581-4e8d-4570-a856-dd46204d360a`).

## Conventions
- Experiences are self-contained directories under `components/experiences/{name}/`
- Hooks go in `hooks/`
- Use Phosphor icons, not lucide
- Use react-markdown for any markdown rendering
- shadcn components follow the radix-lyra style preset

## Reference
The sitesearch project at `../../sitesearch` is a related but different implementation. It uses Ask AI (`askai.algolia.com` with token auth), whereas this project uses Agent Studio (direct API key auth).
