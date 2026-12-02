import type { NextFunction, Request, Response } from "express";
import { ApplicationError } from "../errors/application_error";
import type { UserRole } from "../../shared/constants/user_roles";

export function require_role(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApplicationError(403, "forbidden", "Your Role Cannot Do This Action");
    }
    next();
  };
}
