# Modules

This directory contains the feature modules of the application. Each module is responsible for a specific domain or functionality.

## Directories

- **[auth](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/auth)**: Handles user authentication, registration, login, and token management (JWT).
- **[email](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/email)**: Manages email sending services and templates.
- **[health](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/health)**: Provides health check endpoints for monitoring the application status.
- **[jobs](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/jobs)**: Implementation of background jobs and workers (e.g., using Bull/Redis).
- **[page](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/page)**: Likely handles static pages or CMS-related functionality.
- **[user](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/user)**: Manages user profiles, roles, and administrative user operations.
- **[verification](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/module/verification)**: Handles verification processes, such as email verification and password reset codes.

## Module Structure

Most modules follow a standard NestJS structure:

- `dto/`: Data Transfer Objects for input validation.
- `guards/`: Request guards (e.g., AuthGuard).
- `controller.ts`: API endpoints.
- `service.ts`: Business logic.
- `module.ts`: NestJS module definition.
