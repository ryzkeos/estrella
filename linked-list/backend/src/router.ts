import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError, type Body } from './http_utils.js';
import type { PublicUser } from './types.js';

export interface Context {
  req: IncomingMessage;
  res: ServerResponse;
  params: Record<string, string>;
  body: Body;
  user: PublicUser | null;
}

export type Handler = (ctx: Context) => Promise<void>;

export type Access = 'public' | 'user' | 'admin';

interface RouteOptions {
  access?: Access;
  body?: boolean;
}

export interface Route {
  method: string;
  regex: RegExp;
  keys: string[];
  handler: Handler;
  access: Access;
  has_body: boolean;
}

const read_methods = new Set(['GET', 'HEAD']);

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
      access: options.access ?? (read_methods.has(method) ? 'user' : 'admin'),
      has_body: options.body ?? (method === 'POST' || method === 'PUT' || method === 'PATCH'),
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
