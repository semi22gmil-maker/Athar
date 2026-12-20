# أثر — ATHAR

> **Smart Missing Persons Platform — منصة ذكية للإبلاغ عن المفقودين والعثور عليهم**

[![Status](https://img.shields.io/badge/Status-Live%20Demo-brightgreen)](https://mad-prime-genre--semi22gmil.replit.app)
[![Docs](https://img.shields.io/badge/docs-Arabic%20RTL-green)](docs/)
[![License](https://img.shields.io/badge/Academic-Project-lightgrey)](#)

**رابط التجربة الحية:** https://mad-prime-genre--semi22gmil.replit.app

---

## 1) اسم المشروع

**أثر — ATHAR** — منصة عربية منظّمة لإدارة بلاغات الأشخاص المفقودين والعثور عليهم في اليمن، تدير دورة حياة البلاغ برقم مرجعي واحد: من الإنشاء والمراجعة، إلى البحث والمتابعة والمطابقة والتواصل، حتى الإغلاق مع بقاء السجل محفوظاً.

## 2) وصف المشروع (Project Description)

| البند | التفصيل |
|---|---|
| النوع | مشروع مقرر هندسة البرمجيات (Software Engineering) |
| النموذج | Full-Stack بمعمارية منفصلة: React + TypeScript (Frontend) وNestJS + TypeScript (Backend) وPostgreSQL |
| اللغة | واجهة عربية RTL |
| المشرفة | د. منة الله |
| الحالة | التطبيق منشور ويعمل على رابط عام مع بيانات وحسابات تجريبية خيالية |

يدعم النظام مسارين رئيسيين: «أبحث عن شخص مفقود» و«عثرت على شخص مفقود»، مع مراجعة الجهة المختصة قبل ظهور البلاغ للعامة، ومطابقة مقترحة قائمة على قواعد واضحة، ورسائل خاصة لا تكشف بيانات الاتصال للعامة.

## 3) المشكلة التي يعالجها المشروع (Problem)

عند فقدان شخص، تتشتّت البلاغات بين وسائل التواصل الاجتماعي وقنوات غير منظّمة، فيصعب:

- الوصول إلى **الحالات المتشابهة** بين بلاغات متفرقة.
- **التواصل والتنسيق** بين الأسرة والعاثر والجهة المختصة دون كشف أرقام الهواتف علناً.
- **الاحتفاظ بسجل موحّد** لمجرى كل حالة حتى الإغلاق.

يعالج «أثر» ذلك بقناة واحدة منظّمة ورقم مرجعي يربط تفاصيل البلاغ وحالته وسجله الزمني والمطابقات والرسائل والتنبيهات.

## 4) الميزات الرئيسية (Main Features)

- مصادقة **JWT** مع تشفير كلمات المرور وأدوار وصلاحيات مفروضة في الخلفية: زائر، مبلّغ، جهة مختصة، مدير.
- بحث عام في البلاغات المعتمدة دون كشف اسم المبلّغ أو هاتفه أو بريده.
- إنشاء بلاغ فقدان أو عثور برقم مرجعي، ومراجعته من الجهة المختصة قبل ظهوره للعامة.
- تحديث حالة البلاغ مع سجل زمني للحالات، ووسم الحالات العاجلة، وأرشفة ناعمة بدل الحذف النهائي.
- مطابقة ذكية قائمة على قواعد شفافة بين بلاغات الفقدان والعثور، مع نسبة تشابه وشرح لعواملها؛ المطابقة اقتراح فقط والقرار النهائي للجهة المختصة.
- نقاط مشاهدة وخرائط OpenStreetMap، مع إمكان إدخال العنوان نصياً.
- رسائل خاصة بين المبلّغ والجهة المختصة، وتنبيهات داخل المنصة.
- لوحات تحكم بإحصائيات من قاعدة البيانات للجهة المختصة والمدير، وإدارة حسابات المستخدمين وأدوارهم ومصفوفة الصلاحيات.
- دعم رفع صور البلاغات عبر Replit App Storage، وحفظ مسار الصورة وبياناتها الوصفية في PostgreSQL.

> **خارج النطاق الحالي:** قرار هوية آلي، التعرف على الوجوه، تتبع GPS حي، نشر بيانات العاثر علناً، تكامل حكومي حقيقي، وOTP عبر SMS.

## 5) التقنيات المستخدمة (Technologies)

| الطبقة | التقنية | الغرض |
|---|---|---|
| Frontend | **React + TypeScript + Vite** | واجهة عربية RTL منفصلة عن الخلفية |
| Backend | **NestJS + TypeScript** | REST API بوحدات للبلاغات والمطابقات والرسائل والتنبيهات ولوحات التحكم |
| Database | **PostgreSQL + Prisma ORM** | مخطط وترحيلات واستعلامات آمنة |
| Auth | **JWT + bcryptjs + RBAC** | مصادقة وصلاحيات حسب الدور في الخادم |
| Validation | **DTO + class-validator** | التحقق من المدخلات قبل منطق الأعمال |
| API Contract | **OpenAPI** في `lib/api-spec/openapi.yaml` | مصدر عقد الواجهات وتوليد عميل React مكتوب الأنواع |
| Package Manager | **pnpm 10** مع Node.js 24 | إدارة حزم الواجهة والخلفية |
| Automation | **GitHub Actions** | فحص الأنواع وبناء الواجهة والخلفية |
| Deployment | **Replit** | خدمة إنتاج واحدة تقدّم الواجهة والـAPI من أصل واحد |

## 6) أعضاء الفريق (Team Members)

| الدور | الاسم | GitHub |
|---|---|---|
| المشرفة | د. منة الله | — |
| تنفيذ المشروع | سامي | `semi22gmil-maker` |

التنفيذ الحالي للمشروع فردي.

## 7) معمارية المشروع (Architecture)

```mermaid
flowchart TB
    UI["الواجهة — React + TypeScript + Vite<br/>frontend/"]
    API["الخلفية — NestJS + TypeScript<br/>Controllers · Guards · DTO Validation · Services"]
    DB[("PostgreSQL<br/>Prisma ORM + Migrations")]
    STORAGE["Replit App Storage<br/>صور البلاغات"]
    OSM["OpenStreetMap<br/>الخرائط"]

    UI -->|"REST/JSON + Bearer JWT"| API
    API --> DB
    API --> STORAGE
    UI -.-> OSM
```

**قواعد المعمارية:** الواجهة لا تتصل بقاعدة البيانات مباشرة، وكل طلب محمي يمر بحارس JWT وفحص الدور والملكية، والبلاغات العامة تُعاد بقوائم حقول صريحة تستبعد بيانات الاتصال الخاصة.

> التفاصيل: [`docs/05-architecture-diagram.md`](docs/05-architecture-diagram.md) · [`docs/architecture.md`](docs/architecture.md) · الكيانات: [`docs/04-erd.md`](docs/04-erd.md) · [`docs/erd.md`](docs/erd.md)

## 8) تعليمات التثبيت (Installation)

**المتطلبات المسبقة:** Node.js 24، وpnpm 10، وقاعدة PostgreSQL.

```bash
git clone https://github.com/semi22gmil-maker/Athar.git
cd Athar
pnpm install
```

## 9) إعداد متغيرات البيئة (Environment Configuration)

> لا تُوضع أسرار أو بيانات اعتماد حقيقية في المستودع أبداً. ملف `.env.example` يحتوي قيماً توضيحية فقط.

| المتغير | الوصف |
|---|---|
| `DATABASE_URL` | سلسلة اتصال PostgreSQL |
| `JWT_SECRET` | مفتاح توقيع JWT، لا يقل عن 24 حرفاً؛ عند غيابه يُستخدم `SESSION_SECRET` في Replit |
| `SESSION_SECRET` | بديل Replit لمفتاح الجلسة/التوقيع |
| `PORT` | منفذ خدمة الإنتاج الذي توفره منصة النشر |
| `SEED_DEMO_DATA` | عند ضبطه على `true` تُزرع البيانات التجريبية الخيالية عند بدء الإنتاج |
| `DEMO_PASSWORD` والمتغيرات الخاصة بكل دور | كلمات مرور الحسابات التجريبية عند الزراعة، وتُغيَّر قبل أي استخدام حقيقي |
| `PRIVATE_OBJECT_DIR` | يضبطه Replit App Storage تلقائياً لرفع الصور |

## 10) تشغيل الواجهة الأمامية (Frontend)

```bash
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/athar-frontend run dev
```

في التطوير يوجّه Vite طلبات `/api` إلى خادم NestJS. لبناء نسخة الإنتاج:

```bash
pnpm --filter @workspace/athar-frontend run build
```

## 11) تشغيل الواجهة الخلفية (Backend)

```bash
pnpm --filter @workspace/athar-backend run dev
```

ولبناء وتشغيل نسخة الإنتاج، حيث يقدّم NestJS الواجهة المبنية والـAPI من الأصل نفسه:

```bash
pnpm --filter @workspace/athar-backend run build
pnpm --dir backend run start
```

يُشغّل أمر البدء ترحيلات Prisma أولاً، ويزرع البيانات التجريبية فقط عند `SEED_DEMO_DATA=true`.

## 12) تشغيل ترحيلات قاعدة البيانات (Migrations)

```bash
pnpm --filter @workspace/athar-backend exec prisma generate
pnpm --filter @workspace/athar-backend exec prisma migrate deploy
pnpm --filter @workspace/athar-backend run db:seed
```

مخطط قاعدة البيانات في `backend/prisma/schema.prisma`، والترحيلات في `backend/prisma/migrations/`. الزراعة التجريبية خيالية بالكامل وقابلة لإعادة التشغيل دون تكرار.

## 13) اختبار التطبيق (Testing)

```bash
pnpm --filter @workspace/athar-frontend run typecheck
pnpm --filter @workspace/athar-backend run typecheck
pnpm --filter @workspace/athar-backend run build
```

تحققنا محلياً من الترحيل والزراعة وفحص الأنواع والبناء الإنتاجي، ومن **17 اختبار API** شملت: البحث العام دون كشف بيانات الاتصال، دخول الحسابات التجريبية الأربعة بأدوارها، رفض كلمة المرور الخاطئة، إنشاء بلاغ واعتماده وظهوره للعامة، المطابقات، لوحتي الجهة المختصة والمدير، منع المبلّغ من لوحة المدير، التنبيهات، الرسائل، نقاط المشاهدة، ووسم العاجل. كما تحققنا بعد النشر من الصفحة الرئيسية و`/api/healthz` والبلاغات العامة ودخول الحسابات التجريبية على الرابط العام.

يشغّل GitHub Actions فحص الأنواع وبناء الواجهة والخلفية عند الدفع وطلبات السحب.

## 14) مرجع توثيق الواجهات البرمجية (API Documentation)

عقد الـAPI الكامل في [`lib/api-spec/openapi.yaml`](lib/api-spec/openapi.yaml). مجموعاته الرئيسية:

- `/api/auth` — التسجيل وتسجيل الدخول
- `/api/public/reports` — البحث العام الآمن
- `/api/reports` — بلاغات المبلّغ والجهة المختصة ونقاط المشاهدة
- `/api/matches` — المطابقات المقترحة ومراجعتها
- `/api/reports/{id}/messages` و`/api/notifications` — الرسائل والتنبيهات
- `/api/dashboard` و`/api/users` — الإحصائيات وإدارة الحسابات
- `/api/storage` — رفع صور البلاغات
- `/api/healthz` — فحص سلامة الخدمة

### حسابات التجربة

كل الحسابات والبيانات التالية خيالية ومخصصة لعرض المقرر فقط، وكلمة المرور الموحدة `AtharDemo2026!`:

| الدور | البريد |
|---|---|
| مدير | `admin.demo@athar.local` |
| جهة مختصة | `authority.demo@athar.local` |
| مبلّغ | `reporter.one@athar.local` |
| مبلّغ | `reporter.two@athar.local` |

تُغيَّر كلمات المرور ويُزال تفعيل زراعة البيانات التجريبية قبل أي نشر حقيقي.

## 15) رابط النشر (Deployment)

| البند | الرابط/الحالة |
|---|---|
| التطبيق المنشور | https://mad-prime-genre--semi22gmil.replit.app |
| مستودع GitHub | https://github.com/semi22gmil-maker/Athar |
| فحص السلامة | https://mad-prime-genre--semi22gmil.replit.app/api/healthz |

---

## هيكل المستودع (Repository Layout)

```text
Athar/
├── frontend/                 # React + TypeScript + Vite
├── backend/                  # NestJS + TypeScript + Prisma
│   └── prisma/               # schema.prisma + migrations + seed.ts
├── lib/api-spec/             # عقد OpenAPI
├── docs/                     # المقترح وSRS والمخططات والتوثيق المعماري
├── .github/workflows/        # GitHub Actions CI
└── README.md
```

## وثائق المشروع

- [`docs/00-progress-table.md`](docs/00-progress-table.md) — جدول التقدم
- [`docs/01-project-proposal.md`](docs/01-project-proposal.md) — مقترح المشروع
- [`docs/02-srs-final.md`](docs/02-srs-final.md) — وثيقة متطلبات النظام
- [`docs/03-use-case-diagram.md`](docs/03-use-case-diagram.md) — مخطط حالات الاستخدام
- [`docs/04-erd.md`](docs/04-erd.md) — مخطط الكيانات والعلاقات
- [`docs/05-architecture-diagram.md`](docs/05-architecture-diagram.md) — مخطط المعمارية
- [`docs/06-activity-diagrams.md`](docs/06-activity-diagrams.md) — مخططات النشاط
- [`docs/07-sequence-diagrams.md`](docs/07-sequence-diagrams.md) — مخططات التسلسل
- [`docs/architecture.md`](docs/architecture.md) و[`docs/erd.md`](docs/erd.md) — وصف معمارية وكيانات التنفيذ الحالي

## حماية البيانات

- نقاط البلاغات العامة تستبعد اسم المبلّغ وهاتفه وبريده ومعرّف حسابه.
- الحسابات والبلاغات تُؤرشف أرشفة ناعمة ولا تُحذف نهائياً من واجهة التطبيق.
- المطابقة اقتراح شفاف فقط، ولا تغلق أي بلاغ تلقائياً.
- لا تُستخدم الحسابات أو البلاغات التجريبية لأي حالة حقيقية.
