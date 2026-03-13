import { fetchProviders, upsertAgent } from "./lib/agent-api.js";
import { writeEnvVar } from "./lib/env.js";
import { algoliaSearchIndex, showItems } from "./lib/tools.js";
import type { AgentConfig } from "./lib/types.js";

export async function setupSearchAgent() {
  const appId = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID;
  const apiKey = process.env.ALGOLIA_ADMIN_API_KEY;
  const existingAgentId = process.env.NEXT_PUBLIC_SEARCH_AGENT_ID || undefined;
  const indexName = process.env.ALGOLIA_INDEX_NAME || "fashion_ns";

  if (!appId || !apiKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_ALGOLIA_APP_ID or ALGOLIA_ADMIN_API_KEY"
    );
  }

  const providerId =
    process.env.ALGOLIA_AGENT_PROVIDER_ID ||
    (await fetchProviders(appId, apiKey));

  const config: AgentConfig = {
    name: "Search with AI Agent",
    model: "gpt-4.1-mini",
    providerId,
    instructions: `You are a search assistant that helps users find products. When a user searches for something, use the search index to find relevant results and display them using the showItems tool.

Focus on understanding the user's intent and returning the most relevant results. If the query is ambiguous, ask clarifying questions. Present results clearly using the showItems tool.

Keep responses concise. Use markdown formatting for readability.`,
    tools: [
      algoliaSearchIndex([
        {
          index: indexName,
          description: "Fashion products catalog",
        },
      ]),
      showItems,
    ],
  };

  console.log("Setting up Search Agent...");
  const agentId = await upsertAgent(appId, apiKey, existingAgentId, config);

  if (!existingAgentId) {
    writeEnvVar("NEXT_PUBLIC_SEARCH_AGENT_ID", agentId);
  }

  return agentId;
}

// Run directly if this is the entry script
const isDirectRun =
  process.argv[1]?.endsWith("setup-search-agent.ts") ||
  process.argv[1]?.endsWith("setup-search-agent.js");

if (isDirectRun) {
  setupSearchAgent()
    .then((id) => console.log(`\nSearch agent ready: ${id}`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
