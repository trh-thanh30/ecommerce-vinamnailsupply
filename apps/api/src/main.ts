import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import 'reflect-metadata';

// Load environment variables and log which file was used
const envFile = `.env.${process.env.NODE_ENV || 'development'}`;
const possiblePaths = [
  path.join(process.cwd(), '..', '..', envFile), // Local dev (apps/api)
  path.join(process.cwd(), envFile), // Monorepo root (Docker)
];

let loadedEnvPath = '(none found)';
for (const envPath of possiblePaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    loadedEnvPath = envPath;
    break;
  }
}

console.log(`📋 [ENV] Loaded environment from: ${loadedEnvPath}`);

// core
import { Logger, RequestMethod, ValidationPipe } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
// app
import { AppModule } from 'app/app.module';
import { appConfig } from 'app/config';
// common
import { AllExceptionsFilter } from 'common/filters/all-exceptions.filter';
import { HttpLogInterceptor } from 'common/interceptors/http-logger.interceptor';
import { ResponseInterceptor } from 'common/interceptors/response.interceptor';
// external
import cookieParser from 'cookie-parser';

// bootstrap the application
async function bootstrap() {
  // Ensure logs directory exists
  const logDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }

  try {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, {
      bufferLogs: true,
      rawBody: true,
    });

    // Get app config
    const appCfg = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

    // Set cookie parser
    app.use(cookieParser());

    // Set global prefix for the api
    app.setGlobalPrefix('api/v1', {
      exclude: [
        { path: 'health', method: RequestMethod.ALL },
        { path: 'health/*path', method: RequestMethod.ALL },
      ],
    });

    const logger = new Logger('Bootstrap');

    // Enable CORS
    const rawOrigins =
      process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()) || [];
    const origins = new Set<string>();

    rawOrigins.forEach((o) => {
      const clean = o.replace(/\/$/, '');
      if (clean) {
        origins.add(clean);
        origins.add(`${clean}/`); // Support both just in case
      }
    });

    const finalOrigins = Array.from(origins);
    if (finalOrigins.length === 0) {
      logger.warn(
        'CORS_ORIGINS not set, defaulting to empty array (request will fail if credentials used)',
      );
    }

    app.enableCors({
      origin: (origin, callback) => {
        // If no origin (like mobile apps or curl), allow it
        if (!origin) {
          return callback(null, true);
        }

        const isAllowed = finalOrigins.some(
          (o) => o === origin || o === `${origin}/`,
        );

        if (isAllowed) {
          callback(null, true);
        } else {
          logger.error(`CORS blocked for origin: ${origin}`);
          callback(new Error('Not allowed by CORS'), false);
        }
      },
      credentials: true,
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
      allowedHeaders: '*', // Allow all headers for maximum compatibility in prod
    });

    // Apply global pipes, interceptors, and filters
    app.useGlobalInterceptors(app.get(HttpLogInterceptor));

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );

    app.useGlobalInterceptors(app.get(ResponseInterceptor));

    app.useGlobalFilters(app.get(AllExceptionsFilter));

    // Start the application
    const port = appCfg.port;
    await app.listen(port, '0.0.0.0');

    const e = process.env;
    console.log(
      `\n🚀 Server [${e.APP_NAME || 'API'}] running on http://0.0.0.0:${port}`,
    );
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📋 ENV          : ${e.NODE_ENV || 'development'}`);
    console.log(
      `🗄️  Database     : ${e.DB_HOST || 'localhost'}:${e.DB_PORT || '5432'}/${e.DB_NAME || '-'}`,
    );
    console.log(
      `⚡ Redis         : ${e.REDIS_HOST || 'localhost'}:${e.REDIS_PORT || '6379'}`,
    );
    console.log(
      `🔐 JWT Access   : expires in ${e.JWT_ACCESS_EXPIRES_IN || '-'}`,
    );
    console.log(
      `📧 SMTP         : ${e.SMTP_HOST || '-'}:${e.SMTP_PORT || '-'}`,
    );
    console.log(`🌐 CORS         : ${e.CORS_ORIGINS || '*'}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    return app;
  } catch (error) {
    console.error('Failed to start application', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
}

bootstrap().catch((err) => {
  console.error('Failed to start application:', err);
  process.exit(1);
});
