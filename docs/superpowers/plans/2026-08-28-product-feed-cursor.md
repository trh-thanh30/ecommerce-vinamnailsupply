# Product Feed Cursor Pagination Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add cursor-based Load more and same-tab F5 restoration to Search, Sale, and New Products without changing existing page-based product consumers.

**Architecture:** Add an additive `GET /products/feed` keyset endpoint with an opaque validated cursor and leave `GET /products` untouched. Add a separate TanStack `useInfiniteProducts` hook, plus a versioned session-restoration hook shared by the three storefront feed views.

**Tech Stack:** NestJS 11, Prisma 7, Zod 4, Jest 30, Next.js 16, React 19, TanStack Query 5, TypeScript 5.9, Node test runner.

## Global Constraints

- Only Search, Sale, and New Products migrate to cursor pagination.
- Category, Brand, Admin, and every existing `GET /products` consumer retain `page + limit` behavior.
- Keep the explicit Load more button; do not add automatic infinite scroll.
- Store only UI/session state in `sessionStorage`, never product payloads.
- Cursor payloads contain no sensitive data, have no time expiry, and are not device- or account-bound.
- Cursor continuation uses the selected sort field plus `id` as a deterministic tie-breaker.
- Do not add a database migration or third-party dependency.
- Feed `limit` is clamped to `1..50`; `page` is rejected on `/products/feed`.

---

## File Map

- `packages/shared/src/types/common.ts`: generic cursor pagination response contract.
- `packages/shared/src/types/product.ts`: product feed request and response contracts.
- `apps/api/src/common/response/success/success.ts`: API response class that preserves top-level cursor pagination metadata.
- `apps/api/src/module/product/use-cases/product-list-query.ts`: shared product filter/access construction for offset and cursor listing.
- `apps/api/src/module/product/use-cases/product-feed-cursor.ts`: cursor codec, canonical hashing, and keyset predicate construction.
- `apps/api/src/module/product/use-cases/list-product-feed.use-case.ts`: feed traversal and response assembly.
- `apps/api/src/module/product/repository/product.repository.ts`: keyset page query with total count against the unpaginated filter.
- `apps/api/src/module/product/product.{controller,service,module}.ts`: route and dependency wiring.
- `apps/main/app/api/product.api.ts`: `/products/feed` API client method.
- `apps/main/app/hooks/useProduct.ts`: `useInfiniteProducts` hook.
- `apps/main/lib/product-feed-session.ts`: pure versioned session-state parsing and serialization.
- `apps/main/app/hooks/useProductFeedSession.ts`: pre-query hydration plus post-query replay, scroll persistence, and restoration coordination.
- `apps/main/app/views/{search,sale,new-product}/*View.tsx`: cursor feed consumers.
- `apps/main/app/components/ui/LoadMoreSection.tsx`: retry label support without changing existing callers.

---

### Task 1: Add Shared Cursor Response Contracts

**Files:**

- Modify: `packages/shared/src/types/common.ts`
- Modify: `packages/shared/src/types/product.ts`
- Modify: `apps/api/src/common/response/success/success.ts`
- Create: `apps/api/src/common/response/success/success.spec.ts`

**Interfaces:**

- Produces: `CursorPaginationInfo`, `CursorPaginatedResponse<T, TMeta>`, `ProductFeedQueryParams`, `ProductFeedResponse`, and API `CursorPaginatedResponse.from(...)`.

- [ ] **Step 1: Write the failing cursor-response test**

```ts
import { CursorPaginatedResponse } from './success';

describe('CursorPaginatedResponse', () => {
  it('serializes cursor metadata at the top level', () => {
    const response = CursorPaginatedResponse.from(
      [{ id: 'product-1' }],
      15,
      20,
      'cursor-2',
      true,
      'Products retrieved successfully',
    );

    expect(response.toJSON()).toMatchObject({
      success: true,
      data: [{ id: 'product-1' }],
      pagination: {
        limit: 15,
        total: 20,
        nextCursor: 'cursor-2',
        hasNextPage: true,
      },
    });
  });
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run: `pnpm --filter @repo/api exec jest src/common/response/success/success.spec.ts --runInBand`

Expected: FAIL because `CursorPaginatedResponse` is not exported.

- [ ] **Step 3: Add the API response class**

Append this class beside `PaginatedResponse` in `success.ts`:

```ts
export class CursorPaginatedResponse<T> extends ApiResponse<T[]> {
  public pagination: {
    limit: number;
    total: number;
    nextCursor: string | null;
    hasNextPage: boolean;
  };

