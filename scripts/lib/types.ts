export interface AgentTool {
  name: string;
  type: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  indices?: Array<{
    index: string;
    description: string;
    enhancedDescription?: string;
  }>;
}

export interface AgentConfig {
  name: string;
  instructions: string;
  model: string;
  providerId: string;
  tools: AgentTool[];
}
