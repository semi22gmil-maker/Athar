import { PrismaClient, Gender, MatchStatus, ReportStatus, ReportType, Role } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const commonPassword = process.env.DEMO_PASSWORD ?? "AtharDemo2026!";
  const users = await Promise.all([
    upsertUser({
      fullName: "مدير منصة تجريبي",
      phone: "+967701234501",
      email: "admin.demo@athar.local",
      role: Role.ADMIN,
      password: process.env.DEMO_ADMIN_PASSWORD ?? commonPassword,
    }),
    upsertUser({
      fullName: "موظف جهة تجريبي",
      phone: "+967711234502",
      email: "authority.demo@athar.local",
      role: Role.AUTHORITY,
      password: process.env.DEMO_AUTHORITY_PASSWORD ?? commonPassword,
    }),
    upsertUser({
      fullName: "مبلّغ تجريبي أول",
      phone: "+967731234503",
      email: "reporter.one@athar.local",
      role: Role.REPORTER,
      password: process.env.DEMO_REPORTER_ONE_PASSWORD ?? commonPassword,
    }),
    upsertUser({
      fullName: "مبلّغ تجريبي ثانٍ",
      phone: "+967771234504",
      email: "reporter.two@athar.local",
      role: Role.REPORTER,
      password: process.env.DEMO_REPORTER_TWO_PASSWORD ?? commonPassword,
    }),
  ]);
  const [admin, authority, reporterOne, reporterTwo] = users;

  const missing = await upsertReport({
    referenceCode: "ATH-2026-9001",
    reportType: ReportType.MISSING,
    status: ReportStatus.SEARCHING,
    personName: "سامي العريقي",
    age: 32,
    gender: Gender.MALE,
    clothing: "قميص أبيض وبنطال أسود",
    distinguishingMarks: "ندبة صغيرة في اليد اليسرى",
    healthCondition: "لا توجد حالة صحية حرجة",
    incidentDate: new Date("2026-12-10T10:00:00.000Z"),
    governorate: "عدن",
    address: "حي كريتر، قرب السوق القديم",
    latitude: 12.7797,
    longitude: 45.0367,
    contactName: reporterOne.fullName,
    contactPhone: reporterOne.phone,
    isUrgent: false,
    reporterId: reporterOne.id,
  });
  const found = await upsertReport({
    referenceCode: "ATH-2026-9002",
    reportType: ReportType.FOUND_PERSON,
    status: ReportStatus.SEARCHING,
    personName: "سامي العريقي",
    age: 33,
    gender: Gender.MALE,
    clothing: "قميص أبيض وبنطال أسود",
    distinguishingMarks: "ندبة صغيرة في اليد اليسرى",
    healthCondition: "يحتاج إلى متابعة بسيطة",
    incidentDate: new Date("2026-12-11T11:00:00.000Z"),
    governorate: "عدن",
    address: "خور مكسر، قرب المركز الصحي",
    latitude: 12.8137,
    longitude: 45.0332,
    contactName: reporterTwo.fullName,
    contactPhone: reporterTwo.phone,
    isStillWithReporter: true,
    isUrgent: false,
    reporterId: reporterTwo.id,
  });
  const pending = await upsertReport({
    referenceCode: "ATH-2026-9003",
    reportType: ReportType.MISSING,
    status: ReportStatus.PENDING_REVIEW,
    personName: "ليان عبدالرحمن",
    age: 11,
    gender: Gender.FEMALE,
    clothing: "فستان أزرق وحقيبة صغيرة",
    distinguishingMarks: "نظارة طبية بإطار أحمر",
    healthCondition: "تحتاج إلى دواء يومي",
    incidentDate: new Date("2026-12-18T09:00:00.000Z"),
    governorate: "تعز",
    address: "حي المظفر، بالقرب من المدرسة",
    contactName: reporterOne.fullName,
    contactPhone: reporterOne.phone,
    isUrgent: true,
    reporterId: reporterOne.id,
  });
  const rejected = await upsertReport({
    referenceCode: "ATH-2026-9004",
    reportType: ReportType.MISSING,
    status: ReportStatus.REJECTED,
    personName: "بلاغ تجريبي مرفوض",
    age: 24,
    gender: Gender.UNKNOWN,
    clothing: "",
    distinguishingMarks: "",
    healthCondition: "",
    incidentDate: new Date("2026-12-15T12:00:00.000Z"),
    governorate: "صنعاء",
    address: "عنوان تجريبي",
    contactName: reporterTwo.fullName,
    contactPhone: reporterTwo.phone,
    isUrgent: false,
    reporterId: reporterTwo.id,
  });
  const closed = await upsertReport({
    referenceCode: "ATH-2026-9005",
    reportType: ReportType.MISSING,
    status: ReportStatus.CLOSED,
    personName: "بلاغ تجريبي مغلق",
    age: 41,
    gender: Gender.MALE,
    clothing: "معطف بني",
    distinguishingMarks: "لا توجد علامات مميزة",
    healthCondition: "",
    incidentDate: new Date("2026-12-01T08:00:00.000Z"),
    governorate: "إب",
    address: "عنوان تجريبي",
    contactName: reporterOne.fullName,
    contactPhone: reporterOne.phone,
    closureReason: "أُغلق بعد تحقق الجهة المختصة في بيانات العرض التجريبي",
    isUrgent: false,
    reporterId: reporterOne.id,
  });

  for (const report of [missing, found, pending, rejected, closed]) {
    const existingHistory = await prisma.statusHistory.count({
      where: { reportId: report.id },
    });
    if (existingHistory === 0) {
      await prisma.statusHistory.create({
        data: {
          reportId: report.id,
          toStatus: report.status,
          note: "بيانات خيالية لأغراض العرض الأكاديمي",
          changedById: authority.id,
        },
      });
    }
  }

  await prisma.sighting.upsert({
    where: { id: "athar-demo-sighting-1" },
    create: {
      id: "athar-demo-sighting-1",
      reportId: missing.id,
      address: "شارع الملكة أروى، عدن",
      latitude: 12.784,
      longitude: 45.037,
      seenAt: new Date("2026-12-12T15:30:00.000Z"),
      note: "مشاهدة تجريبية غير حقيقية",
      addedById: authority.id,
    },
    update: {},
  });

  await prisma.match.upsert({
    where: {
      missingReportId_foundReportId: {
        missingReportId: missing.id,
        foundReportId: found.id,
      },
    },
    create: {
      missingReportId: missing.id,
      foundReportId: found.id,
      score: 93,
      scoreBreakdown: [
        { criterion: "gender", earned: 25, possible: 25, reason: "Same gender" },
        { criterion: "age", earned: 18, possible: 25, reason: "1 year difference" },
        { criterion: "location", earned: 25, possible: 25, reason: "Same governorate" },
        { criterion: "description", earned: 15, possible: 15, reason: "Shared name and description terms" },
        { criterion: "time", earned: 10, possible: 10, reason: "1 day apart" },
      ],
      status: MatchStatus.PENDING_REVIEW,
    },
    update: { score: 93 },
  });

  if (!(await prisma.message.count({ where: { reportId: missing.id } }))) {
    await prisma.message.create({
      data: {
        reportId: missing.id,
        senderId: authority.id,
        content: "يرجى مراجعة آخر إفادة ميدانية وتأكيد تفاصيل الموقع.",
      },
    });
  }
  if (!(await prisma.notification.count({ where: { userId: reporterOne.id } }))) {
    await prisma.notification.create({
      data: {
        userId: reporterOne.id,
        type: "REPORT_STATUS",
        title: "تم اعتماد البلاغ",
        body: `البلاغ ${missing.referenceCode} قيد البحث الآن.`,
        linkPath: `/my-reports/${missing.id}`,
      },
    });
  }
  if (!(await prisma.notification.count({ where: { userId: authority.id } }))) {
    await prisma.notification.create({
      data: {
        userId: authority.id,
        type: "MATCH_FOUND",
        title: "تطابق تجريبي بانتظار المراجعة",
        body: `يرجى مراجعة التطابق بين ${missing.referenceCode} و${found.referenceCode}.`,
        linkPath: "/authority/matches",
      },
    });
  }
  if (!(await prisma.activityLog.count())) {
    await prisma.activityLog.create({
      data: {
        actorId: admin.id,
        action: "DEMO_SEED",
        entityType: "SYSTEM",
        entityId: "athar-demo-seed",
        summary: "Created fictional ATHAR demonstration records",
      },
    });
  }
  console.info("ATHAR fictional demo data is ready.");
  console.info("Demo roles: admin.demo@athar.local, authority.demo@athar.local, reporter.one@athar.local, reporter.two@athar.local");
  console.info(`Demo password fallback: ${process.env.DEMO_PASSWORD ? "configured via environment" : "AtharDemo2026!"}`);
}

async function upsertUser(input: {
  fullName: string;
  phone: string;
  email: string;
  role: Role;
  password: string;
}) {
  const passwordHash = await hash(input.password, 12);
  return prisma.user.upsert({
    where: { phone: input.phone },
    create: {
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      role: input.role,
      passwordHash,
    },
    update: {
      fullName: input.fullName,
      email: input.email,
      role: input.role,
      passwordHash,
      isActive: true,
      isArchived: false,
    },
  });
}

async function upsertReport(input: {
  referenceCode: string;
  reportType: ReportType;
  status: ReportStatus;
  personName: string;
  age: number | null;
  gender: Gender;
  clothing: string;
  distinguishingMarks: string;
  healthCondition: string;
  incidentDate: Date;
  governorate: string;
  address: string;
  latitude?: number;
  longitude?: number;
  contactName: string;
  contactPhone: string;
  isStillWithReporter?: boolean;
  closureReason?: string;
  isUrgent: boolean;
  reporterId: string;
}) {
  const { reporterId, ...report } = input;
  return prisma.report.upsert({
    where: { referenceCode: input.referenceCode },
    create: {
      ...report,
      reporter: { connect: { id: reporterId } },
    },
    update: {},
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
