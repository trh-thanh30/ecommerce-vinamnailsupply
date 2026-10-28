# Source organization standard

This convention applies to the API, storefront, admin application, workers, and
shared packages.

## Role folders

Source files are grouped by their role. Role folders covered by this standard
always use plural names:

| Role                               | Folder          | File examples                        |
| ---------------------------------- | --------------- | ------------------------------------ |
| HTTP handlers                      | `controllers/`  | `settings.controller.ts`             |
| Domain/application logic           | `services/`     | `storefront-cache.service.ts`        |
| Persistence adapters               | `repositories/` | `product.repository.ts`              |
| Application operations             | `use-cases/`    | `create-product.use-case.ts`         |
| Shared types                       | `types/`        | `invoice.types.ts`                   |
| Pure utilities                     | `utils/`        | `storefront-setting.utils.ts`        |
| Small reusable helpers             | `helpers/`      | `hbs.helper.ts`                      |
| Constants and static configuration | `constants/`    | `storefront-setting.constants.ts`    |
| Automated tests                    | `tests/`        | `storefront-setting.service.spec.ts` |

When a directory contains two or more files with the same role, create the
matching plural folder and move all files of that role into it. Do not mix some
services at the module root and others under `services/`.

Files with a unique role may remain at the module root until a second file of the
same role is introduced. Module declarations, barrel exports, and process entry
points remain at the root because they describe the module itself.

## Tests

Every `*.spec.ts`, `*.test.ts`, `*.test.tsx`, `*.spec.mjs`, and `*.test.mjs` file
must live in the nearest `tests/` directory. This applies even when a test targets
a single utility, DTO, repository, or use case.

```text
module/settings/
├── controllers/
├── services/
├── constants/
├── utils/
├── dto/
├── tests/
└── settings.module.ts
```

Tests import the production module through its normal interface. Moving a test
must not cause production code to expose new internals solely for testing.

## Adding files

Before creating a file:

1. Identify its role.
2. Check whether the module already has a plural folder for that role.
3. If adding the second file of a role, create the plural folder and move the
   existing file at the same time.
4. Add tests under `tests/`, never beside the implementation.
5. Update every import and path-based structural test.
6. Run the affected build, typecheck, lint, and tests.

Generated code, Prisma migrations, framework route files, static assets, and
third-party dependencies are exempt from role-folder grouping. Established
framework directories such as `dto/` may retain the framework's conventional
name. Their framework or tool-specific layout takes precedence.
