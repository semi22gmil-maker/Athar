import type { Request } from "express";
import type { Role } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  role: Role;
  fullName: string;
}

export type AuthenticatedRequest = Request & { user: AuthenticatedUser };
