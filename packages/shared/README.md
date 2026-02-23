# @repo/shared

Common types, constants, and utilities shared between the Frontend (Web) and Backend (API).

## Package Structure

The package is organized into several modules for better maintainability:

- `src/constants/`: Shared enums and constant values (e.g., User Roles, Statuses).
- `src/types/`: TypeScript interfaces and types, organized by domain.
- `src/utils/`: Shared helper functions and validation logic.
- `src/index.ts`: The main entry point that exports everything for easy consumption.

## Usage

### Importing Types & Constants

```typescript
import { UserDTO, UserRole, ApiResponse } from '@repo/shared';

// Use enums for type safety
const newUserRole = UserRole.ADMIN;

// Categorize your data with shared interfaces
const response: ApiResponse<UserDTO> = {
  success: true,
  data: {
    id: '...',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
    // ...
  },
};
```

### Using Utilities

```typescript
import { formatDate, isValidEmail } from '@repo/shared';

const displayDate = formatDate(new Date());
const isGoodEmail = isValidEmail('test@example.com');
```

## Adding New Content

### 1. New Constant

Add a new file in `src/constants/` (e.g., `product.ts`) and export it from `src/constants/index.ts`.

```typescript
// src/constants/product.ts
export enum ProductStatus {
  IN_STOCK = 'IN_STOCK',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
}
```

### 2. New Type

Add a new file in `src/types/` (e.g., `product.ts`) and export it from `src/types/index.ts`.

```typescript
// src/types/product.ts
import { ProductStatus } from '../constants/product';

export interface ProductDTO {
  id: string;
  name: string;
  price: number;
  status: ProductStatus;
}
```

### 3. Build & Verify

After making changes, you should run the type check to ensure everything is valid:

```bash
# From the root of the monorepo
pnpm build
# Or specifically for the shared package
cd packages/shared
pnpm run check-types
```

## Guidelines

- **Keep it Pure**: Shared code should not have dependencies on Node.js-specific or Browser-specific APIs unless absolutely necessary.
- **Prefer Enums for Statuses**: Use `enum` for statuses and roles to ensure consistency across the stack.
- **Document with TSDoc**: Use comments to explain complex types or utilities.
