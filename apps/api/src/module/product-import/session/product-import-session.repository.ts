import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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
  private readonly importsRoot: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const storageRoot =
      this.config.get<string>('storage.rootDir') ?? '/app/storage';
    this.importsRoot = join(storageRoot, 'imports');
  }

  createSessionId() {
    return `import_${randomUUID()}`;
  }

  async saveRawFile(sessionId: string, fileName: string, buffer: Buffer) {
    const dir = this.sessionDir(sessionId);
    await mkdir(dir, { recursive: true });
    const storedFileName = `raw-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await writeFile(join(dir, storedFileName), buffer);
    return storedFileName;
  }

  async readRawFile(sessionId: string, rawFileName: string) {
    return readFile(join(this.sessionDir(sessionId), rawFileName));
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
    await this.prisma.importSession
      .deleteMany({
        where: { id: sessionId, type: 'product' },
      })
      .catch(() => {});
    await rm(this.sessionDir(sessionId), {
      recursive: true,
      force: true,
    }).catch(() => {});
  }

  private sessionDir(sessionId: string) {
    return join(this.importsRoot, sessionId);
  }
}
