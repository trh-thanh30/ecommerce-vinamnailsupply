# Product Feed Cursor Pagination Design

## Context

The storefront currently implements Load more by increasing the `limit` sent to `GET /products`: `15`, then `30`, then `45`. Each click downloads the previously loaded products again. Refreshing the page also resets the list to its initial size and loses the user's scroll position.

The existing `GET /products` endpoint is also used by pagination-based consumers, including Category, Brand, and Admin screens. Those consumers must retain the current `page` and `limit` contract.

## Goals

- Add cursor pagination for the Search, Sale, and New Products storefront views.
- Append only the next product chunk when the user selects Load more.
- Restore filters, sorting, the number of loaded chunks, and scroll position after an F5 refresh in the same browser tab.
- Preserve the behavior and response contract of `GET /products` for every existing page-based consumer.
- Produce stable ordering without duplicate or skipped products when multiple products share the same sort value.

## Non-goals

- Migrating Category, Brand, Admin, or other page-based screens to cursor pagination.
- Persisting feed state after a tab is closed.
- Storing product payloads in Web Storage.
- Making cursors secret, user-specific, device-specific, or time-limited.
- Adding infinite scroll triggered automatically by viewport intersection; the UI retains an explicit Load more button.

## Chosen Architecture

Add a dedicated `GET /products/feed` endpoint. `GET /products` remains unchanged and continues to accept `page` and `limit`. The dedicated endpoint avoids a union response type and prevents cursor behavior from leaking into existing pagination consumers.

The feed endpoint reuses the existing product filters, search behavior, access rules, pricing serialization, and price-range metadata. It accepts the same supported sorting fields needed by the three feed views and uses keyset pagination internally.

The storefront gains a separate `useInfiniteProducts` hook backed by TanStack Query's `useInfiniteQuery`. The existing `useProducts` hook remains unchanged.

## API Contract

### Request

```http
GET /products/feed?limit=15&cursor=<opaque-cursor>&q=gel&sort_by=created_at&sort=desc
```

Supported feed sort fields are:

- `created_at`
- `base_price`
- `sale_price` for the Sale feed, where `on_sale=true` ensures the value is not null
- `view_count`

The default ordering is `created_at desc`. The API limits `limit` to the inclusive range `1..50`.

The first request omits `cursor`. Subsequent requests pass the previous response's `nextCursor`. Supplying `page` to the feed endpoint has no effect on traversal and should be rejected during validation to keep the contract unambiguous.

### Response

```json
{
  "data": [],
  "pagination": {
    "limit": 15,
    "total": 120,
    "nextCursor": "eyJ2IjoxLC4uLn0",
    "hasNextPage": true
  },
  "meta": {
    "priceRange": {
      "min": 0,
      "max": 250
    }
  }
}
```

`nextCursor` is `null` and `hasNextPage` is `false` on the final page. `total` and `meta.priceRange` follow the same filters and access rules as `data`, preserving the current product toolbar and filter UI.

## Cursor Format and Semantics

The cursor is an opaque Base64URL-encoded JSON payload with this logical schema:

```ts
interface ProductFeedCursorV1 {
  v: 1;
  sortBy: 'created_at' | 'base_price' | 'sale_price' | 'view_count';
  direction: 'asc' | 'desc';
  value: string | number;
  id: string;
  queryHash: string;
}
```

`value` is the last returned product's selected sort value. Dates use ISO-8601 strings, decimal prices use canonical decimal strings, and counters use numbers. `id` is the deterministic tie-breaker.

`queryHash` is derived from a canonical representation of the effective search, filters, sort field, sort direction, and access scope. It catches accidental reuse of a cursor with a different query. It is not an authorization mechanism. Every request still applies product visibility and pricing rules independently.

Base64URL is encoding, not encryption. The payload contains no sensitive data. The server validates the decoded schema and only accepts allow-listed fields and value types. Cursor payloads are not tied to a browser, device, or account and have no time-based expiry.

The API returns `422 Invalid cursor` when the cursor is malformed, has an unsupported version, has the wrong value type, or does not match the current query and sort configuration.

## Keyset Query Behavior

Every feed query orders by the selected field and then by `id`, using the same direction for both fields. For descending order, the continuation condition is logically:

```text
sortField < cursor.value
OR (sortField = cursor.value AND id < cursor.id)
```

Ascending order reverses both comparisons. This continuation predicate is combined with the normal product filters and access constraints.

The repository requests `limit + 1` rows. The extra row determines `hasNextPage` and is not returned. If another page exists, the last returned row is encoded as `nextCursor`.

Because the continuation predicate contains the sort value and ID directly, deleting the product that originally produced a cursor does not invalidate that cursor. New or updated products that move before the current cursor are intentionally not injected into later pages of the same traversal.

## Backend Components

