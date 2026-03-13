import type { AgentTool } from "./types.js";

export function algoliaSearchIndex(
  indices: Array<{
    index: string;
    description: string;
    enhancedDescription?: string;
  }>
): AgentTool {
  return {
    name: "search_index",
    type: "algolia_search_index",
    description: "Search the Algolia index for products",
    indices,
  };
}

export const showItems: AgentTool = {
  name: "showItems",
  type: "client_side",
  description: "Display product cards to the user",
  inputSchema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            objectID: { type: "string" },
            name: { type: "string" },
            brand: { type: "string" },
            price: { type: "number" },
            image_urls: {
              type: "array",
              items: { type: "string" },
            },
            url: { type: "string" },
          },
        },
      },
    },
    required: ["items"],
  },
};

export const addToCart: AgentTool = {
  name: "addToCart",
  type: "client_side",
  description: "Add a product to the user's cart",
  inputSchema: {
    type: "object",
    properties: {
      objectID: { type: "string" },
      name: { type: "string" },
      price: { type: "number" },
      quantity: { type: "number" },
    },
    required: ["objectID", "name", "price"],
  },
};
