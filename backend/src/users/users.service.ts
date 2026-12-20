import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import type {
  CreateUserDto,
  UpdateUserDto,
  UserListQueryDto,
  UserStatusDto,
} from "./users.dto";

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
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: UserListQueryDto, page = 1, pageSize = 20) {
    const search = query.search?.trim();
    const where = {
      ...(query.role && { role: query.role }),
      ...(search && {
        OR: [
          { fullName: { contains: search, mode: "insensitive" as const } },
          { phone: { contains: search } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: safeUserSelect,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async get(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: safeUserSelect,
    });
    if (!user) throw new NotFoundException("المستخدم غير موجود");
    return user;
  }

  async create(actorId: string, input: CreateUserDto) {
    try {
      const user = await this.prisma.user.create({
        data: {
          fullName: input.fullName.trim(),
          phone: input.phone,
          email: input.email?.trim().toLowerCase() || null,
          passwordHash: await hash(input.password, 12),
          role: input.role,
        },
        select: safeUserSelect,
      });
      await this.log(actorId, "USER_CREATED", user.id, `Created ${user.role} account`);
      return user;
    } catch (error) {
      this.throwOnUniqueConflict(error);
      throw error;
    }
  }

  async update(actorId: string, id: string, input: UpdateUserDto) {
    const target = await this.requireUser(id);
    if (input.role && input.role !== target.role) {
      await this.assertCanChangeAdminRole(actorId, target, input.role);
    }
    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: {
          ...(input.fullName !== undefined && { fullName: input.fullName.trim() }),
          ...(input.email !== undefined && {
            email: input.email?.trim().toLowerCase() || null,
          }),
          ...(input.role && { role: input.role }),
        },
        select: safeUserSelect,
      });
      await this.log(actorId, "USER_UPDATED", user.id, `Updated ${user.role} account`);
      return user;
    } catch (error) {
      this.throwOnUniqueConflict(error);
      throw error;
    }
  }

  async setStatus(actorId: string, id: string, input: UserStatusDto) {
    const target = await this.requireUser(id);
    if (id === actorId && !input.isActive) {
      throw new ConflictException("لا يمكن تعطيل حسابك الحالي");
    }
    if (!input.isActive && target.role === Role.ADMIN && target.isActive) {
      await this.assertAnotherActiveAdminExists(id);
    }
    const user = await this.prisma.user.update({
      where: { id },
      data: { isActive: input.isActive },
      select: safeUserSelect,
    });
    await this.log(actorId, input.isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED", id, `${input.isActive ? "Activated" : "Deactivated"} account`);
    return user;
  }

  async archive(actorId: string, id: string) {
    const target = await this.requireUser(id);
    if (id === actorId) throw new ConflictException("لا يمكن أرشفة حسابك الحالي");
    if (target.role === Role.ADMIN && target.isActive && !target.isArchived) {
      await this.assertAnotherActiveAdminExists(id);
    }
    const user = await this.prisma.user.update({
      where: { id },
      data: { isActive: false, isArchived: true },
      select: safeUserSelect,
    });
    await this.log(actorId, "USER_ARCHIVED", id, "Archived account");
    return user;
  }

  private async requireUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("المستخدم غير موجود");
    return user;
  }

  private async assertCanChangeAdminRole(
    actorId: string,
    target: { id: string; role: Role; isActive: boolean; isArchived: boolean },
    nextRole: Role,
  ) {
    if (target.id === actorId && nextRole !== Role.ADMIN) {
      throw new ConflictException("لا يمكن تغيير دور حسابك الحالي");
    }
    if (
      target.role === Role.ADMIN &&
      target.isActive &&
      !target.isArchived &&
      nextRole !== Role.ADMIN
    ) {
      await this.assertAnotherActiveAdminExists(target.id);
    }
  }

  private async assertAnotherActiveAdminExists(excludedId: string) {
    const count = await this.prisma.user.count({
      where: {
        id: { not: excludedId },
        role: Role.ADMIN,
        isActive: true,
        isArchived: false,
      },
    });
    if (count < 1) {
      throw new ConflictException("يجب الإبقاء على مسؤول نشط واحد على الأقل");
    }
  }

  private async log(actorId: string, action: string, entityId: string, summary: string) {
    await this.prisma.activityLog.create({
      data: { actorId, action, entityType: "USER", entityId, summary },
    });
  }

  private throwOnUniqueConflict(error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      throw new ConflictException("رقم الهاتف أو البريد مستخدم بالفعل");
    }
  }
}
