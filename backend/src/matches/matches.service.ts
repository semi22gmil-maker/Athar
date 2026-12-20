import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  Gender,
  MatchStatus,
  Prisma,
  ReportStatus,
  ReportType,
  Role,
} from "@prisma/client";
import type { AuthenticatedUser } from "../common/auth.types";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import type { MatchDecisionDto, MatchListQueryDto } from "./matches.dto";

const matchReportSelect = {
  id: true,
  referenceCode: true,
  reportType: true,
  status: true,
  personName: true,
  age: true,
  gender: true,
  clothing: true,
  distinguishingMarks: true,
  healthCondition: true,
  incidentDate: true,
  governorate: true,
  address: true,
  latitude: true,
  longitude: true,
  isUrgent: true,
  photos: {
    select: { id: true, fileUrl: true, mimeType: true, sizeBytes: true, isPrimary: true },
    orderBy: { createdAt: "asc" as const },
  },
} as const;

@Injectable()
export class MatchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(query: MatchListQueryDto) {
    const page = Math.max(1, query.page || 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize || 20));
    const where = query.status ? { status: query.status } : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.match.findMany({
        where,
        include: {
          missingReport: { select: matchReportSelect },
          foundReport: { select: matchReportSelect },
        },
        orderBy: [{ status: "asc" }, { score: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.match.count({ where }),
    ]);
    const items = rows.map((row) => ({
      id: row.id,
      missingReport: row.missingReport,
      foundReport: row.foundReport,
      score: row.score,
      scoreBreakdown: row.scoreBreakdown,
      status: row.status,
      reviewedAt: row.reviewedAt,
      reviewNote: row.reviewNote,
    }));
    return { items, total, page, pageSize };
  }

  async recalculate() {
    const [missing, found] = await Promise.all([
      this.prisma.report.findMany({
        where: {
          reportType: ReportType.MISSING,
          status: ReportStatus.SEARCHING,
          isArchived: false,
        },
      }),
      this.prisma.report.findMany({
        where: {
          reportType: ReportType.FOUND_PERSON,
          status: { in: [ReportStatus.SEARCHING, ReportStatus.FOUND] },
          isArchived: false,
        },
      }),
    ]);
    let created = 0;
    let updated = 0;
    let evaluatedPairs = 0;

    for (const missingReport of missing) {
      for (const foundReport of found) {
        if (missingReport.id === foundReport.id) continue;
        evaluatedPairs += 1;
        const score = this.score(missingReport, foundReport);
        if (score.score < 50) continue;
        const existing = await this.prisma.match.findUnique({
          where: {
            missingReportId_foundReportId: {
              missingReportId: missingReport.id,
              foundReportId: foundReport.id,
            },
          },
          select: { id: true },
        });
        const match = await this.prisma.match.upsert({
          where: {
            missingReportId_foundReportId: {
              missingReportId: missingReport.id,
              foundReportId: foundReport.id,
            },
          },
          create: {
            missingReportId: missingReport.id,
            foundReportId: foundReport.id,
            score: score.score,
            scoreBreakdown: score.breakdown,
          },
          update: {
            score: score.score,
            scoreBreakdown: score.breakdown,
          },
        });
        if (existing) {
          updated += 1;
        } else {
          created += 1;
          await this.notifications.forAuthorities(
            "MATCH_FOUND",
            "تم العثور على تطابق محتمل",
            `تطابق بنسبة ${match.score}% بين ${missingReport.referenceCode} و${foundReport.referenceCode}`,
            "/authority/matches",
          );
        }
      }
    }
    return { evaluatedPairs, created, updated };
  }

  async decide(id: string, actor: AuthenticatedUser, input: MatchDecisionDto) {
    if (actor.role !== Role.AUTHORITY) {
      throw new BadRequestException("مراجعة التطابقات من صلاحية الجهة المختصة");
    }
    const match = await this.prisma.match.findUnique({ where: { id } });
    if (!match) throw new NotFoundException("التطابق غير موجود");
    if (match.status !== MatchStatus.PENDING_REVIEW) {
      throw new BadRequestException("تمت مراجعة هذا التطابق مسبقاً");
    }
    const updated = await this.prisma.match.update({
      where: { id },
      data: {
        status: input.status,
        reviewedById: actor.id,
        reviewedAt: new Date(),
        reviewNote: input.reviewNote?.trim() || null,
      },
    });
    await this.notifications.activity(
      actor.id,
      input.status === MatchStatus.CONFIRMED ? "MATCH_CONFIRMED" : "MATCH_DISMISSED",
      "MATCH",
      id,
      `Reviewed match as ${input.status}`,
    );
    const [missingReport, foundReport] = await Promise.all([
      this.prisma.report.findUniqueOrThrow({
        where: { id: updated.missingReportId },
        select: matchReportSelect,
      }),
      this.prisma.report.findUniqueOrThrow({
        where: { id: updated.foundReportId },
        select: matchReportSelect,
      }),
    ]);
    return {
      id: updated.id,
      missingReport,
      foundReport,
      score: updated.score,
      scoreBreakdown: updated.scoreBreakdown,
      status: updated.status,
      reviewedAt: updated.reviewedAt,
      reviewNote: updated.reviewNote,
    };
  }

  private score(
    missing: {
      personName: string;
      age: number | null;
      gender: Gender;
      governorate: string;
      incidentDate: Date;
      clothing: string;
      distinguishingMarks: string;
      healthCondition: string;
    },
    found: {
      personName: string;
      age: number | null;
      gender: Gender;
      governorate: string;
      incidentDate: Date;
      clothing: string;
      distinguishingMarks: string;
      healthCondition: string;
    },
  ) {
    const genderMatches =
      missing.gender !== Gender.UNKNOWN &&
      found.gender !== Gender.UNKNOWN &&
      missing.gender === found.gender;
    const ageDifference =
      missing.age === null || found.age === null ? null : Math.abs(missing.age - found.age);
    const agePoints =
      ageDifference === null ? 0 : ageDifference <= 2 ? 25 : ageDifference <= 5 ? 18 : ageDifference <= 10 ? 8 : 0;
    const locationMatches =
      this.normalize(missing.governorate) === this.normalize(found.governorate);
    const missingWords = this.words([
      missing.personName,
      missing.clothing,
      missing.distinguishingMarks,
      missing.healthCondition,
    ].join(" "));
    const foundWords = this.words([
      found.personName,
      found.clothing,
      found.distinguishingMarks,
      found.healthCondition,
    ].join(" "));
    const sharedWords = [...missingWords].filter((word) => foundWords.has(word));
    const descriptionPoints =
      sharedWords.length === 0 ? 0 : Math.min(15, Math.round((sharedWords.length / Math.max(1, Math.min(missingWords.size, foundWords.size))) * 15));
    const daysApart =
      Math.abs(missing.incidentDate.getTime() - found.incidentDate.getTime()) / 86_400_000;
    const timePoints = daysApart <= 7 ? 10 : daysApart <= 30 ? 7 : daysApart <= 90 ? 3 : 0;
    const breakdown = [
      { criterion: "gender", earned: genderMatches ? 25 : 0, possible: 25, reason: genderMatches ? "Same gender" : "No exact gender match" },
      { criterion: "age", earned: agePoints, possible: 25, reason: ageDifference === null ? "Age unknown" : `${ageDifference} year difference` },
      { criterion: "location", earned: locationMatches ? 25 : 0, possible: 25, reason: locationMatches ? "Same governorate" : "Different governorates" },
      { criterion: "description", earned: descriptionPoints, possible: 15, reason: sharedWords.length ? `Shared terms: ${sharedWords.slice(0, 5).join(", ")}` : "No shared description terms" },
      { criterion: "time", earned: timePoints, possible: 10, reason: `${Math.floor(daysApart)} days apart` },
    ];
    const score = breakdown.reduce((sum, item) => sum + item.earned, 0);
    return { score, breakdown: breakdown as Prisma.InputJsonValue };
  }

  private normalize(value: string) {
    return value
      .normalize("NFKC")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .toLowerCase()
      .trim();
  }

  private words(value: string) {
    const stopWords = new Set(["في", "من", "على", "الى", "عن", "مع", "كان", "كانت", "the", "and", "with", "from"]);
    return new Set(
      this.normalize(value)
        .split(/[^\p{L}\p{N}]+/u)
        .filter((word) => word.length > 1 && !stopWords.has(word)),
    );
  }
}
