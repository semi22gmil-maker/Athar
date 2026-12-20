import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import { createHmac } from "node:crypto";
import { sign } from "jsonwebtoken";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import type {
  ChangePasswordDto,
  LoginDto,
  ProfileUpdateDto,
  RegisterDto,
} from "./auth.dto";

const safeUserSelect = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  role: true,
  isActive: true,
  isArchived: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterDto) {
    this.assertPassword(input.password);
    const passwordHash = await hash(input.password, 12);
    try {
      const user = await this.prisma.user.create({
        data: {
          fullName: input.fullName.trim(),
          phone: input.phone,
          email: input.email?.trim().toLowerCase() || null,
          passwordHash,
          role: Role.REPORTER,
        },
        select: safeUserSelect,
      });
      return this.authResponse(user);
    } catch (error) {
      if (this.isUniqueConflict(error)) {
        throw new ConflictException("رقم الهاتف أو البريد مستخدم بالفعل");
      }
      throw error;
    }
  }

  async login(input: LoginDto, request: Request) {
    const secret = this.secret();
    const ip = this.clientIp(request);
    const ipHash = createHmac("sha256", secret).update(ip).digest("hex");
    const cutoff = new Date(Date.now() - 60_000);
    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT 1 AS locked
        FROM (SELECT pg_advisory_xact_lock(hashtext(${ipHash}))) AS lock
      `;
      const attempts = await transaction.loginAttempt.count({
        where: { ipHash, createdAt: { gte: cutoff } },
      });
      if (attempts >= 10) {
        throw new HttpException(
          "محاولات كثيرة. حاول بعد دقيقة",
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      await transaction.loginAttempt.create({ data: { ipHash } });
      await transaction.loginAttempt.deleteMany({
        where: { createdAt: { lt: new Date(Date.now() - 120_000) } },
      });
    });

    const identifier = input.identifier.trim();
    const normalized = identifier.toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ phone: identifier }, { email: normalized }],
      },
    });
    const matches = user ? await compare(input.password, user.passwordHash) : false;
    if (!user || !matches || !user.isActive || user.isArchived) {
      throw new UnauthorizedException("بيانات تسجيل الدخول غير صحيحة أو الحساب غير نشط");
    }
    return this.authResponse({
      id: user.id,
      fullName: user.fullName,
      phone: user.phone,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isArchived: user.isArchived,
      createdAt: user.createdAt,
    });
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: safeUserSelect,
    });
    if (!user) throw new UnauthorizedException("الحساب غير موجود");
    return user;
  }

  async updateProfile(userId: string, input: ProfileUpdateDto) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(input.fullName !== undefined && { fullName: input.fullName.trim() }),
          ...(input.email !== undefined && {
            email: input.email?.trim().toLowerCase() || null,
          }),
        },
        select: safeUserSelect,
      });
    } catch (error) {
      if (this.isUniqueConflict(error)) {
        throw new ConflictException("البريد مستخدم بالفعل");
      }
      throw error;
    }
  }

  async changePassword(userId: string, input: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await compare(input.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException("كلمة المرور الحالية غير صحيحة");
    }
    this.assertPassword(input.newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hash(input.newPassword, 12) },
    });
    return { ok: true };
  }

  private authResponse(user: {
    id: string;
    fullName: string;
    phone: string;
    email: string | null;
    role: Role;
    isActive: boolean;
    isArchived: boolean;
    createdAt: Date;
  }) {
    return {
      token: sign(
        { sub: user.id, role: user.role },
        this.secret(),
        { expiresIn: "8h" },
      ),
      user,
    };
  }

  private secret() {
    const secret = process.env.JWT_SECRET ?? process.env.SESSION_SECRET;
    if (!secret || secret.length < 24) {
      throw new Error("JWT_SECRET or a sufficiently long SESSION_SECRET is required");
    }
    return secret;
  }

  private assertPassword(password: string) {
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw new ConflictException("كلمة المرور يجب أن تتكون من 8 أحرف على الأقل وتتضمن حرفاً ورقماً");
    }
  }

  private clientIp(request: Request) {
    const forwarded = request.headers["x-forwarded-for"];
    const firstForwarded = Array.isArray(forwarded)
      ? forwarded[0]
      : forwarded?.split(",")[0];
    return (firstForwarded?.trim() || request.ip || "unknown").slice(0, 128);
  }

  private isUniqueConflict(error: unknown) {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    );
  }
}
