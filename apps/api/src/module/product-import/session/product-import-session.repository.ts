import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { TemporaryStorageService } from 'app/module/assets/services/temporary-storage.service';
import { randomUUID } from 'node:crypto';
import { ProductImportSession } from '../types/product-import.types';
import {
  toProductImportSession,
  toProductImportSessionPersistence,
} from './product-import-session.persistence';

type ProductImportSessionProgressUpdate = Pick<
  ProductImportSession,
  'progress' | 'status'
> & {
  error?: ProductImportSession['error'];
};

@Injectable()
export class ProductImportSessionRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly temporaryStorage: TemporaryStorageService,
  ) {}

  createSessionId() {
    return `import_${randomUUID()}`;
  }

  async saveRawFile(sessionId: string, fileName: string, buffer: Buffer) {
    const storedFileName = `raw-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    return this.temporaryStorage.save(
      buffer,
      `imports/${sessionId}`,
      storedFileName,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }

  async readRawFile(sessionId: string, rawFileName: string) {
    return this.temporaryStorage.read(
      this.resolveRawFilePath(sessionId, rawFileName),
    );
  }

  async saveSession(session: ProductImportSession) {
    const data = toProductImportSessionPersistence(session);

    await this.prisma.importSession.upsert({
      where: { id: session.id },
      create: data,
      update: {
        ...data,
        updated_at: new Date(),
      },
    });
  }

  async updateSessionProgress(
    sessionId: string,
    update: ProductImportSessionProgressUpdate,
  ) {
    await this.prisma.importSession.update({
      where: { id: sessionId },
      data: {
        status: update.status,
        progress: update.progress,
        error: update.error ?? null,
        updated_at: new Date(),
      },
    });
  }

  async getSession(sessionId: string): Promise<ProductImportSession> {
    const record = await this.prisma.importSession.findFirst({
      where: { id: sessionId, type: 'product' },
    });
    if (!record) {
      throw new NotFoundException('Product import session not found');
    }

    return toProductImportSession(record);
  }

  async deleteSession(sessionId: string) {
    const session = await this.prisma.importSession.findFirst({
      where: { id: sessionId, type: 'product' },
      select: { raw_file_name: true },
    });

    if (session?.raw_file_name) {
      await this.temporaryStorage.delete(
        this.resolveRawFilePath(sessionId, session.raw_file_name),
      );
    }

    await this.prisma.importSession.deleteMany({
      where: { id: sessionId, type: 'product' },
    });
  }

  private resolveRawFilePath(sessionId: string, rawFileName: string) {
    return rawFileName.includes('/')
      ? rawFileName
      : `temp/imports/${sessionId}/${rawFileName}`;
  }
}
