# أثر — ATHAR

> **Smart Missing Persons Platform — منصة ذكية للإبلاغ عن المفقودين والعثور عليهم**

[![Status](https://img.shields.io/badge/Status-Phase%204%20%E2%80%94%20UI%20Prototype-blue)](docs/00-progress-table.md)
[![Docs](https://img.shields.io/badge/docs-Arabic%20RTL-green)](docs/)
[![License](https://img.shields.io/badge/Academic-Project-lightgrey)](#)

---

## 1) اسم المشروع

**أثر — ATHAR** — منصة ذكية منظّمة للإبلاغ عن المفقودين والعثور عليهم، تدير دورة حياة البلاغ كاملة برقم مرجعي واحد: من الإنشاء والمراجعة، إلى المتابعة والمطابقة والتواصل، حتى الإغلاق بقرار إداري موثّق مع بقاء السجل محفوظاً.

## 2) وصف المشروع (Project Description)

| البند | التفصيل |
|---|---|
| النوع | مشروع جماعي — مقرر هندسة البرمجيات (Software Engineering) |
| النموذج | Full-Stack بمعمارية منفصلة: React (Frontend) + NestJS (Backend) + PostgreSQL |
| النطاق | MVP إلزامي أولاً ثم V1.0 — لا تنفيذ دفعة واحدة |
| اللغة | واجهة عربية (RTL) أساسية + إنجليزية (LTR) عبر i18n |
| المشرفة | د. منة الله |

## 3) المشكلة التي يعالجها المشروع (Problem)

عند فقدان شخص، تتشتّت البلاغات بين وسائل التواصل الاجتماعي وقنوات غير منظّمة، فيصعب:

- الوصول إلى **الحالات المتشابهة** بين بلاغات متفرقة.
- **التواصل والتنسيق** بين الأسرة والعاثر والجهة المختصة.
- **الاحتفاظ بسجل موحّد** لمجرى كل حالة حتى الإغلاق.

النتيجة: تأخر في المتابعة، معلومات ناقصة أو متضاربة، ولا يوجد مرجع واحد يمكن الرجوع إليه. **«أثر»** يعالج ذلك بقناة واحدة منظّمة برقم مرجعي يربط التفاصيل والموقع والسجل الزمني والمحادثة والتنبيهات.

## 4) الميزات الرئيسية (Main Features)

### MVP (الإصدار الأول — إلزامي)

- ✅ مصادقة **JWT** بكلمة مرور مشفرة (Hashing) + أدوار وفصل صلاحيات **في Backend**.
- ✅ إنشاء **بلاغ فقدان / بلاغ عثور** مع مراجعة قبل الإرسال و**رقم مرجعي** عند النجاح.
- ✅ قوائم البلاغات + **بحث وتصفية** + تفاصيل مع **سجل حالة زمني** غير قابل للحذف.
- ✅ إدارة الجهة المختصة: تحديث الحالة بين **الحالات الثلاث فقط** (قيد البحث ← تم العثور عليه ← مغلق) بسبب موثّق.
- ✅ **Dashboard** بإحصائيات حقيقية من قاعدة البيانات + إدارة المستخدمين والأدوار (تفعيل/تعطيل).
- ✅ رفع صورة واحدة على الأقل لكل بلاغ.

### V1.0 (بعد اكتمال MVP)

- المطابقة الذكية المتقدمة (اقتراح فقط — لا قرار آلي للهوية أبداً).
- خرائط تفاعلية (Leaflet + OpenStreetMap) · محادثة كاملة · تنبيهات فورية · طباعة · OTP عبر SMS.

> **خارج النطاق:** اتخاذ قرار هوية آلي · تتبع GPS حي · نشر بيانات العاثر علناً · تكامل حكومي حقيقي.

## 5) التقنيات المستخدمة (Technologies)

| الطبقة | التقنية | الغرض |
|---|---|---|
| Frontend | **React + TypeScript** (Vite) — Feature-Based | واجهة عربية RTL + إنجليزية i18n |
| Backend | **NestJS + TypeScript** — Modular | RESTful APIs بطبقات: Presentation → Application → Domain → Infrastructure |
| Database | **PostgreSQL + Prisma ORM** | Schema + Migrations + استعلامات آمنة |
| Auth | **JWT + Password Hashing (bcrypt) + RBAC** | مصادقة وصلاحيات مفروضة في الخادم |
| Validation | **DTO (class-validator)** | تحقق من المدخلات قبل الوصول لمنطق الأعمال |
| Testing | **Postman** (+ Jest لاحقاً) | أدلة اختبار وظيفية/أمان/تكامل |
| Version Control | **Git + GitHub** — فروع `production` / `dev` / `student/<username>` | عمل جماعي بـ PRs ومراجعة |
| Automation | **GitHub Actions (CI/CD)** | فحص وبناء ونشر عند الدمج |

## 6) أعضاء الفريق (Team Members)

| الدور | الاسم | GitHub |
|---|---|---|
| المشرفة | د. منة الله | — |
| Team Leader · طالبة | **مها معصار** | `semi22gmil-maker` |
| طالبة | **حسين كناري** | — *(تُضاف قبل مرحلة الفروع)* |
| طالبة | **رغد منير** | — *(تُضاف قبل مرحلة الفروع)* |
| طالبة | **وجدان دبوان** | — *(تُضاف قبل مرحلة الفروع)* |

## 7) معمارية المشروع (Architecture)

```mermaid
flowchart TB
    subgraph CLIENT["العميل — React + TypeScript (Feature-Based)"]
        UI["الصفحات والمكوّنات<br/>features: auth · reports · maps · messages<br/>dashboard · admin · shared/i18n"]
    end

    subgraph SERVER["الخلفية — NestJS (طبقات الأربع)"]
        P["Controllers · Guards (JWT/RBAC) · DTO Validation"]
        A["Services / Use-Cases"]
        D["Entities · قواعد العمل"]
        I["Repositories (Prisma) · Storage"]
        P --> A --> D --> I
    end

    DB[("PostgreSQL<br/>Prisma Migrations")]
    OSM["Leaflet + OpenStreetMap"]

    UI -->|"REST/JSON + Bearer JWT"| P
    I --> DB
    UI -.-> OSM
```

**قواعد المعمارية:** لا منطق أعمال في Controllers · موديول واحد لكل مسؤولية · حماية المسارات في الواجهة للعرض و**إلزام RBAC في Backend** · لا بيانات hardcoded — كل شيء من قاعدة البيانات.

> التفصيل الكامل: [`docs/05-architecture-diagram.md`](docs/05-architecture-diagram.md) · الكيانات: [`docs/04-erd.md`](docs/04-erd.md)

## 8) تعليمات التثبيت (Installation)

> ⚠️ **حالة المشروع الحالية:** المراحل 1–3 (التحليل، SRS، مخططات التصميم) مكتملة. تعليمات التشغيل أدناه هي **المعتمدة وستُفعَّل فعلياً عند اكتمال المرحلة 5 (إعداد المشروع)** — لا يُفترض عملها قبل ذلك. راجع [`docs/00-progress-table.md`](docs/00-progress-table.md) للحالة اللحظية.

**المتطلبات المسبقة:**

| الأداة | الإصدار المقترح |
|---|---|
| Node.js | ≥ 20 LTS |
| npm | ≥ 10 |
| PostgreSQL | ≥ 15 (أو عبر Docker) |
| Git | أحدث إصدار |

**خطوات التثبيت:**

```bash
# 1) استنساخ المستودع
git clone https://github.com/semi22gmil-maker/Athar.git
cd Athar

# 2) تثبيت تبعيات الخلفية
cd backend && npm install

# 3) تثبيت تبعيات الواجهة
cd ../frontend && npm install
```

## 9) إعداد متغيرات البيئة (Environment Configuration)

> **لا تُوضع أي أسرار أو بيانات اعتماد حقيقية في المستودع أبداً** — كل المفاتيح في متغيرات بيئة خارج Git.

```bash
# من الجذر
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**المتغيرات الأساسية (سيُوثَّق قيمها في `.env.example` عند المرحلة 5):**

| المتغير | الوصف | مثال (تعليمي فقط) |
|---|---|---|
| `DATABASE_URL` | اتصال PostgreSQL | `postgresql://user:pass@localhost:5432/athar` |
| `JWT_SECRET` | مفتاح توكن JWT | *(سرّي — لا يُرفع أبداً)* |
| `JWT_EXPIRES_IN` | مدة صلاحية التوكن | `15m` |
| `PORT` | منفذ الخلفية | `3000` |

## 10) تشغيل الواجهة الأمامية (Frontend)

```bash
cd frontend
npm run dev        # تشغيل بيئة التطوير — عادةً على http://localhost:5173
npm run build      # بناء نسخة الإنتاج
```

## 11) تشغيل الواجهة الخلفية (Backend)

```bash
cd backend
npm run start:dev  # تشغيل NestJS بوضع التطوير السريع — عادةً على http://localhost:3000
npm run build      # بناء نسخة الإنتاج
```

> **ملاحظة:** واجهات API تُحمى بـ JWT — راجع [`docs/07-sequence-diagrams.md`](docs/07-sequence-diagrams.md) لسير المصادقة.

## 12) تشغيل ترحيلات قاعدة البيانات (Migrations)

```bash
cd backend

# توليد ملف الترحيل بعد أي تعديل على schema.prisma
npx prisma migrate dev --name <اسم_الترحيل>

# مطابقة قاعدة البيانات بالملف في بيئة الإنتاج/الCI
npx prisma migrate deploy

# فتح Prisma Studio لاستعراض البيانات (تطوير فقط)
npx prisma studio
```

> مصدر الحقيقة للكيانات والقيود: [`docs/04-erd.md`](docs/04-erd.md) — يُحوَّل حرفياً إلى `schema.prisma` في المرحلة 7.

## 13) اختبار التطبيق (Testing)

| النوع | الأداة | متى |
|---|---|---|
| اختبار وظيفي (CRUD · بحث · إدارة مستخدمين) | **Postman** | المرحلة 10 |
| اختبار تحقق (حقول فارغة/خاطئة/مكررة) | Postman | المرحلة 10 |
| اختبار أمان (توكن بدون/منتهٍ · دور غير كافٍ) | Postman | المرحلة 10 |
| اختبار تكامل (واجهة↔خلفية↔قاعدة) | Postman + يدوي | المرحلة 10 |

```bash
# بعد إعداد ملف مجموعة Postman في المرحلة 10
# يُستورَد ملف collection ثم يُنفَّذ كل folder حسب حالاته
```

> **أدلة الاختبار** (لقطات + جدول متوقع/فعلي + الأخطاء المصحّحة) تُرفع إلى [`docs/`](docs/) في المرحلة 10 — لا يُعلَّم نجاح اختبار قبل وجود أدلة حقيقية.

## 14) مرجع توثيق الواجهات البرمجية (API Documentation)

| المورد | الحالة |
|---|---|
| ملف مجموعة **Postman** + وصف كل Endpoint (Method · Path · Body · Status Codes) | 🟡 يُعدّ في المرحلة 10 |
| توثيق تقني إضافي (الأكواد: 400/401/403/404/409) | 🟡 [`docs/07-sequence-diagrams.md`](docs/07-sequence-diagrams.md) (تدفقات حالية) |

> سيتم نشر رابط Postman Collection العام هنا فور جاهزيته.

## 15) رابط النشر (Deployment)

| البند | الحالة |
|---|---|
| Deployed application URL | ⬜ **لم يُنشر بعد** — يُضاف فور اكتمال المرحلة 12 (CI/CD والنشر على منصة معتمدة) |
| GitHub repository | ✅ https://github.com/semi22gmil-maker/Athar |

---

## هيكل المستودع (Repository Layout)

```
Athar/
├── README.md                 # هذا الملف — المتطلبات الـ15 الرسمية
├── docs/                     # كل وثائق المشروع
│   ├── 00-progress-table.md  # جدول التقدم بالـ13 مرحلة
│   ├── 01-project-proposal.md
│   ├── 02-srs-final.md       # SRS النهائي المعتمد
│   ├── 03-use-case-diagram.md
│   ├── 04-erd.md
│   ├── 05-architecture-diagram.md
│   ├── 06-activity-diagrams.md
│   ├── 07-sequence-diagrams.md
│   └── 08-ui-ux-design.md    # نظام التصميم + جرد الـ31 شاشة
├── prototype/
│   └── index.html            # النموذج الأولي التفاعلي — 18 شاشة (افتحيه في المتصفح)
├── backend/                  # NestJS (المرحلة 6+) — لم يُنشأ بعد
├── frontend/                 # React + TS (المرحلة 9+) — لم يُنشأ بعد
└── .github/workflows/        # GitHub Actions (المرحلة 12) — لم يُنشأ بعد
```

## استراتيجية الفروع (Branching Strategy)

| الفرع | الغرض |
|---|---|
| `production` | النسخة المعتمدة النهائية — لا commits مباشرة، الدمج عبر PR فقط |
| `dev` | تكامل العمل الجماعي — لا commits مباشرة عادية |
| `student/<github-username>` | فرع كل طالبة — تُنشأ من `dev` وتُدمج بـ PR مع مراجعة |

## حالة المشروع (Project Status)

| # | المرحلة | الحالة |
|---|---|---|
| 1 | التحليل والمقترح | ✅ مكتملة |
| 2 | SRS | ✅ مكتملة |
| 3 | مخططات التصميم (Use Case · ERD · Architecture · Activity · Sequence) | ✅ مكتملة (معتمدة) |
| 4 | تصميم الواجهات UI/UX + النموذج التفاعلي | 🔎 قيد المراجعة |
| 5–13 | الإعداد · Backend · قاعدة البيانات · Auth · Frontend · الاختبار · الفروع · CI/CD · التسليم | ⬜ قادمة |

> التفاصيل والمهمات والأخطاء: [`docs/00-progress-table.md`](docs/00-progress-table.md)

## قواعد ملزمة (مختصرة من الملف الرسمي)

- ❌ لا بيانات hardcoded أو وهمية — كل شيء من Backend وقاعدة البيانات.
- ❌ لا أسرار أو بيانات اعتماد حقيقية في المستودع أبداً.
- ❌ لا إدعاء نجاح اختبار أو نشر بدون أدلة حقيقية.
- ✅ كل مهمة تُكتمل بعد التنفيذ + التحقق، وكل دمج عبر PR مع مراجعة.

---

*المرجع الملزم: ملف «متطلبات المشروع النهائي لهندسة البرمجيات» — الإصدار 1.0. عند أي تعارض، الأولوية للملف الرسمي.*
