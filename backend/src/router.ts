import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError, type Body } from './http_utils.js';
import type { PublicUser } from './types.js';

export interface Context {
  req: IncomingMessage;
  res: ServerResponse;
  params: Record<string, string>;
  body: Body;
  raw: Buffer;
  user: PublicUser | null;
  is_admin: boolean;
}

export type Handler = (ctx: Context) => Promise<void>;

interface RouteOptions {
  admin?: boolean;
  body?: boolean;
  raw?: boolean;
}

export interface Route {
  method: string;
  regex: RegExp;
  keys: string[];
  handler: Handler;
  admin: boolean;
  has_body: boolean;
  raw: boolean;
}

function escape_regex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class Router {
  private routes: Route[] = [];

  add(method: string, pattern: string, handler: Handler, options: RouteOptions = {}): void {
    const keys: string[] = [];
    const source = pattern
      .split('/')
      .map((segment) => {
        if (segment.startsWith(':')) {
          keys.push(segment.slice(1));
          return '([^/]+)';
        }
        return escape_regex(segment);
      })
      .join('/');
    this.routes.push({
      method,
      regex: new RegExp(`^${source}$`),
      keys,
      handler,
      admin: options.admin ?? false,
      has_body: !options.raw && (options.body ?? (method === 'POST' || method === 'PUT')),
      raw: options.raw ?? false,
    });
  }

  find(method: string, pathname: string): { route: Route; params: Record<string, string> } | null {
    for (const route of this.routes) {
      if (route.method !== method) continue;
      const result = route.regex.exec(pathname);
      if (!result) continue;
      const params: Record<string, string> = {};
      route.keys.forEach((key, index) => {
        try {
          params[key] = decodeURIComponent(result[index + 1] ?? '');
        } catch {
          throw new HttpError(400, 'invalid url');
        }
      });
      return { route, params };
    }
    return null;
  }
}