- A product-feed cursor codec owns Base64URL encoding, decoding, schema validation, cursor versioning, and query matching.
- A feed query use case owns keyset predicate construction, `limit + 1` traversal, next-cursor generation, totals, price-range metadata, visibility rules, and product serialization.
- The product repository exposes a focused keyset listing operation while retaining the existing offset-based `list` operation.
- Shared product types add feed query and response types without altering `ProductQueryParams` or `PaginatedProductsResponse`.
- The product controller exposes the static `/products/feed` route before dynamic product-ID routes and keeps `/products` unchanged.

Common product filter construction should be shared between offset and cursor use cases where practical. This refactor is limited to behavior needed to guarantee that both endpoints apply identical filters; unrelated product architecture is out of scope.

## Frontend Data Flow

`useInfiniteProducts` uses a query key containing all effective feed parameters except the cursor. Its query function receives the cursor through `pageParam`, and `getNextPageParam` returns `nextCursor` only while `hasNextPage` is true.

Each view flattens `data.pages` for rendering. Selecting Load more calls `fetchNextPage`. While that request is active, the button is disabled so the same cursor cannot be submitted twice.

Changing the keyword, filters, sorting, or chunk size creates a new query key and resets the feed to its first page. Results from different feed configurations are never concatenated.

## Session Restoration

Search, Sale, and New Products each use a distinct versioned `sessionStorage` key. The stored value contains UI state, not product data:

```ts
interface ProductFeedSessionV1 {
  version: 1;
  filters: Record<string, unknown>;
  sort: {
    sortBy: string;
    direction: 'asc' | 'desc';
  };
  itemsPerPage: number;
  loadedPageCount: number;
  scrollY: number;
}
```

The Search key also accounts for the normalized `q` URL parameter. A different search term starts a new feed state instead of restoring an unrelated result set.

On initial client mount, a view validates and hydrates its filter and sort state before enabling the feed query. The first page is fetched without a cursor. The restoration coordinator then calls `fetchNextPage` sequentially until it reaches `loadedPageCount` or the API reports no next page. After the required products render, the view restores `scrollY`. A per-mount guard prevents React Strict Mode from starting the replay twice.

Scroll position is persisted with a throttled listener and finalized on `pagehide`. Successful Load more requests update `loadedPageCount`. Filter, keyword, sort, or chunk-size changes reset the stored page count to `1` and scroll position to `0` before starting the new query.

Closing the tab clears the state naturally because it uses `sessionStorage`. Copying a cursor to another machine continues from the same logical sort position only when the effective query is identical and the underlying data has not changed; the cursor does not identify a device.

## Error Handling

- A first-page failure uses the existing full-list error state.
- A next-page failure preserves all loaded products and presents Retry through the Load more control.
- A malformed, unsupported, or incomplete session value is removed and the view starts from its default first page.
- If session replay fails partway through, successfully loaded pages remain visible. Scroll restoration is skipped when the rendered content cannot reach the stored position.
- A `422 Invalid cursor` received during normal traversal invalidates that infinite query and restarts at its first page, while avoiding an automatic retry loop.
- Load more is disabled while `isFetchingNextPage` is true.

## Testing Strategy

### Backend

- Cursor codec round-trips every supported value type.
- Malformed Base64URL, invalid JSON, unsupported versions, invalid fields, and mismatched query hashes return validation errors.
- Ascending and descending keyset predicates traverse products with duplicate sort values without duplicates or omissions.
- A cursor remains usable after its source product is deleted.
- Search, sale, category, brand, price, stock, featured, and access filters produce the same effective product set as offset pagination.
- The endpoint returns `limit` items at most, computes `hasNextPage`, emits `nextCursor`, and terminates with a null cursor.
- Existing `GET /products` pagination contract and tests continue to pass unchanged.

### Frontend

- `useInfiniteProducts` sends no cursor for page one and sends `nextCursor` for later pages.
- Search, Sale, and New Products append chunks and disable Load more while fetching.
- Filter, sort, search term, and chunk-size changes reset the feed rather than mixing pages.
- Valid session state replays exactly the stored number of pages and restores scroll after rendering.
- Invalid or outdated session state is removed safely.
- A failed next-page request preserves existing products and can be retried.
- Strict Mode does not duplicate restoration requests.

## Rollout and Compatibility

The cursor endpoint is additive. Existing page-based consumers require no migration. The three feed views can be migrated independently behind the new shared hook, but the feature is complete only when all three use cursor pagination and session restoration.

No database schema migration or new third-party dependency is required. Cursor encoding, hashing, and validation use existing runtime and validation capabilities.

## Acceptance Criteria

- Search, Sale, and New Products request only the next chunk when Load more is selected.
- Their filters, sorting, loaded chunk count, and scroll position survive F5 in the same tab.
- Closing the tab removes that restoration state.
- Equal sort values do not cause duplicate or missing products across feed pages.
- Invalid cursors fail predictably without exposing internal errors.
- Category, Brand, Admin, and all other `GET /products` pagination consumers behave exactly as before.
