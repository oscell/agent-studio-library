import type { AgentConfig } from "./types.js";

function baseUrl(appId: string) {
  return `https://${appId}.algolia.net/agent-studio/1`;
}

function headers(appId: string, apiKey: string) {
  return {
    "x-algolia-application-id": appId,
    "x-algolia-api-key": apiKey,
    "Content-Type": "application/json",
  };
}

export async function fetchProviders(
  appId: string,
  apiKey: string
): Promise<string> {
  const res = await fetch(`${baseUrl(appId)}/providers`, {
    headers: headers(appId, apiKey),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch providers: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  const providers = data.providers ?? data;
  if (!Array.isArray(providers) || providers.length === 0) {
    throw new Error("No providers found");
  }
  return providers[0].id;
}

export async function createAgent(
  appId: string,
  apiKey: string,
  config: AgentConfig
): Promise<string> {
  const res = await fetch(`${baseUrl(appId)}/agents`, {
    method: "POST",
    headers: headers(appId, apiKey),
    body: JSON.stringify({
      name: config.name,
      instructions: config.instructions,
      model: config.model,
      providerId: config.providerId,
      tools: config.tools,
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to create agent: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.agentId ?? data.id;
}

export async function updateAgent(
  appId: string,
  apiKey: string,
  agentId: string,
  config: AgentConfig
): Promise<void> {
  const res = await fetch(`${baseUrl(appId)}/agents/${agentId}`, {
    method: "PATCH",
    headers: headers(appId, apiKey),
    body: JSON.stringify({
      name: config.name,
      instructions: config.instructions,
      model: config.model,
      providerId: config.providerId,
      tools: config.tools,
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update agent: ${res.status} ${await res.text()}`);
  }
}

export async function publishAgent(
  appId: string,
  apiKey: string,
  agentId: string
): Promise<void> {
  const res = await fetch(`${baseUrl(appId)}/agents/${agentId}/publish`, {
    method: "POST",
    headers: headers(appId, apiKey),
  });
  if (!res.ok) {
    throw new Error(`Failed to publish agent: ${res.status} ${await res.text()}`);
  }
}

export async function upsertAgent(
  appId: string,
  apiKey: string,
  agentId: string | undefined,
  config: AgentConfig
): Promise<string> {
  if (agentId) {
    console.log(`Updating existing agent ${agentId}...`);
    await updateAgent(appId, apiKey, agentId, config);
  } else {
    console.log(`Creating new agent "${config.name}"...`);
    agentId = await createAgent(appId, apiKey, config);
    console.log(`Created agent: ${agentId}`);
  }
  console.log(`Publishing agent ${agentId}...`);
  await publishAgent(appId, apiKey, agentId);
  console.log(`Agent ${agentId} published.`);
  return agentId;
}
