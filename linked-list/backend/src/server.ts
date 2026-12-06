import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { cookie_name, verify_token } from './auth.js';
import { config } from './config.js';
import { apply_cors, is_trusted_origin } from './cors.js';
import { HttpError, parse_cookies, read_json_body, send_json, set_security_headers } from './http_utils.js';
import { find_user_by_id } from './queries.js';
import { register_auth_routes } from './routes/auth_routes.js';
import { register_deck_routes } from './routes/deck_routes.js';
import { Router } from './router.js';
import { serve_static } from './static_files.js';
import { to_public_user } from './users.js';

const router = new Router();
register_auth_routes(router);
register_deck_routes(router);

async function handle_api(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<void> {
  const match = router.find(req.method ?? 'GET', pathname);
  if (!match) throw new HttpError(404, 'not found');
  const user_id = verify_token(parse_cookies(req.headers.cookie)[cookie_name]);
  const found = user_id === null ? undefined : find_user_by_id(user_id);
  const user = found ? to_public_user(found) : null;
  const { access } = match.route;
  if (access !== 'public' && !user) throw new HttpError(401, 'log in first');
  if (access === 'admin') {
    if (!is_trusted_origin(req)) throw new HttpError(403, 'request origin is not allowed');
    if (user?.role !== 'admin') throw new HttpError(403, 'admin access required');
  }
  const body = match.route.has_body ? await read_json_body(req, config.max_body_bytes) : {};
  await match.route.handler({ req, res, params: match.params, body, user });
}

export function create_server(): Server {
  return createServer(async (req, res) => {
    set_security_headers(res);
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      if (pathname.startsWith('/api/')) {
        if (apply_cors(req, res)) return;
        await handle_api(req, res, pathname);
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
}
