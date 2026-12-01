import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { apply_cors } from './cors.js';
import { cookie_name, verify_token } from './auth.js';
import { config } from './config.js';
import {
  HttpError,
  parse_cookies,
  read_json_body,
  read_raw_body,
  send_json,
  set_security_headers,
} from './http_utils.js';
import { register_admin_routes } from './routes/admin_routes.js';
import { register_auth_routes } from './routes/auth_routes.js';
import { register_public_routes } from './routes/public_routes.js';
import { register_search_routes } from './routes/search_routes.js';
import { register_user_routes } from './routes/user_routes.js';
import { Router } from './router.js';
import { serve_static } from './static_files.js';
import { close_database } from './database.js';
import { find_user_by_id } from './queries.js';
import { serve_upload } from './uploads.js';
import { to_public_user } from './users.js';
import { register_upload_routes } from './routes/upload_routes.js';

const router = new Router();
register_auth_routes(router);
register_public_routes(router);
register_search_routes(router);
register_admin_routes(router);
register_upload_routes(router);
register_user_routes(router);

async function handle_api(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<void> {
  const match = router.find(req.method ?? 'GET', pathname);
  if (!match) throw new HttpError(404, 'not found');
  const user_id = verify_token(parse_cookies(req.headers.cookie)[cookie_name]);
  const found = user_id ? find_user_by_id(user_id) : undefined;
  const user = found ? to_public_user(found) : null;
  const is_admin = user?.role === 'admin';
  if (match.route.admin && !is_admin) {
    throw user ? new HttpError(403, 'admin access required') : new HttpError(401, 'log in as an admin first');
  }
  const body = match.route.has_body ? await read_json_body(req, config.max_body_bytes) : {};
  const raw = match.route.raw ? await read_raw_body(req, config.max_upload_bytes) : Buffer.alloc(0);
  await match.route.handler({ req, res, params: match.params, body, raw, user, is_admin });
}

const server = createServer(async (req, res) => {
  set_security_headers(res);
  try {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (pathname.startsWith('/api/') || pathname.startsWith('/uploads/')) {
      if (apply_cors(req, res)) return;
    }
    if (pathname.startsWith('/api/')) {
      await handle_api(req, res, pathname);
    } else if ((req.method === 'GET' || req.method === 'HEAD') && pathname.startsWith('/uploads/')) {
      await serve_upload(req, res, pathname);
    } else if (req.method === 'GET' || req.method === 'HEAD') {
      await serve_static(req, res, pathname);
    } else {
      throw new HttpError(405, 'method not allowed');
    }
  } catch (error) {
    if (res.headersSent) {
      res.end();
      return;
    }
    if (error instanceof HttpError) {
      send_json(res, error.status, { error: error.message });
      return;
    }
    console.error('unhandled error', error);
    send_json(res, 500, { error: 'something went wrong. please try again.' });
  }
});

server.listen(config.port, config.host, () => {
  console.log(`frost aisle api listening on ${config.host}:${config.port}`);
});

function shutdown(): void {
  server.close(() => {
    close_database();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
