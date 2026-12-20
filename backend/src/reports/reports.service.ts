import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from "@nestjs/common";
import {
  Gender,
  Prisma,
  ReportStatus,
  ReportType,
  Role,
} from "@prisma/client";
import type { AuthenticatedUser } from "../common/auth.types";
import { MatchesService } from "../matches/matches.service";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type {
  MessageInputDto,
  PhotoInputDto,
  ReportInputDto,
  ReportListQueryDto,
  ReportUpdateDto,
  SightingInputDto,
  StatusChangeDto,
  UrgencyDto,
} from "./reports.dto";

const reportInclude = {
  photos: { orderBy: { createdAt: "asc" as const } },
  history: {
    include: { changedBy: { select: { fullName: true } } },
    orderBy: { createdAt: "asc" as const },
  },
};

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly matches: MatchesService,
    private readonly storage: StorageService,
  ) {}

  async publicList(query: ReportListQueryDto) {
    const page = query.page || 1;
    const pageSize = Math.min(100, query.pageSize || 20);
    const where: Prisma.ReportWhereInput = {
      isArchived: false,
      status: { in: [ReportStatus.SEARCHING, ReportStatus.FOUND] },
      ...(query.type && { reportType: query.type }),
      ...(query.status && { status: query.status }),
      ...(query.governorate && {
        governorate: { contains: query.governorate, mode: "insensitive" },
      }),
      ...(query.gender && { gender: query.gender }),
      ...(query.urgent !== undefined && { isUrgent: query.urgent }),
      ...(query.ageBand && this.ageBandWhere(query.ageBand)),
      ...(query.search && {
        OR: [
          { personName: { contains: query.search, mode: "insensitive" } },
          { referenceCode: { contains: query.search, mode: "insensitive" } },
          { address: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.report.findMany({
        where,
        select: {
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
            select: {
              id: true,
              fileUrl: true,
              mimeType: true,
              sizeBytes: true,
              isPrimary: true,
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: [{ isUrgent: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.report.count({ where }),
    ]);
    return { items: rows, total, page, pageSize };
  }

  async publicGet(id: string) {
    const report = await this.prisma.report.findFirst({
      where: {
        id,
        isArchived: false,
        status: { in: [ReportStatus.SEARCHING, ReportStatus.FOUND] },
      },
      select: {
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
          select: {
            id: true,
            fileUrl: true,
            mimeType: true,
            sizeBytes: true,
            isPrimary: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!report) throw new NotFoundException("البلاغ غير موجود");
    return report;
  }

  async list(query: ReportListQueryDto, role: Role) {
    const page = query.page || 1;
    const pageSize = Math.min(100, query.pageSize || 20);
    const where: Prisma.ReportWhereInput = {
      isArchived: false,
      ...(query.type && { reportType: query.type }),
      ...(query.status && { status: query.status }),
      ...(query.governorate && {
        governorate: { contains: query.governorate, mode: "insensitive" },
      }),
      ...(query.gender && { gender: query.gender }),
      ...(query.urgent !== undefined && { isUrgent: query.urgent }),
      ...(query.ageBand && this.ageBandWhere(query.ageBand)),
      ...(query.search && {
        OR: [
          { personName: { contains: query.search, mode: "insensitive" } },
          { referenceCode: { contains: query.search, mode: "insensitive" } },
          { address: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    if (role === Role.REPORTER) throw new ForbiddenException();
    const [items, total] = await this.prisma.$transaction([
      this.prisma.report.findMany({
        where,
        include: reportInclude,
        orderBy: [{ isUrgent: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.report.count({ where }),
    ]);
    return { items: items.map((item) => this.format(item)), total, page, pageSize };
  }

  async myList(userId: string, page: number, pageSize: number) {
    page = Math.max(1, page);
    pageSize = Math.min(100, Math.max(1, pageSize));
    const where = { reporterId: userId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.report.findMany({
        where,
        include: reportInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.report.count({ where }),
    ]);
    return { items: items.map((item) => this.format(item)), total, page, pageSize };
  }

  async create(actor: AuthenticatedUser, input: ReportInputDto) {
    this.validateDates(input);
    const currentYear = new Date().getFullYear();
    const report = await this.prisma.$transaction(async (tx) => {
      const counter = await tx.reportYearCounter.upsert({
        where: { year: currentYear },
        create: { year: currentYear, counter: 1 },
        update: { counter: { increment: 1 } },
      });
      const status =
        actor.role === Role.AUTHORITY
          ? ReportStatus.SEARCHING
          : ReportStatus.PENDING_REVIEW;
      const created = await tx.report.create({
        data: {
          ...this.inputData(input),
          reporterId: actor.id,
          referenceCode: `ATH-${currentYear}-${String(counter.counter).padStart(4, "0")}`,
          status,
          isUrgent: this.suggestUrgency(input),
        },
        include: reportInclude,
      });
      await tx.statusHistory.create({
        data: {
          reportId: created.id,
          fromStatus: null,
          toStatus: status,
          note: actor.role === Role.AUTHORITY ? "تم تسجيل البلاغ من الجهة المختصة" : "بانتظار مراجعة الجهة المختصة",
          changedById: actor.id,
        },
      });
      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "REPORT_CREATED",
          entityType: "REPORT",
          entityId: created.id,
          summary: `Created ${created.referenceCode}`,
        },
      });
      return created;
    });
    await this.notifications.forAuthorities(
      "NEW_REPORT",
      "بلاغ جديد للمراجعة",
      `وصل البلاغ ${report.referenceCode} إلى قائمة المراجعة`,
      `/authority/reports/${report.id}`,
    );
    if (report.status === ReportStatus.SEARCHING) {
      await this.matches.recalculate();
    }
    return this.getInternal(report.id);
  }

  async getForUser(id: string, actor: AuthenticatedUser) {
    const report = await this.findReport(id);
    this.assertCanRead(report, actor);
    return this.format(report);
  }

  async update(id: string, actor: AuthenticatedUser, input: ReportUpdateDto) {
    const report = await this.findReport(id);
    this.assertOwner(report, actor);
    if (
      report.status === ReportStatus.CLOSED ||
      report.status === ReportStatus.REJECTED ||
      report.isArchived
    ) {
      throw new BadRequestException("لا يمكن تعديل بلاغ مغلق أو مرفوض أو مؤرشف");
    }
    const data = this.cleanUpdate(input);
    this.validateDates({ ...report, ...input } as ReportInputDto);
    const updated = await this.prisma.report.update({
      where: { id },
      data,
      include: reportInclude,
    });
    await this.notifications.activity(actor.id, "REPORT_UPDATED", "REPORT", id, `Updated ${report.referenceCode}`);
    return this.format(updated);
  }

  async archive(id: string, actor: AuthenticatedUser) {
    const report = await this.findReport(id);
    this.assertOwner(report, actor);
    if (
      report.status === ReportStatus.CLOSED ||
      report.status === ReportStatus.REJECTED ||
      report.isArchived
    ) {
      throw new BadRequestException("البلاغ مغلق بالفعل أو مؤرشف");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.report.update({
        where: { id },
        data: {
          status: ReportStatus.CLOSED,
          isArchived: true,
          archivedAt: new Date(),
          closureReason: "سحب البلاغ من قبل المبلّغ",
        },
        include: reportInclude,
      });
      await tx.statusHistory.create({
        data: {
          reportId: id,
          fromStatus: report.status,
          toStatus: ReportStatus.CLOSED,
          note: "سحب البلاغ من قبل المبلّغ",
          changedById: actor.id,
        },
      });
      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "REPORT_WITHDRAWN",
          entityType: "REPORT",
          entityId: id,
          summary: `Withdrew ${report.referenceCode}`,
        },
      });
      return result;
    });
    return this.format(updated);
  }

  async changeStatus(id: string, actor: AuthenticatedUser, input: StatusChangeDto) {
    const report = await this.findReport(id);
    if (actor.role !== Role.AUTHORITY) {
      throw new ForbiddenException("اعتماد البلاغات وتغيير حالتها من صلاحية الجهة المختصة");
    }
    if (report.isArchived) throw new BadRequestException("البلاغ مؤرشف");
    this.assertTransition(report.status, input.status, input.note);
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.report.update({
        where: { id },
        data: {
          status: input.status,
          ...(input.status === ReportStatus.CLOSED && {
            closureReason: input.closureReason?.trim() || input.note?.trim() || "أُغلق بواسطة الجهة المختصة",
          }),
          ...(input.status === ReportStatus.SEARCHING && report.status === ReportStatus.CLOSED && {
            closureReason: null,
            isArchived: false,
            archivedAt: null,
          }),
        },
        include: reportInclude,
      });
      await tx.statusHistory.create({
        data: {
          reportId: id,
          fromStatus: report.status,
          toStatus: input.status,
          note: input.note?.trim() || null,
          changedById: actor.id,
        },
      });
      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "REPORT_STATUS_CHANGED",
          entityType: "REPORT",
          entityId: id,
          summary: `Changed ${report.referenceCode} to ${input.status}`,
        },
      });
      return result;
    });
    await this.notifications.forUser(
      report.reporterId,
      input.status === ReportStatus.REJECTED ? "REPORT_REJECTED" : "REPORT_STATUS",
      input.status === ReportStatus.REJECTED ? "تم رفض البلاغ" : "تحديث حالة البلاغ",
      input.note?.trim() || `تم تحديث حالة البلاغ ${report.referenceCode}`,
      `/my-reports/${report.id}`,
    );
    if (
      input.status === ReportStatus.SEARCHING ||
      input.status === ReportStatus.FOUND
    ) {
      await this.matches.recalculate();
    }
    return this.format(updated);
  }

  async setUrgent(id: string, actor: AuthenticatedUser, input: UrgencyDto) {
    if (actor.role !== Role.AUTHORITY) throw new ForbiddenException();
    const report = await this.findReport(id);
    if (report.isArchived) throw new BadRequestException("البلاغ مؤرشف");
    const updated = await this.prisma.report.update({
      where: { id },
      data: { isUrgent: input.isUrgent },
      include: reportInclude,
    });
    await this.notifications.activity(actor.id, "REPORT_URGENCY_CHANGED", "REPORT", id, `Set urgency to ${input.isUrgent}`);
    return this.format(updated);
  }

  async sightings(id: string, actor: AuthenticatedUser) {
    const report = await this.findReport(id);
    this.assertCanRead(report, actor);
    return this.prisma.sighting.findMany({
      where: { reportId: id },
      include: { addedBy: { select: { fullName: true } } },
      orderBy: { seenAt: "desc" },
    }).then((rows) => rows.map((row) => ({
      id: row.id,
      reportId: row.reportId,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      seenAt: row.seenAt,
      note: row.note,
      addedByName: row.addedBy.fullName,
    })));
  }

  async addSighting(id: string, actor: AuthenticatedUser, input: SightingInputDto) {
    if (actor.role !== Role.AUTHORITY) throw new ForbiddenException();
    const report = await this.findReport(id);
    if (report.isArchived || report.status === ReportStatus.REJECTED) {
      throw new BadRequestException("لا يمكن إضافة مشاهدة لهذا البلاغ");
    }
    const sighting = await this.prisma.sighting.create({
      data: {
        reportId: id,
        addedById: actor.id,
        address: input.address.trim(),
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        seenAt: new Date(input.seenAt),
        note: input.note?.trim() || null,
      },
      include: { addedBy: { select: { fullName: true } } },
    });
    return {
      id: sighting.id,
      reportId: sighting.reportId,
      address: sighting.address,
      latitude: sighting.latitude,
      longitude: sighting.longitude,
      seenAt: sighting.seenAt,
      note: sighting.note,
      addedByName: sighting.addedBy.fullName,
    };
  }

  async addPhoto(id: string, actor: AuthenticatedUser, input: PhotoInputDto) {
    const report = await this.findReport(id);
    this.assertOwner(report, actor);
    if (
      report.status === ReportStatus.CLOSED ||
      report.status === ReportStatus.REJECTED ||
      report.isArchived
    ) {
      throw new BadRequestException("لا يمكن إضافة صورة إلى بلاغ مغلق أو مرفوض");
    }
    if (!input.fileUrl.startsWith("/objects/")) {
      throw new BadRequestException("مسار الصورة غير صالح");
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(input.mimeType)) {
      throw new BadRequestException("نوع الصورة غير مدعوم");
    }
    if (input.sizeBytes > 3 * 1024 * 1024) {
      throw new PayloadTooLargeException("يجب ألا يتجاوز حجم الصورة 3 ميغابايت");
    }
    await this.storage.assertUploadMatches(
      input.fileUrl,
      input.mimeType,
      input.sizeBytes,
    );
    const count = await this.prisma.reportPhoto.count({ where: { reportId: id } });
    if (count >= 3) throw new BadRequestException("يسمح بثلاث صور كحد أقصى للبلاغ");
    return this.prisma.$transaction(async (tx) => {
      if (input.isPrimary) {
        await tx.reportPhoto.updateMany({ where: { reportId: id }, data: { isPrimary: false } });
      }
      return tx.reportPhoto.create({
        data: {
          reportId: id,
          fileUrl: input.fileUrl,
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes,
          isPrimary: input.isPrimary || count === 0,
        },
      });
    });
  }

  async messages(id: string, actor: AuthenticatedUser) {
    const report = await this.findReport(id);
    this.assertCanRead(report, actor);
    await this.prisma.message.updateMany({
      where: { reportId: id, senderId: { not: actor.id }, isRead: false },
      data: { isRead: true },
    });
    const messages = await this.prisma.message.findMany({
      where: { reportId: id },
      include: { sender: { select: { fullName: true, role: true } } },
      orderBy: { createdAt: "asc" },
    });
    return messages.map((message) => ({
      id: message.id,
      reportId: message.reportId,
      senderId: message.senderId,
      senderName: message.sender.fullName,
      senderRole: message.sender.role,
      content: message.content,
      isRead: message.isRead,
      createdAt: message.createdAt,
    }));
  }

  async sendMessage(id: string, actor: AuthenticatedUser, input: MessageInputDto) {
    const report = await this.findReport(id);
    this.assertCanRead(report, actor);
    if (
      report.status === ReportStatus.CLOSED ||
      report.status === ReportStatus.REJECTED ||
      report.isArchived
    ) {
      throw new BadRequestException("المحادثة للقراءة فقط بعد إغلاق البلاغ أو رفضه");
    }
    const message = await this.prisma.message.create({
      data: { reportId: id, senderId: actor.id, content: input.content.trim() },
      include: { sender: { select: { fullName: true, role: true } } },
    });
    if (actor.role === Role.REPORTER) {
      await this.notifications.forAuthorities(
        "NEW_MESSAGE",
        "رسالة جديدة عن بلاغ",
        `رسالة واردة عن البلاغ ${report.referenceCode}`,
        `/authority/reports/${id}`,
      );
    } else {
      await this.notifications.forUser(
        report.reporterId,
        "NEW_MESSAGE",
        "رسالة من الجهة المختصة",
        `لديك رسالة جديدة عن البلاغ ${report.referenceCode}`,
        `/my-reports/${id}`,
      );
    }
    return {
      id: message.id,
      reportId: message.reportId,
      senderId: message.senderId,
      senderName: message.sender.fullName,
      senderRole: message.sender.role,
      content: message.content,
      isRead: message.isRead,
      createdAt: message.createdAt,
    };
  }

  private async getInternal(id: string) {
    return this.format(await this.findReport(id));
  }

  private async findReport(id: string) {
    const report = await this.prisma.report.findUnique({
      where: { id },
      include: reportInclude,
    });
    if (!report) throw new NotFoundException("البلاغ غير موجود");
    return report;
  }

  private assertCanRead(report: { reporterId: string }, actor: AuthenticatedUser) {
    if (actor.role === Role.AUTHORITY || actor.role === Role.ADMIN) return;
    this.assertOwner(report, actor);
  }

  private assertOwner(report: { reporterId: string }, actor: AuthenticatedUser) {
    if (actor.role !== Role.REPORTER || report.reporterId !== actor.id) {
      throw new ForbiddenException("يمكنك إدارة بلاغاتك فقط");
    }
  }

  private assertTransition(from: ReportStatus, to: ReportStatus, note?: string | null) {
    const allowed: Record<ReportStatus, ReportStatus[]> = {
      PENDING_REVIEW: [ReportStatus.SEARCHING, ReportStatus.REJECTED],
      SEARCHING: [ReportStatus.FOUND],
      FOUND: [ReportStatus.CLOSED, ReportStatus.SEARCHING],
      REJECTED: [],
      CLOSED: [ReportStatus.SEARCHING],
    };
    if (!allowed[from].includes(to)) {
      throw new BadRequestException(`لا يمكن الانتقال من ${from} إلى ${to}`);
    }
    if (to === ReportStatus.REJECTED && (note?.trim().length ?? 0) < 10) {
      throw new BadRequestException("سبب الرفض يجب أن يتكون من 10 أحرف على الأقل");
    }
  }

  private validateDates(input: ReportInputDto) {
    const incidentDate = new Date(input.incidentDate);
    if (Number.isNaN(incidentDate.getTime()) || incidentDate > new Date()) {
      throw new BadRequestException("تاريخ الواقعة لا يمكن أن يكون في المستقبل");
    }
    if (input.reportType === ReportType.FOUND_PERSON) {
      if (input.isStillWithReporter === false && (!input.transferredTo || !input.transferredAt)) {
        throw new BadRequestException("يجب تحديد جهة النقل وتاريخ التسليم");
      }
      if (input.transferredAt) {
        const transferredAt = new Date(input.transferredAt);
        if (transferredAt < incidentDate || transferredAt > new Date()) {
          throw new BadRequestException("تاريخ التسليم يجب ألا يسبق تاريخ العثور أو يتجاوز اليوم");
        }
      }
    }
  }

  private inputData(
    input: ReportInputDto,
  ): Omit<
    Prisma.ReportUncheckedCreateInput,
    "reporterId" | "referenceCode" | "status" | "isUrgent"
  > {
    const parsedIncident = new Date(input.incidentDate);
    return {
      reportType: input.reportType,
      personName: input.personName.trim(),
      age: input.age ?? null,
      gender: input.gender,
      clothing: input.clothing.trim(),
      distinguishingMarks: input.distinguishingMarks.trim(),
      healthCondition: input.healthCondition.trim(),
      incidentDate: parsedIncident,
      governorate: input.governorate.trim(),
      address: input.address.trim(),
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      contactName: input.contactName.trim(),
      contactPhone: input.contactPhone.trim(),
      secondaryPhone: input.secondaryPhone?.trim() || null,
      isStillWithReporter: input.reportType === ReportType.FOUND_PERSON ? input.isStillWithReporter ?? true : null,
      transferredTo: input.transferredTo?.trim() || null,
      transferredAt: input.transferredAt ? new Date(input.transferredAt) : null,
    };
  }

  private cleanUpdate(input: ReportUpdateDto): Prisma.ReportUpdateInput {
    return {
      ...(input.personName !== undefined && { personName: input.personName.trim() }),
      ...(input.age !== undefined && { age: input.age }),
      ...(input.gender !== undefined && { gender: input.gender }),
      ...(input.clothing !== undefined && { clothing: input.clothing.trim() }),
      ...(input.distinguishingMarks !== undefined && {
        distinguishingMarks: input.distinguishingMarks.trim(),
      }),
      ...(input.healthCondition !== undefined && { healthCondition: input.healthCondition.trim() }),
      ...(input.incidentDate !== undefined && { incidentDate: new Date(input.incidentDate) }),
      ...(input.governorate !== undefined && { governorate: input.governorate.trim() }),
      ...(input.address !== undefined && { address: input.address.trim() }),
      ...(input.latitude !== undefined && { latitude: input.latitude }),
      ...(input.longitude !== undefined && { longitude: input.longitude }),
      ...(input.contactName !== undefined && { contactName: input.contactName.trim() }),
      ...(input.contactPhone !== undefined && { contactPhone: input.contactPhone.trim() }),
      ...(input.secondaryPhone !== undefined && {
        secondaryPhone: input.secondaryPhone?.trim() || null,
      }),
      ...(input.isStillWithReporter !== undefined && {
        isStillWithReporter: input.isStillWithReporter,
      }),
      ...(input.transferredTo !== undefined && {
        transferredTo: input.transferredTo?.trim() || null,
      }),
      ...(input.transferredAt !== undefined && {
        transferredAt: input.transferredAt ? new Date(input.transferredAt) : null,
      }),
    };
  }

  private suggestUrgency(input: ReportInputDto) {
    const criticalHealth = /حرج|خطير|عناية|تنفس|نزيف|critical|serious|emergency/i.test(
      input.healthCondition,
    );
    return (input.age !== null && input.age !== undefined && (input.age <= 12 || input.age >= 65)) || criticalHealth;
  }

  private ageBandWhere(ageBand: string): Prisma.ReportWhereInput {
    if (ageBand === "CHILD") return { age: { lte: 12 } };
    if (ageBand === "SENIOR") return { age: { gte: 65 } };
    if (ageBand === "ADULT") return { age: { gt: 12, lt: 65 } };
    return {};
  }

  private format<
    T extends {
      history: Array<{
        id: string;
        fromStatus: ReportStatus | null;
        toStatus: ReportStatus;
        note: string | null;
        changedBy: { fullName: string };
        createdAt: Date;
      }>;
    },
  >(report: T) {
    return {
      ...report,
      history: report.history.map((entry) => ({
        id: entry.id,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        note: entry.note,
        changedByName: entry.changedBy.fullName,
        createdAt: entry.createdAt,
      })),
    };
  }
}
