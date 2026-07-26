import { API_BASE_URL, jsonResponse } from '../lib/discovery';

export const dynamic = 'force-static';

const paginationParameters = [
  {
    name: 'page',
    in: 'query',
    schema: { type: 'integer', minimum: 1, default: 1 },
  },
  {
    name: 'limit',
    in: 'query',
    schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
  },
] as const;

export function GET() {
  return jsonResponse(
    {
      openapi: '3.1.0',
      info: {
        title: 'Vietnam Nail Supply UK Public Catalog API',
        version: '1.0.0',
        description:
          'Read-only public endpoints used by the Vietnam Nail Supply UK storefront. Responses use the site API response envelope.',
      },
      servers: [{ url: API_BASE_URL }],
      paths: {
        '/products': {
          get: {
            operationId: 'listProducts',
            summary: 'List and search products',
            parameters: [
              ...paginationParameters,
              {
                name: 'q',
                in: 'query',
                description: 'Search product names, descriptions, SKUs, categories, and brands.',
                schema: { type: 'string', maxLength: 80 },
              },
              {
                name: 'category_id',
                in: 'query',
                schema: { type: 'string' },
              },
              {
                name: 'brand_id',
                in: 'query',
                schema: { type: 'string' },
              },
              {
                name: 'on_sale',
                in: 'query',
                schema: { type: 'boolean' },
              },
              {
                name: 'in_stock_only',
                in: 'query',
                schema: { type: 'boolean' },
              },
            ],
            responses: {
              '200': {
                description: 'Paginated products',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/PaginatedResponse' },
                  },
                },
              },
            },
          },
        },
        '/products/slug/{slug}': {
          get: {
            operationId: 'getProductBySlug',
            summary: 'Get a product by slug',
            parameters: [
              {
                name: 'slug',
                in: 'path',
                required: true,
                schema: { type: 'string' },
              },
            ],
            responses: {
              '200': {
                description: 'Product details',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/ApiResponse' },
                  },
                },
              },
              '404': { description: 'Product not found' },
            },
          },
        },
        '/categories': {
          get: {
            operationId: 'listCategories',
            summary: 'List product categories',
            parameters: paginationParameters,
            responses: {
              '200': {
                description: 'Paginated categories',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/PaginatedResponse' },
                  },
                },
              },
            },
          },
        },
        '/categories/tree': {
          get: {
            operationId: 'getCategoryTree',
            summary: 'Get the category hierarchy',
            responses: {
              '200': {
                description: 'Category tree',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/ApiResponse' },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          ApiResponse: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {},
            },
          },
          PaginatedResponse: {
            allOf: [
              { $ref: '#/components/schemas/ApiResponse' },
              {
                type: 'object',
                properties: {
                  data: { type: 'array', items: {} },
                  meta: {
                    type: 'object',
                    properties: {
                      page: { type: 'integer' },
                      limit: { type: 'integer' },
                      total: { type: 'integer' },
                    },
                  },
                },
              },
            ],
          },
        },
      },
    },
    'application/vnd.oai.openapi+json; charset=utf-8',
  );
}
