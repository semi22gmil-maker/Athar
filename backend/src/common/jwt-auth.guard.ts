import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { verify } from "jsonwebtoken";
import type { AuthenticatedRequest } from "./auth.types";

interface JwtPayload {
  sub: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";
    if (!token) throw new UnauthorizedException("يرجى تسجيل الدخول");

    let payload: JwtPayload;
    try {
      payload = verify(token, this.secret()) as JwtPayload;
    } catch {
      throw new UnauthorizedException("انتهت صلاحية الجلسة أو أن الرمز غير صالح");
    }
    if (!payload.sub) throw new UnauthorizedException("الرمز غير صالح");

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, fullName: true, isActive: true, isArchived: true },
    });
    if (!user || !user.isActive || user.isArchived) {
      throw new UnauthorizedException("الحساب غير نشط أو مؤرشف");
    }
    request.user = { id: user.id, role: user.role, fullName: user.fullName };
    return true;
  }

  private secret() {
    const secret = process.env.JWT_SECRET ?? process.env.SESSION_SECRET;
    if (!secret || secret.length < 24) {
      throw new UnauthorizedException("إعداد سر الجلسة غير صالح");
    }
    return secret;
  }
}