  constructor(
    data: T[],
    limit: number,
    total: number,
    nextCursor: string | null,
    hasNextPage: boolean,
    message?: string,
  ) {
    super(true, data, message);
    this.pagination = { limit, total, nextCursor, hasNextPage };
  }

  static from<T>(
    data: T[],
    limit: number,
    total: number,
    nextCursor: string | null,
    hasNextPage: boolean,
    message?: string,
  ): CursorPaginatedResponse<T> {
    return new CursorPaginatedResponse(data, limit, total, nextCursor, hasNextPage, message);
  }

  toJSON() {
    return { ...super.toJSON(), pagination: this.pagination };
  }
}
```

- [ ] **Step 4: Add shared browser/server contracts**

Add to `packages/shared/src/types/common.ts`:

```ts
export interface CursorPaginationInfo {
  limit: number;
  total: number;
  nextCursor: string | null;
  hasNextPage: boolean;
}

export interface CursorPaginatedResponse<T, TMeta = ResponseMetadata> {
  data: T[];
  pagination: CursorPaginationInfo;
  meta?: TMeta;
}
```

Add to `packages/shared/src/types/product.ts` and import `CursorPaginatedResponse` from `./common`:

```ts
export type ProductFeedQueryParams = Omit<ProductQueryParams, 'page'> & {
  cursor?: string;
};

export interface ProductFeedResponse extends CursorPaginatedResponse<
  Product,
  ResponseMetadata & ProductResponseMetadata
> {}
```

- [ ] **Step 5: Run tests and type checking**

Run: `pnpm --filter @repo/api exec jest src/common/response/success/success.spec.ts --runInBand`

Expected: PASS.

Run: `pnpm --filter @repo/shared check-types`

Expected: exit code 0.

- [ ] **Step 6: Commit the contract**

```bash
git add packages/shared/src/types/common.ts packages/shared/src/types/product.ts apps/api/src/common/response/success/success.ts apps/api/src/common/response/success/success.spec.ts
git commit -m "feat: add cursor pagination response contracts"
```

---

### Task 2: Implement and Test the Opaque Product Feed Cursor

**Files:**

- Create: `apps/api/src/module/product/use-cases/product-feed-cursor.ts`
- Create: `apps/api/src/module/product/tests/product-feed-cursor.spec.ts`

**Interfaces:**

- Produces: `ProductFeedSortField`, `ProductFeedSortDirection`, `ProductFeedCursorV1`, `createProductFeedQueryHash(input)`, `encodeProductFeedCursor(cursor)`, `decodeProductFeedCursor(raw)`, and `buildProductFeedContinuation(cursor)`.

- [ ] **Step 1: Write failing codec and keyset tests**

```ts
import { UnprocessableEntityException } from '@nestjs/common';
import {
  buildProductFeedContinuation,
  createProductFeedQueryHash,
  decodeProductFeedCursor,
  encodeProductFeedCursor,
} from '../use-cases/product-feed-cursor';

