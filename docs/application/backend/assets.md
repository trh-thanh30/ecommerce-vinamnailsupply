# Asset Management Service - Usage Guide

This guide explains how to use the `AssetsModule` within other modules of the `ecommerce-base` API.

## 1. Import AssetsModule

To use the `AssetsService`, you first need to import the `AssetsModule` into your feature module.

```typescript
// src/module/product/product.module.ts
import { Module } from '@nestjs/common';
import { AssetsModule } from 'app/module/assets/assets.module';
import { ProductService } from './product.service';

@Module({
  imports: [AssetsModule], // <-- Import here
  providers: [ProductService],
  exports: [ProductService],
})
export class ProductModule {}
```

## 2. Inject and Use AssetsService

Now you can inject `AssetsService` in your service and use its methods.

### Uploading a file programmatically

```typescript
// src/module/product/product.service.ts
import { Injectable } from '@nestjs/common';
import { AssetsService } from 'app/module/assets/assets.service';
import { User } from '@prisma/client';

@Injectable()
export class ProductService {
  constructor(private readonly assetsService: AssetsService) {}

  async addProductImage(user: User, productId: string, file: Express.Multer.File) {
    // metadata and entity linking
    const asset = await this.assetsService.uploadFile(user, file, {
      folder: 'products',
      entityId: productId,
      entityType: 'product',
      accessType: 'PUBLIC', // Use 'PRIVATE' for sensitive files
    });

    return asset.url; // Resolved CDN URL
  }
}
```

### Retrieving and Enriching Assets

The service provides helper methods to enrich Prisma models with access URLs.

```typescript
async getProduct(id: string) {
  const product = await this.prisma.product.findUnique({
    where: { id },
    include: { images: true } // Assuming relation "images" exists
  });

  // Enrich each asset with the correct URL (CDN or API stream)
  const enrichedImages = product.images.map(img =>
    this.assetsService.enrichAssetUrl(img)
  );

  return { ...product, images: enrichedImages };
}
```

## 3. Storage Configuration

Configuration is managed via environment variables in `.env.development`:

| Variable              | Description                     | Default                     |
| :-------------------- | :------------------------------ | :-------------------------- |
| `STORAGE_DRIVER`      | Storage driver: `local`/`minio` | `local`                     |
| `STORAGE_ROOT_DIR`    | Base directory for file storage | `./storage`                 |
| `ASSET_CDN_URL`       | Root URL for public assets      | `http://localhost:3000/cdn` |
| `ASSET_MAX_FILE_SIZE` | Max file size in bytes          | `10485760` (10MB)           |

When `STORAGE_DRIVER=minio`, configure:

| Variable               | Description                        |
| :--------------------- | :--------------------------------- |
| `MINIO_ENDPOINT`       | MinIO host reachable by the API    |
| `MINIO_PORT`           | MinIO API port                     |
| `MINIO_USE_SSL`        | Use HTTPS for API-to-MinIO traffic |
| `MINIO_ACCESS_KEY`     | MinIO access key                   |
| `MINIO_SECRET_KEY`     | MinIO secret key                   |
| `MINIO_BUCKET_PUBLIC`  | Bucket for public assets           |
| `MINIO_BUCKET_PRIVATE` | Bucket for private assets          |
| `MINIO_BUCKET_TEMP`    | Bucket for temporary assets        |

The database keeps local-compatible paths like `public/2026/06/image.jpg`.
The MinIO driver maps those paths to the configured bucket and stores the
object key without the access prefix, e.g. `2026/06/image.jpg` in
`MINIO_BUCKET_PUBLIC`.

Product and category import workbooks use the same storage abstraction. With
the MinIO driver, they are stored under `imports/` and `category-imports/` in
`MINIO_BUCKET_TEMP`; no shared application filesystem is required.

For public assets served directly from MinIO path-style URLs, set
`ASSET_CDN_URL` to include the public bucket name, for example:

```env
STORAGE_DRIVER=minio
ASSET_CDN_URL=https://assets.example.com/ecommerce-public
```

For local development, use `MINIO_ENDPOINT=localhost` when running the API
directly with `pnpm dev:api`. Use `MINIO_ENDPOINT=minio` only for services
running inside Docker Compose; `docker-compose.dev.yml` overrides this for the
backend container.

Migration from local storage can be run on the deployment host after MinIO is
healthy:

```bash
ENV_FILE=.env.production ./scripts/migrate-storage-to-minio.sh
```

The migration also mirrors legacy `storage/imports` and
`storage/category-imports` directories into `MINIO_BUCKET_TEMP`.

## 4. Key Methods

- `uploadFile(user, file, dto)`: Standard file upload with validation.
- `getAsset(id)`: Get asset metadata and URL.
- `deleteAsset(id, user)`: Soft delete asset (owner or admin only).
- `getDownloadStream(id, user)`: For downloading `PRIVATE` assets.
- `enrichAssetUrl(asset)`: Resolves the `url` field based on `access_type`.
