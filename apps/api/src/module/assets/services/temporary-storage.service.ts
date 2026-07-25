import { Inject, Injectable } from '@nestjs/common';
import type { IStorageService } from './storage.interface';

@Injectable()
export class TemporaryStorageService {
  constructor(
    @Inject('IStorageService')
    private readonly storage: IStorageService,
  ) {}

  async save(
    buffer: Buffer,
    folder: string,
    filename: string,
    mimetype = 'application/octet-stream',
  ): Promise<string> {
    const result = await this.storage.save(
      {
        buffer,
        size: buffer.length,
        mimetype,
      },
      folder,
      filename,
      'TEMP',
    );

    return result.path;
  }

  async read(relativePath: string): Promise<Buffer> {
    const stream = await this.storage.getStream(relativePath);
    const chunks: Buffer[] = [];

    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
  }

  delete(relativePath: string): Promise<void> {
    return this.storage.delete(relativePath);
  }
}
