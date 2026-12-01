import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { send_json } from './http_utils.js';
import { frontend_dist } from './paths.js';

const mime_types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const content_security_policy =
  "default-src 'self'; img-src 'self' https: http: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";

async function is_file(target: string): Promise<boolean> {
  try {
    return (await stat(target)).isFile();
  } catch {
    return false;
  }
}

export async function serve_static(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<void> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    send_json(res, 400, { error: 'invalid url' });
    return;
  }

  let target = path.resolve(frontend_dist, `.${decoded}`);
  if (target !== frontend_dist && !target.startsWith(frontend_dist + path.sep)) {
    send_json(res, 403, { error: 'forbidden' });
    return;
  }

  if (!(await is_file(target))) {
    if (path.extname(decoded)) {
      send_json(res, 404, { error: 'not found' });
      return;
    }
    target = path.join(frontend_dist, 'index.html');
    if (!(await is_file(target))) {
      send_json(res, 404, { error: 'frontend is not built' });
      return;
    }
  }

  const extension = path.extname(target).toLowerCase();
  const is_html = extension === '.html';
  res.writeHead(200, {
    'Content-Type': mime_types[extension] ?? 'application/octet-stream',
    'Cache-Control': is_html ? 'no-cache' : 'public, max-age=31536000, immutable',
    'Content-Security-Policy': content_security_policy,
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(target).pipe(res);
}
