import { Injectable } from "@nestjs/common";
import { MatchStatus, ReportStatus, Role } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async authority() {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - 29);
    const [
      totalReports,
      pendingReports,
      searchingReports,
      urgentReports,
      foundReports,
      pendingMatches,
      confirmedMatches,
      recentReports,
      activities,
    ] = await Promise.all([
      this.prisma.report.count({ where: { isArchived: false } }),
      this.prisma.report.count({ where: { status: ReportStatus.PENDING_REVIEW, isArchived: false } }),
      this.prisma.report.count({ where: { status: ReportStatus.SEARCHING, isArchived: false } }),
      this.prisma.report.count({ where: { isUrgent: true, isArchived: false } }),
      this.prisma.report.count({ where: { status: ReportStatus.FOUND, isArchived: false } }),
      this.prisma.match.count({ where: { status: MatchStatus.PENDING_REVIEW } }),
      this.prisma.match.count({ where: { status: MatchStatus.CONFIRMED } }),
      this.prisma.report.findMany({
        where: { isArchived: false, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      this.prisma.activityLog.findMany({
        include: { actor: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);
    const counts = new Map<string, number>();
    for (let offset = 0; offset < 30; offset += 1) {
      const day = new Date(since);
      day.setUTCDate(since.getUTCDate() + offset);
      counts.set(day.toISOString().slice(0, 10), 0);
    }
    for (const report of recentReports) {
      const key = report.createdAt.toISOString().slice(0, 10);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return {
      totalReports,
      pendingReports,
      searchingReports,
      urgentReports,
      foundReports,
      pendingMatches,
      confirmedMatches,
      trends: [...counts.entries()].map(([date, reports]) => ({ date, reports })),
      recentActivity: activities.map((entry) => ({
        id: entry.id,
        actorName: entry.actor.fullName,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        summary: entry.summary,
        createdAt: entry.createdAt,
      })),
    };
  }

  async admin() {
    const [
      reporterCount,
      authorityCount,
      adminCount,
      activeUsers,
      allUsers,
      totalReports,
      activities,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: Role.REPORTER, isArchived: false } }),
      this.prisma.user.count({ where: { role: Role.AUTHORITY, isArchived: false } }),
      this.prisma.user.count({ where: { role: Role.ADMIN, isArchived: false } }),
      this.prisma.user.count({ where: { isActive: true, isArchived: false } }),
      this.prisma.user.count(),
      this.prisma.report.count({ where: { isArchived: false } }),
      this.prisma.activityLog.findMany({
        include: { actor: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);
    return {
      usersByRole: {
        REPORTER: reporterCount,
        AUTHORITY: authorityCount,
        ADMIN: adminCount,
      },
      activeUsers,
      disabledUsers: allUsers - activeUsers,
      totalReports,
      recentActivity: activities.map((entry) => ({
        id: entry.id,
        actorName: entry.actor.fullName,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        summary: entry.summary,
        createdAt: entry.createdAt,
      })),
    };
  }
}