describe('product feed cursor', () => {
  const cursor = {
    v: 1 as const,
    sortBy: 'created_at' as const,
    direction: 'desc' as const,
    value: '2026-08-20T10:00:00.000Z',
    id: 'product-123',
    queryHash: 'abc123',
  };

  it('round-trips an opaque Base64URL cursor', () => {
    expect(decodeProductFeedCursor(encodeProductFeedCursor(cursor))).toEqual(cursor);
  });

  it('rejects malformed and unsupported cursors', () => {
    expect(() => decodeProductFeedCursor('not-json')).toThrow(UnprocessableEntityException);
    const unsupported = Buffer.from(JSON.stringify({ ...cursor, v: 2 })).toString('base64url');
    expect(() => decodeProductFeedCursor(unsupported)).toThrow('Invalid cursor');
  });

  it('hashes canonical query objects independently of key order', () => {
    expect(
      createProductFeedQueryHash({
        where: { a: 1, b: 2 },
        sortBy: 'created_at',
        direction: 'desc',
      }),
    ).toBe(
      createProductFeedQueryHash({
        where: { b: 2, a: 1 },
        sortBy: 'created_at',
        direction: 'desc',
      }),
    );
  });

  it('builds a descending continuation with an id tie-breaker', () => {
    expect(buildProductFeedContinuation(cursor)).toEqual({
      OR: [
        { created_at: { lt: new Date(cursor.value) } },
        { AND: [{ created_at: new Date(cursor.value) }, { id: { lt: cursor.id } }] },
      ],
    });
  });
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run: `pnpm --filter @repo/api exec jest src/module/product/tests/product-feed-cursor.spec.ts --runInBand`

Expected: FAIL because `product-feed-cursor.ts` does not exist.

- [ ] **Step 3: Implement the codec and canonical hash**

Implement the file with these exact public types and validation rules:

```ts
import { createHash } from 'node:crypto';
import { UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

export const PRODUCT_FEED_SORT_FIELDS = [
  'created_at',
  'base_price',
  'sale_price',
  'view_count',
] as const;
export type ProductFeedSortField = (typeof PRODUCT_FEED_SORT_FIELDS)[number];
export type ProductFeedSortDirection = 'asc' | 'desc';

const cursorSchema = z.object({
  v: z.literal(1),
  sortBy: z.enum(PRODUCT_FEED_SORT_FIELDS),
  direction: z.enum(['asc', 'desc']),
  value: z.union([z.string(), z.number()]),
  id: z.string().min(1),
  queryHash: z.string().min(1),
});

export type ProductFeedCursorV1 = z.infer<typeof cursorSchema>;

const invalidCursor = () => new UnprocessableEntityException('Invalid cursor');

function canonicalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }
  return value;
}

export function createProductFeedQueryHash(input: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(input)))
    .digest('base64url')
    .slice(0, 22);
}

export function encodeProductFeedCursor(cursor: ProductFeedCursorV1): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

export function decodeProductFeedCursor(raw: string): ProductFeedCursorV1 {
  try {
    const parsed = cursorSchema.parse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')));
    const valueIsNumber = parsed.sortBy === 'view_count';
    if (valueIsNumber !== (typeof parsed.value === 'number')) throw invalidCursor();
    if (parsed.sortBy !== 'view_count' && typeof parsed.value !== 'string') throw invalidCursor();
    if (parsed.sortBy === 'created_at' && Number.isNaN(Date.parse(parsed.value as string))) {
      throw invalidCursor();
    }
    return parsed;
  } catch {
    throw invalidCursor();
  }
}
```

- [ ] **Step 4: Implement keyset predicates for all four sort fields**

Use `lt` for descending and `gt` for ascending. Convert `created_at` to `Date`, keep decimal values as strings, and keep `view_count` as a number:

```ts
export function buildProductFeedContinuation(
  cursor: ProductFeedCursorV1,
): Prisma.ProductWhereInput {
  const comparison = cursor.direction === 'desc' ? 'lt' : 'gt';
  const value = cursor.sortBy === 'created_at' ? new Date(String(cursor.value)) : cursor.value;
  return {
    OR: [
      { [cursor.sortBy]: { [comparison]: value } },
      {
        AND: [{ [cursor.sortBy]: value }, { id: { [comparison]: cursor.id } }],
      },
    ],
  };
}
```

- [ ] **Step 5: Run codec tests**

Run: `pnpm --filter @repo/api exec jest src/module/product/tests/product-feed-cursor.spec.ts --runInBand`

Expected: PASS.

- [ ] **Step 6: Commit the codec**

```bash
git add apps/api/src/module/product/use-cases/product-feed-cursor.ts apps/api/src/module/product/tests/product-feed-cursor.spec.ts
git commit -m "feat: add product feed cursor codec"
```

---

### Task 3: Add the Keyset Product Feed Endpoint

**Files:**

- Create: `apps/api/src/module/product/use-cases/product-list-query.ts`
- Create: `apps/api/src/module/product/use-cases/list-product-feed.use-case.ts`
- Create: `apps/api/src/module/product/tests/list-product-feed.use-case.spec.ts`
- Modify: `apps/api/src/module/product/use-cases/list-products.use-case.ts`
- Modify: `apps/api/src/module/product/repository/product.repository.ts`
- Modify: `apps/api/src/module/product/product.service.ts`
- Modify: `apps/api/src/module/product/product.controller.ts`
- Modify: `apps/api/src/module/product/product.module.ts`
- Modify: `apps/api/src/module/product/tests/product-view.controller.spec.ts`

**Interfaces:**

- Consumes: Task 1 cursor response class and Task 2 cursor functions.
- Produces: `ProductService.findFeed(query, options, currentUser)` and public `GET /products/feed`.

- [ ] **Step 1: Write failing feed-use-case tests**

Create a repository mock exposing `findAllDescendantCategoryIds`, `listFeed`, and `aggregatePriceRange`. Test these concrete behaviors:

```ts
it('requests limit plus one and emits a cursor from the last returned row', async () => {
  repository.listFeed.mockResolvedValueOnce([
    [product('p3', '2026-08-03'), product('p2', '2026-08-02'), product('p1', '2026-08-01')],
    8,
  ]);
  repository.aggregatePriceRange.mockResolvedValueOnce({ _max: { base_price: 200 } });

  const result = await useCase.execute(
    { where: {}, take: 2 },
    { sortBy: 'created_at', direction: 'desc' },
  );

  expect(repository.listFeed).toHaveBeenCalledWith(
    expect.objectContaining({ take: 3, orderBy: [{ created_at: 'desc' }, { id: 'desc' }] }),
  );
  expect(result.data.map(({ id }) => id)).toEqual(['p3', 'p2']);
  expect(result.pagination).toMatchObject({ total: 8, limit: 2, hasNextPage: true });
  expect(result.pagination.nextCursor).toEqual(expect.any(String));
});

it('rejects a cursor whose hash does not match the effective query', async () => {
  const cursor = encodeProductFeedCursor({
    v: 1,
    sortBy: 'created_at',
    direction: 'desc',
    value: '2026-08-02T00:00:00.000Z',
    id: 'p2',
    queryHash: 'wrong-query',
  });
  await expect(
    useCase.execute({ where: {}, take: 15 }, { sortBy: 'created_at', direction: 'desc', cursor }),
  ).rejects.toThrow('Invalid cursor');
});
```

The `product(...)` fixture must include `base_price`, nullable `sale_price`, nullable `wholesale_price`, `created_at`, `view_count`, and `variants: []` so `serializeProduct` executes normally.

- [ ] **Step 2: Run the feed test and confirm RED**

Run: `pnpm --filter @repo/api exec jest src/module/product/tests/list-product-feed.use-case.spec.ts --runInBand`

Expected: FAIL because `ListProductFeedUseCase` does not exist.

- [ ] **Step 3: Extract shared effective product filters**

Move the existing category-descendant expansion, `in_stock_only`, `has_brand`, `on_sale`, `AND`, deletion, and role-based status logic from `ListProductsUseCase` into:

```ts
export async function resolveProductListWhere(
  repository: ProductRepository,
  where: Record<string, unknown>,
  currentUser?: ProductPricingUser | null,
): Promise<Prisma.ProductWhereInput>;

export function omitProductPriceRangeFilter(
  where: Prisma.ProductWhereInput,
): Prisma.ProductWhereInput;
```

Update `ListProductsUseCase.execute` to call these functions before its existing `repository.list(...)` and `aggregatePriceRange(...)` operations. Its returned shape and offset behavior remain unchanged.

- [ ] **Step 4: Add the focused repository operation**

Refactor the repeated Prisma include into a private repository helper and add:

```ts
listFeed(params: {
  where: Prisma.ProductWhereInput;
  continuation?: Prisma.ProductWhereInput;
  take: number;
  orderBy: Prisma.ProductOrderByWithRelationInput[];
}) {
  const { where, continuation, take, orderBy } = params;
  const pageWhere = continuation ? { AND: [where, continuation] } : where;
  return Promise.all([
    this.findListProducts({ where: pageWhere, take, skip: 0, orderBy }),
    this.prisma.product.count({ where }),
  ]);
}
```

The existing `list` method must call the same `findListProducts` helper and retain its old signature and count behavior.

- [ ] **Step 5: Implement `ListProductFeedUseCase`**

Use this public signature:

```ts
execute(
  query: { where: Record<string, unknown>; take: number },
  options: {
    cursor?: string;
    sortBy: ProductFeedSortField;
    direction: ProductFeedSortDirection;
  },
  currentUser?: ProductPricingUser | null,
): Promise<{
  data: ReturnType<typeof serializeProduct>[];
  pagination: { limit: number; total: number; nextCursor: string | null; hasNextPage: boolean };
  meta: { priceRange: { min: number; max: number } };
}>;
```

Implementation sequence inside `execute`:

1. Resolve the effective filter with `resolveProductListWhere`.
2. Clamp `take` to `1..50`.
3. Hash `{ where: finalWhere, sortBy, direction }`.
4. Decode a supplied cursor and require exact `sortBy`, `direction`, and `queryHash` matches.
5. Build continuation and order by `[{ [sortBy]: direction }, { id: direction }]`.
6. Request `limit + 1`, remove the extra row, and encode the last returned row only when another page exists.
7. Serialize products with the current customer tier.
8. Calculate the same max base-price metadata as the existing offset use case.

Normalize cursor values with:

```ts
function cursorValue(product: Record<string, unknown>, sortBy: ProductFeedSortField) {
  const value = product[sortBy];
  if (sortBy === 'created_at') return (value as Date).toISOString();
  if (sortBy === 'view_count') return Number(value);
  return String(value);
}
```

- [ ] **Step 6: Wire service, module, and controller**

Register `ListProductFeedUseCase` in `ProductModule`, inject it into `ProductService`, and expose `findFeed` with the same arguments as the use case.

Add `@Get('feed')` before dynamic ID routes. Use a `FilterParse` configuration matching `findAll`, with `sale_price` added to `allowedSortBy`. Read raw `cursor` and `page` with `@Query`. Reject a defined `page` with `UnprocessableEntityException('page is not supported for product feeds')`. Default to `created_at desc` and return:

```ts
const result = await this.productService.findFeed(
  { where: query.prismaQuery.where, take: query.limit },
  { cursor, sortBy: sortBy ?? 'created_at', direction: sort ?? 'desc' },
  pricingUser,
);
const response = CursorPaginatedResponse.from(
  result.data,
  result.pagination.limit,
  result.pagination.total,
  result.pagination.nextCursor,
  result.pagination.hasNextPage,
  'Products retrieved successfully',
);
Object.assign(response.meta, result.meta);
return response;
```

- [ ] **Step 7: Add controller regression assertions**

Extend the controller test fixture with `findFeed`. Assert that `/feed` controller logic delegates the effective `where`, clamped/parsed limit, cursor, sort, and pricing user, and separately assert that passing `page='2'` rejects with the explicit validation message.

- [ ] **Step 8: Run backend product tests**

Run: `pnpm --filter @repo/api exec jest src/module/product/tests/product-feed-cursor.spec.ts src/module/product/tests/list-product-feed.use-case.spec.ts src/module/product/tests/product-view.controller.spec.ts --runInBand`

Expected: PASS.

Run: `pnpm --filter @repo/api exec jest src/module/product --runInBand`

Expected: PASS with no regression in existing product tests.

- [ ] **Step 9: Commit the backend feed**

```bash
git add apps/api/src/module/product
git commit -m "feat: add cursor-based product feed endpoint"
```

---

### Task 4: Add the Storefront Infinite Product Client

**Files:**

- Modify: `apps/main/app/api/product.api.ts`
- Modify: `apps/main/app/hooks/useProduct.ts`
- Create: `apps/main/tests/product-feed-client.test.mjs`

**Interfaces:**

- Consumes: `ProductFeedQueryParams` and `ProductFeedResponse` from Task 1.
- Produces: `productApi.getProductFeed(params)`, `useInfiniteProducts(params, options)`, and `isInvalidProductFeedCursorError(error)`.

- [ ] **Step 1: Add a failing source-contract test**

Follow the existing storefront Node tests and assert the client calls `/products/feed`, the hook uses `useInfiniteQuery`, `initialPageParam`, and `getNextPageParam`, and the old `useProducts` implementation remains present.

```js
test('product feed client and hook use the cursor endpoint', async () => {
  const [api, hook] = await Promise.all([
    readAppFile('api', 'product.api.ts'),
    readAppFile('hooks', 'useProduct.ts'),
  ]);
  assert.match(api, /getProductFeed/);
  assert.match(api, /['"]\/products\/feed['"]/);
  assert.match(hook, /useInfiniteQuery/);
  assert.match(hook, /initialPageParam:\s*undefined/);
  assert.match(hook, /getNextPageParam/);
  assert.match(hook, /export const useProducts/);
});
```

- [ ] **Step 2: Run the storefront test and confirm RED**

Run: `node --test apps/main/tests/product-feed-client.test.mjs`

Expected: FAIL because the feed client and hook are absent.

- [ ] **Step 3: Add the API method**

```ts
getProductFeed: async (params?: ProductFeedQueryParams) => {
  const response = await http.get<ProductFeedResponse>('/products/feed', { params });
  return response.data;
},
```

- [ ] **Step 4: Add the infinite query hook**

Import `useInfiniteQuery` and add:

```ts
export const useInfiniteProducts = (
  params: Omit<ProductFeedQueryParams, 'cursor'>,
  options?: { enabled?: boolean },
) =>
  useInfiniteQuery({
    queryKey: ['products', 'feed', params],
    queryFn: ({ pageParam }) => productApi.getProductFeed({ ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage ? (lastPage.pagination.nextCursor ?? undefined) : undefined,
    ...options,
  });
```

Add a dependency-free error guard that returns `true` only when an object-shaped HTTP error has `response.status === 422` and its response payload contains the message `Invalid cursor`. Configure the infinite query retry function to return `false` for that error and otherwise retry fewer than three times.

- [ ] **Step 5: Test and type-check**

Run: `node --test apps/main/tests/product-feed-client.test.mjs`

Expected: PASS.

Run: `pnpm --filter @repo/main check-types`

Expected: exit code 0.

- [ ] **Step 6: Commit the client hook**

```bash
git add apps/main/app/api/product.api.ts apps/main/app/hooks/useProduct.ts apps/main/tests/product-feed-client.test.mjs
git commit -m "feat: add infinite product feed client"
```

---

### Task 5: Add Versioned Session Restoration

**Files:**

- Create: `apps/main/lib/product-feed-session.ts`
- Create: `apps/main/app/hooks/useProductFeedSession.ts`
- Create: `apps/main/tests/product-feed-session.test.mjs`

**Interfaces:**

- Produces: `ProductFeedSessionV1`, `readProductFeedSession`, `writeProductFeedSession`, `clearProductFeedSession`, `useProductFeedHydration(options)`, and `useProductFeedRestoration(options)`.

- [ ] **Step 1: Write failing pure session-state tests**

Import `../lib/product-feed-session.ts` from the Node test and cover valid parsing, invalid JSON, wrong versions, invalid page counts, and round-trip serialization:

```js
test('parses a valid versioned feed session', () => {
  const state = parseProductFeedSession(
    JSON.stringify({
      version: 1,
      filters: {},
      sortValue: 'date',
      itemsPerPage: 15,
      loadedPageCount: 3,
      scrollY: 1200,
    }),
  );
  assert.equal(state?.loadedPageCount, 3);
});

test('rejects malformed or unsupported feed sessions', () => {
  assert.equal(parseProductFeedSession('{'), null);
  assert.equal(parseProductFeedSession(JSON.stringify({ version: 2 })), null);
});
```

- [ ] **Step 2: Run the session test and confirm RED**

Run: `node --test apps/main/tests/product-feed-session.test.mjs`

Expected: FAIL because the session module does not exist.

- [ ] **Step 3: Implement the pure versioned session utility**

Use a Zod schema with this exact persisted shape:

```ts
export interface ProductFeedSessionV1 {
  version: 1;
  filters: AdvancedFiltersState;
  selectedBrand: string | null;
  sortValue: string;
  itemsPerPage: number;
  loadedPageCount: number;
  scrollY: number;
}
```

`parseProductFeedSession(raw)` returns `null` for malformed JSON or schema mismatch. `readProductFeedSession(key)` removes an invalid stored value. `writeProductFeedSession(key, state)` uses `JSON.stringify`; `clearProductFeedSession(key)` removes the key. Every function guards `typeof window === 'undefined'`.

- [ ] **Step 4: Implement pre-query hydration and post-query restoration hooks**

Use these public APIs so stored UI state is applied before the infinite query becomes enabled:

```ts
interface UseProductFeedHydrationOptions {
  storageKey: string;
  onRestore: (state: ProductFeedSessionV1) => void;
}

export function useProductFeedHydration(options: UseProductFeedHydrationOptions): {
  isHydrated: boolean;
  restoreTarget: Pick<ProductFeedSessionV1, 'loadedPageCount' | 'scrollY'>;
};

interface UseProductFeedRestorationOptions {
  storageKey: string;
  state: Omit<ProductFeedSessionV1, 'version' | 'loadedPageCount' | 'scrollY'>;
  fetchNextPage: () => Promise<unknown>;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  loadedPageCount: number;
  renderedItemCount: number;
  restoreTarget: Pick<ProductFeedSessionV1, 'loadedPageCount' | 'scrollY'>;
}

export function useProductFeedRestoration(options: UseProductFeedRestorationOptions): {
  recordLoadedPageCount: (count: number) => void;
  resetFeedSession: () => void;
};
```

Behavior inside the hook:

- `useProductFeedHydration` reads once on mount, invokes `onRestore` with stored filters, brand, sort, and item count, then sets `isHydrated=true`. Missing/invalid state produces `{ loadedPageCount: 1, scrollY: 0 }`.
- The component passes `enabled: isHydrated` to `useInfiniteProducts`, so no request can run with default state before restoration is applied.
- `useProductFeedRestoration` calls `fetchNextPage` sequentially until `loadedPageCount` reaches the stored target or `hasNextPage=false`.
- Guard replay with a ref so Strict Mode cannot start a second replay.
- Restore scroll only after replay completes and `document.documentElement.scrollHeight >= scrollY + window.innerHeight`.
- Persist scroll through one `requestAnimationFrame`-throttled scroll listener and a final `pagehide` listener.
- Merge `recordLoadedPageCount` updates into the latest stored state.
- `resetFeedSession` writes page count `1` and scroll `0` for the current filter/sort state.

- [ ] **Step 5: Run session tests and storefront type checking**

Run: `node --test apps/main/tests/product-feed-session.test.mjs`

Expected: PASS.

Run: `pnpm --filter @repo/main check-types`

Expected: exit code 0.

- [ ] **Step 6: Commit session restoration**

```bash
git add apps/main/lib/product-feed-session.ts apps/main/app/hooks/useProductFeedSession.ts apps/main/tests/product-feed-session.test.mjs
git commit -m "feat: persist product feed session state"
```

---

### Task 6: Migrate Search, Sale, and New Products

**Files:**

- Modify: `apps/main/app/views/search/SearchView.tsx`
- Modify: `apps/main/app/views/sale/SaleProductView.tsx`
- Modify: `apps/main/app/views/new-product/NewProductView.tsx`
- Modify: `apps/main/app/components/ui/LoadMoreSection.tsx`
- Create: `apps/main/tests/product-feed-views.test.mjs`

**Interfaces:**

- Consumes: `useInfiniteProducts` from Task 4 plus `useProductFeedHydration` and `useProductFeedRestoration` from Task 5.
- Produces: cursor Load more plus F5 replay/scroll restoration on all three approved views.

- [ ] **Step 1: Write a failing migration contract test**

Read all three source files and assert each imports `useInfiniteProducts`, `useProductFeedHydration`, and `useProductFeedRestoration`, calls `fetchNextPage`, derives products from `data.pages.flatMap`, and no longer contains `visibleCount` or a `useProducts` import. Also assert `LoadMoreSection` supports `idleLabel` and defaults it to `Load More`.

- [ ] **Step 2: Run the view contract test and confirm RED**

Run: `node --test apps/main/tests/product-feed-views.test.mjs`

Expected: FAIL because all three views still use increasing limits.

- [ ] **Step 3: Extend the Load more component for retry copy**

Add `idleLabel?: string` to props, default it to `'Load More'`, and render `idleLabel` in the non-loading branch. Existing callers remain unchanged.

- [ ] **Step 4: Migrate Search**

Replace `visibleCount` and `useProducts` with `useInfiniteProducts({ limit: itemsPerPage, ...existingEffectiveFilters })`. Derive:

```ts
const products = productsData?.pages.flatMap((page) => page.data) ?? [];
const firstPage = productsData?.pages[0];
const totalItems = firstPage?.pagination.total ?? 0;
const priceRange = firstPage?.meta?.priceRange;
```

Use storage key `product-feed:v1:search:${encodeURIComponent(query)}`. Call `useProductFeedHydration` before the query, apply its `onRestore` callback to `advancedFilters`, `selectedBrand`, `sortValue`, and `itemsPerPage`, then pass `enabled: isHydrated` to `useInfiniteProducts`. Pass the query result to `useProductFeedRestoration` after the query call. Selecting Load more awaits `fetchNextPage()` and records `productsData.pages.length + 1`. Use `hasNextPage`, `isFetchingNextPage`, and `isFetchNextPageError`; retry uses the same `fetchNextPage` call and displays `Retry` through `idleLabel`.

When query, filter, brand, sort, or chunk size changes through user interaction, call `resetFeedSession()` before the new query state is applied. Pass `isFetching` to `useFilterApplication` so existing filter toast behavior remains intact.

If `isFetchNextPageError` and `isInvalidProductFeedCursorError(error)` are both true, reset the stored session to one page and call `queryClient.resetQueries({ queryKey: ['products', 'feed', feedParams], exact: true })`. This restarts the active feed from its first page and cannot enter an automatic retry loop.

- [ ] **Step 5: Migrate Sale**

Apply the same feed flow with storage key `product-feed:v1:sale` and preserve `on_sale: true`. Keep `sale_price` for ascending/descending price sorting. Restore filter, brand, sort, chunk count, and scroll exactly as Search does.

- [ ] **Step 6: Migrate New Products**

Apply the same feed flow with storage key `product-feed:v1:new-products`. Preserve the existing default `created_at desc` ordering and all filters. Restore filter, brand, sort, chunk count, and scroll exactly as the other two feeds do.

Both Sale and New Products must include the same `422 Invalid cursor` reset behavior specified for Search, using their own `feedParams` query key and session key.

- [ ] **Step 7: Run storefront tests and type checking**

Run: `pnpm --filter @repo/main test`

Expected: all Node tests PASS.

Run: `pnpm --filter @repo/main check-types`

Expected: exit code 0.

- [ ] **Step 8: Run backend and shared verification**

Run: `pnpm --filter @repo/shared check-types`

Expected: exit code 0.

Run: `pnpm --filter @repo/api exec jest src/module/product src/common/response/success/success.spec.ts --runInBand`

Expected: PASS.

Run: `pnpm --filter @repo/api build`

Expected: exit code 0.

- [ ] **Step 9: Run formatting and inspect the final diff**

Run: `pnpm exec prettier --write packages/shared/src/types/common.ts packages/shared/src/types/product.ts apps/api/src/common/response/success/success.ts apps/api/src/common/response/success/success.spec.ts apps/api/src/module/product apps/main/app/api/product.api.ts apps/main/app/hooks/useProduct.ts apps/main/app/hooks/useProductFeedSession.ts apps/main/lib/product-feed-session.ts apps/main/app/views/search/SearchView.tsx apps/main/app/views/sale/SaleProductView.tsx apps/main/app/views/new-product/NewProductView.tsx apps/main/app/components/ui/LoadMoreSection.tsx apps/main/tests/product-feed-*.test.mjs`

Expected: formatter exits 0.

Run: `git diff --check`

Expected: no whitespace errors.

- [ ] **Step 10: Commit the three feed migrations**

```bash
git add apps/main/app/views/search/SearchView.tsx apps/main/app/views/sale/SaleProductView.tsx apps/main/app/views/new-product/NewProductView.tsx apps/main/app/components/ui/LoadMoreSection.tsx apps/main/tests/product-feed-views.test.mjs
git commit -m "feat: restore cursor product feeds after refresh"
```

---

## Final Manual Verification

- Open Search, select Load more at least twice, note the Network panel requests exactly `limit` new products per click, F5, and confirm the same number of chunks and scroll position return.
- Repeat on Sale and New Products.
- Change sort, filters, selected brand, and search query; confirm each starts at the first chunk and never appends products from the prior query.
- Force one next-page request to fail; confirm existing products stay visible and Retry succeeds.
- Open a Category, Brand, and Admin product listing; confirm requests still use `page + limit` and pagination controls behave unchanged.
- Close the tab, open a new tab, and confirm the feed starts from its first chunk.
