import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import { PDFDocument } from 'pdf-lib';
import { ResourceFile } from './entities/resource.entity';
@Injectable()
export class ResourceStorageService {
  private readonly root: string;
  private readonly publicRoot: string;
  constructor(config: ConfigService) {
    this.root = path.resolve(
      config.get<string>('resources.privateRoot', './private/resources'),
    );
    this.publicRoot = path.resolve(
      config.get<string>('upload.root', './public/uploads'),
    );
  }
  private async safeRoot(): Promise<string> {
    await fs.mkdir(this.root, { recursive: true });
    await fs.mkdir(this.publicRoot, { recursive: true });
    const [privateRoot, publicRoot] = await Promise.all([
      fs.realpath(this.root),
      fs.realpath(this.publicRoot),
    ]);
    const relative = path.relative(publicRoot, privateRoot);
    if (
      !relative ||
      (!relative.startsWith('..' + path.sep) &&
        relative !== '..' &&
        !path.isAbsolute(relative))
    )
      throw new ServiceUnavailableException(
        'Resources storage must be outside public uploads',
      );
    return privateRoot;
  }
  async prepare(
    file: Express.Multer.File,
  ): Promise<{ data: Buffer; name: string; size: number }> {
    const data = file.buffer;
    if (
      !data?.length ||
      file.mimetype !== 'application/pdf' ||
      !file.originalname.toLowerCase().endsWith('.pdf') ||
      data.subarray(0, 5).toString('ascii') !== '%PDF-' ||
      !data
        .subarray(Math.max(0, data.length - 1024))
        .includes(Buffer.from('%%EOF'))
    )
      throw new BadRequestException('Please choose a PDF file.');
    if (data.length > 20 * 1024 * 1024)
      throw new BadRequestException('File is larger than 20 MB.');
    try {
      await PDFDocument.load(data, { throwOnInvalidObject: true });
    } catch {
      throw new BadRequestException('Please choose a PDF file.');
    }
    const name =
      Array.from(file.originalname.replace(/.*[\\/]/, ''))
        .filter((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127)
        .slice(0, 255)
        .join('') || 'resource.pdf';
    return { data, name, size: data.length };
  }
  async write(data: Buffer, name: string, size: number): Promise<ResourceFile> {
    const root = await this.safeRoot();
    const key = randomUUID() + '.pdf';
    const filename = path.join(root, key);
    const handle = await fs.open(filename, 'wx');
    try {
      await handle.writeFile(data);
      await handle.close();
    } catch (error) {
      await handle.close().catch(() => undefined);
      await fs.unlink(filename).catch(() => undefined);
      throw error;
    }
    return { key, name, size };
  }
  async remove(file: ResourceFile | null | undefined): Promise<void> {
    if (!file || !/^[0-9a-f-]{36}\.pdf$/.test(file.key)) return;
    const root = await this.safeRoot();
    await fs
      .unlink(path.join(root, file.key))
      .catch((e: NodeJS.ErrnoException) => {
        if (e.code !== 'ENOENT') throw e;
      });
  }
  async open(file: ResourceFile) {
    if (!/^[0-9a-f-]{36}\.pdf$/.test(file.key))
      throw new ServiceUnavailableException('File unavailable');
    const root = await this.safeRoot();
    const handle = await fs.open(path.join(root, file.key), 'r');
    return handle.createReadStream();
  }
}
