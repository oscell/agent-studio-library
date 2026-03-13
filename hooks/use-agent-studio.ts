import type { UIMessage } from "@ai-sdk/react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useMemo } from "react";

export interface AgentStudioConfig {
  applicationId: string;
  apiKey: string;
  agentId: string;
}

// Part types the Agent Studio API accepts
const KNOWN_PART_TYPES = new Set([
  "text",
  "reasoning",
  "step-start",
  "source-url",
  "source-document",
  "file",
]);

/** Strip unknown part types (e.g. data-suggestions) that the API rejects */
function sanitizeMessages(messages: UIMessage[]): UIMessage[] {
  return messages.map((msg) => ({
    ...msg,
    parts: msg.parts.filter((part) => {
      // Keep known types and any tool-* parts
      if (KNOWN_PART_TYPES.has(part.type)) return true;
      if (part.type.startsWith("tool-") || part.type === "dynamic-tool")
        return true;
      return false;
    }),
  }));
}

export function useAgentStudio(config: AgentStudioConfig) {
  const apiUrl = useMemo(
    () =>
      `https://${config.applicationId}.algolia.net/agent-studio/1/agents/${config.agentId}/completions?stream=true&compatibilityMode=ai-sdk-5`,
    [config.applicationId, config.agentId]
  );

  const transport = useMemo(() => {
    return new DefaultChatTransport({
      api: apiUrl,
      headers: {
        "x-algolia-application-id": config.applicationId,
        "x-algolia-api-key": config.apiKey,
        "content-type": "application/json",
      },
      prepareSendMessagesRequest({ id, messages, body, headers, credentials, api, trigger, messageId }) {
        return {
          body: {
            ...body,
            id,
            messages: sanitizeMessages(messages),
            trigger,
            messageId,
          },
          headers,
          credentials,
          api,
        };
      },
    });
  }, [apiUrl, config.applicationId, config.apiKey]);

  const chat = useChat({
    transport,
    async onToolCall({ toolCall }) {
      console.log("toolCall", toolCall);
      if (toolCall.dynamic) return;
    },
  });

  const isGenerating =
    chat.status === "submitted" || chat.status === "streaming";

  return {
    ...chat,
    isGenerating,
  };
}
