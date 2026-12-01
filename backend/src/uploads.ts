import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { send_json } from './http_utils.js';
import { uploads_dir } from './paths.js';

type ImageKind = { extension: 'png' | 'jpg' | 'webp'; mime: string };

const mime_by_extension: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

const file_name_pattern = /^[a-f0-9-]{36}\.(png|jpg|webp)$/;

export function detect_image(buffer: Buffer): ImageKind | null {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { extension: 'png', mime: mime_by_extension.png! };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', mime: mime_by_extension.jpg! };
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { extension: 'webp', mime: mime_by_extension.webp! };
  }
  return null;
}

export async function save_upload(buffer: Buffer, extension: string): Promise<string> {
  await mkdir(uploads_dir, { recursive: true });
  const name = `${randomUUID()}.${extension}`;
  await writeFile(path.join(uploads_dir, name), buffer, { flag: 'wx' });
  return `/uploads/${name}`;
}

export async function delete_upload(url: string): Promise<void> {
  if (!url.startsWith('/uploads/')) return;
  const name = url.slice('/uploads/'.length);
  if (!file_name_pattern.test(name)) return;
  await rm(path.join(uploads_dir, name), { force: true });
}

export async function serve_upload(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<void> {
  const name = pathname.slice('/uploads/'.length);
  if (!file_name_pattern.test(name)) {
    send_json(res, 404, { error: 'not found' });
    return;
  }
  const target = path.join(uploads_dir, name);
  let size: number;
  try {
    const info = await stat(target);
    if (!info.isFile()) throw new Error('not a file');
    size = info.size;
  } catch {
    send_json(res, 404, { error: 'not found' });
    return;
  }
  res.writeHead(200, {
    'Content-Type': mime_by_extension[path.extname(name).slice(1)] ?? 'application/octet-stream',
    'Content-Length': size,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Security-Policy': "default-src 'none'",
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(target).pipe(res);
}
