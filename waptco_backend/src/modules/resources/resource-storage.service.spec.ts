jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { ConfigService } from '@nestjs/config';
import { PDFDocument } from 'pdf-lib';
import { ResourceStorageService } from './resource-storage.service';
function file(
  buffer: Buffer,
  name = 'test.pdf',
  mimetype = 'application/pdf',
): Express.Multer.File {
  return {
    buffer,
    originalname: name,
    mimetype,
    size: buffer.length,
  } as Express.Multer.File;
}
describe('private resource PDFs', () => {
  const storage = new ResourceStorageService({
    get: (_: string, fallback: string) => fallback,
  } as unknown as ConfigService);
  it('accepts a real PDF and rejects invalid or oversized content', async () => {
    const pdf = await PDFDocument.create();
    pdf.addPage();
    const bytes = Buffer.from(await pdf.save());
    expect((await storage.prepare(file(bytes))).size).toBe(bytes.length);
    await expect(
      storage.prepare(file(Buffer.from('%PDF- fake %%EOF'))),
    ).rejects.toThrow('Please choose a PDF file.');
    await expect(
      storage.prepare(file(bytes, 'x.png', 'image/png')),
    ).rejects.toThrow('Please choose a PDF file.');
    const oversized = Buffer.concat([
      bytes,
      Buffer.alloc(20 * 1024 * 1024),
      Buffer.from('%%EOF'),
    ]);
    await expect(storage.prepare(file(oversized))).rejects.toThrow(
      'File is larger than 20 MB.',
    );
  });
  it('refuses storage under public uploads', async () => {
    const unsafe = new ResourceStorageService({
      get: () => './public/uploads',
    } as unknown as ConfigService);
    await expect(unsafe.write(Buffer.from('pdf'), 'x.pdf', 3)).rejects.toThrow(
      'outside public uploads',
    );
  });
});
