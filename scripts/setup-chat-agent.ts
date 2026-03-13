import { fetchProviders, upsertAgent } from "./lib/agent-api.js";
import { writeEnvVar } from "./lib/env.js";
import { algoliaSearchIndex, showItems, addToCart } from "./lib/tools.js";
import type { AgentConfig } from "./lib/types.js";

export async function setupChatAgent() {
  const appId = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID;
  const apiKey = process.env.ALGOLIA_ADMIN_API_KEY;
  const existingAgentId = process.env.NEXT_PUBLIC_CHAT_AGENT_ID || undefined;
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
    name: "Sidepanel Chat Agent",
    model: "gpt-4.1-mini",
    providerId,
    instructions: `You are a helpful shopping assistant embedded in a sidepanel chat. You help users find products, answer questions about items, and assist with purchases.

When a user asks about products, search the index and display results using the showItems tool. Be conversational and helpful. If a user wants to buy something, use the addToCart tool.

Keep responses concise and friendly. Use markdown formatting for readability.`,
    tools: [
      algoliaSearchIndex([
        {
          index: indexName,
          description: "Fashion products catalog",
        },
      ]),
      showItems,
      addToCart,
    ],
  };

  console.log("Setting up Chat Agent...");
  const agentId = await upsertAgent(appId, apiKey, existingAgentId, config);

  if (!existingAgentId) {
    writeEnvVar("NEXT_PUBLIC_CHAT_AGENT_ID", agentId);
  }

  return agentId;
}

// Run directly if this is the entry script
const isDirectRun =
  process.argv[1]?.endsWith("setup-chat-agent.ts") ||
  process.argv[1]?.endsWith("setup-chat-agent.js");

if (isDirectRun) {
  setupChatAgent()
    .then((id) => console.log(`\nChat agent ready: ${id}`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
