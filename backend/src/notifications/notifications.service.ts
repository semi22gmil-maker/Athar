import { Injectable, NotFoundException } from "@nestjs/common";
import { Role } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, page = 1, pageSize = 20) {
    const where = { userId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.notification.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async markRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    if (!result.count) throw new NotFoundException("الإشعار غير موجود");
    return this.prisma.notification.findUniqueOrThrow({ where: { id } });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { ok: true };
  }

  async forUser(
    userId: string,
    type: string,
    title: string,
    body: string,
    linkPath?: string | null,
  ) {
    return this.prisma.notification.create({
      data: { userId, type, title, body, linkPath: linkPath ?? null },
    });
  }

  async forAuthorities(
    type: string,
    title: string,
    body: string,
    linkPath?: string | null,
  ) {
    const users = await this.prisma.user.findMany({
      where: { role: Role.AUTHORITY, isActive: true, isArchived: false },
      select: { id: true },
    });
    if (!users.length) return;
    await this.prisma.notification.createMany({
      data: users.map(({ id }) => ({
        userId: id,
        type,
        title,
        body,
        linkPath: linkPath ?? null,
      })),
    });
  }

  async activity(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    summary: string,
  ) {
    return this.prisma.activityLog.create({
      data: { actorId, action, entityType, entityId, summary },
    });
  }
}
