import { NestFactory } from '@nestjs/core';
import { ProductImportWorkerModule } from './worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(
    ProductImportWorkerModule,
  );

  app.enableShutdownHooks();
}

bootstrap();
