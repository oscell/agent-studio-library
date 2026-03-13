import { setupChatAgent } from "./setup-chat-agent.js";
import { setupSearchAgent } from "./setup-search-agent.js";

async function main() {
  console.log("=== Agent Studio Setup ===\n");

  const chatId = await setupChatAgent();
  console.log();
  const searchId = await setupSearchAgent();

  console.log("\n=== Setup Complete ===");
  console.log(`Chat Agent:   ${chatId}`);
  console.log(`Search Agent: ${searchId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
