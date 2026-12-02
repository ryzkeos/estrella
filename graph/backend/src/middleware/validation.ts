import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import type { ApiError } from '../types/index.js';

function handleZodError(error: ZodError): Record<string, string> {
  const details: Record<string, string> = {};
  const issues = (error as any).issues || (error as any).errors || [];
  issues.forEach((e: any) => {
    const path = e.path?.join('.') || 'unknown';
    details[path] = e.message;
  });
  return details;
}

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = handleZodError(error);
        const apiError: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details,
        };
        return res.status(400).json(apiError);
      }
      next(error);
    }
  };
}

function setRequestQuery(req: Request, value: unknown): void {
  Object.defineProperty(req, 'query', {
    value,
    writable: true,
    configurable: true,
    enumerable: true,
  });
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      setRequestQuery(req, schema.parse(req.query));
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = handleZodError(error);
        const apiError: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid query parameters',
          details,
        };
        return res.status(400).json(apiError);
      }
      next(error);
    }
  };
}

export function validateParams(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.params = schema.parse(req.params) as any;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = handleZodError(error);
        const apiError: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid route parameters',
          details,
        };
        return res.status(400).json(apiError);
      }
      next(error);
    }
  };
}