import * as fs from 'fs';
import * as path from 'path';
// core
import { RequestMethod, ValidationPipe } from '@nestjs/common';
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
    await app.listen(port);

    console.log(`Server ${appCfg.name} running on http://localhost:${port}`);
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
