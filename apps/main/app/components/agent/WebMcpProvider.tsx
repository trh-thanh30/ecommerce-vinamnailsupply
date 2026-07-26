'use client';

import { useEffect } from 'react';

type ToolDefinition = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<Record<string, unknown>>;
};

declare global {
  interface Navigator {
    modelContext?: {
      provideContext(context: { tools: ToolDefinition[] }): void;
    };
  }
}

function navigate(path: string) {
  window.location.assign(path);
  return Promise.resolve({
    content: [{ type: 'text', text: `Opening ${path}` }],
  });
}

export default function WebMcpProvider() {
  useEffect(() => {
    if (!navigator.modelContext?.provideContext) return;

    navigator.modelContext.provideContext({
      tools: [
        {
          name: 'search_products',
          description:
            'Search the Vietnam Nail Supply UK storefront for nail products. Opens the matching search results for the customer.',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'A product name, brand, category, SKU, or other search phrase.',
                minLength: 1,
                maxLength: 80,
              },
            },
            required: ['query'],
            additionalProperties: false,
          },
          execute: async ({ query }) => {
            if (typeof query !== 'string' || !query.trim() || query.length > 80) {
              throw new TypeError('query must be a non-empty string of at most 80 characters');
            }

            return navigate(`/search?q=${encodeURIComponent(query.trim())}`);
          },
        },
        {
          name: 'view_product',
          description: 'Open a Vietnam Nail Supply UK product page when its catalog slug is known.',
          inputSchema: {
            type: 'object',
            properties: {
              slug: {
                type: 'string',
                description: 'The product slug returned by the public catalog API.',
                pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
                maxLength: 160,
              },
            },
            required: ['slug'],
            additionalProperties: false,
          },
          execute: async ({ slug }) => {
            if (
              typeof slug !== 'string' ||
              slug.length > 160 ||
              !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
            ) {
              throw new TypeError('slug must be a valid lowercase product slug');
            }

            return navigate(`/product/${encodeURIComponent(slug)}`);
          },
        },
        {
          name: 'browse_product_categories',
          description: 'Open the Vietnam Nail Supply UK product category browser.',
          inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
          execute: async () => navigate('/product-category'),
        },
      ],
    });
  }, []);

  return null;
}
