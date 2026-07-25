import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { TemporaryStorageService } from 'app/module/assets/services/temporary-storage.service';
import { randomUUID } from 'node:crypto';
import { CategoryImportSession } from '../types';
import {
  toCategoryImportSession,
  toCategoryImportSessionPersistence,
} from './category-import-session.persistence';

@Injectable()
export class CategoryImportSessionRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly temporaryStorage: TemporaryStorageService,
  ) {}

  createSessionId() {
    return `category_import_${randomUUID()}`;
  }

  async saveRawFile(sessionId: string, fileName: string, buffer: Buffer) {
    const storedFileName = `raw-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    return this.temporaryStorage.save(
      buffer,
      `category-imports/${sessionId}`,
      storedFileName,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }

  async readRawFile(sessionId: string, rawFileName: string) {
    return this.temporaryStorage.read(
      this.resolveRawFilePath(sessionId, rawFileName),
    );
  }

  async saveSession(session: CategoryImportSession) {
    const data = toCategoryImportSessionPersistence(session);
    await this.prisma.importSession.upsert({
      where: { id: session.id },
      create: data,
      update: { ...data, updated_at: new Date() },
    });
  }

  async getSession(sessionId: string): Promise<CategoryImportSession> {
    const record = await this.prisma.importSession.findFirst({
      where: { id: sessionId, type: 'category' },
    });
    if (!record) {
      throw new NotFoundException('Category import session not found');
    }
    return toCategoryImportSession(record);
  }

  async deleteSession(sessionId: string) {
    const session = await this.prisma.importSession.findFirst({
      where: { id: sessionId, type: 'category' },
      select: { raw_file_name: true },
    });

    if (session?.raw_file_name) {
      await this.temporaryStorage.delete(
        this.resolveRawFilePath(sessionId, session.raw_file_name),
      );
    }

    await this.prisma.importSession.deleteMany({
      where: { id: sessionId, type: 'category' },
    });
  }

  private resolveRawFilePath(sessionId: string, rawFileName: string) {
    return rawFileName.includes('/')
      ? rawFileName
      : `temp/category-imports/${sessionId}/${rawFileName}`;
  }
}
