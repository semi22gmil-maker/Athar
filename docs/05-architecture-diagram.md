# Architecture Diagram — المعمارية — نظام أثر (ATHAR)

> **المرحلة 3 من المنهجية** — الإصدار 1.0 — التاريخ: 2026-12-14
> مبني على: `docs/02-srs-final.md` §12 + قواعد المعمارية في الملف الرسمي (طبقات Backend الأربع + Feature-Based للواجهة).

---

## 1) المخطط العام (System Architecture)

```mermaid
flowchart TB

    subgraph CLIENT["العميل — React + TypeScript (Vite) — Feature-Based"]
        direction LR
        F1["auth/"]
        F2["reports/"]
        F3["maps/"]
        F4["messages/"]
        F5["notifications/"]
        F6["dashboard/"]
        F7["admin/"]
        SHARED["shared/: i18n (AR-RTL / EN-LTR) · types · api client · hooks"]
        F1 --- F2 --- F3 --- F4 --- F5 --- F6 --- F7 --- SHARED
    end

    subgraph GW["طبقة النقل — RESTful over HTTPS"]
        API["API Endpoints<br/>JSON + DTO Validation<br/>Bearer JWT"]
    end

    subgraph SERVER["الخلفية — NestJS — طبقات الأربع (إلزامية)"]
        direction TB
        P["Presentation<br/>Controllers · Guards (JWT/RBAC) · DTO Pipes"]
        A["Application<br/>Services / Use-Cases · إحداث تنبيهات ومطابقات"]
        D["Domain<br/>Entities · قواعد العمل: آلة الحالات الثلاث · تحقق الخصوصية"]
        I["Infrastructure<br/>Repositories (Prisma) · File Storage · External Adapters"]
        P --> A --> D --> I
    end

    subgraph DATA["البيانات"]
        PG[("PostgreSQL<br/>Prisma Migrations")]
        FILES[("تخزين الصور<br/>محلي التطوير / سحابي الإنتاج")]
    end

    subgraph EXT["خدمات خارجية"]
        OSM["Leaflet + OpenStreetMap<br/>(DEP-01 — خرائط)"]
        SMS["بوابة SMS — OTP<br/>(DEP-02 — V1.0 فقط)"]
    end

    subgraph OPS["الأتمتة والنشر"]
        CI["GitHub Actions CI/CD<br/>PR→dev · merge dev · PR→production · deploy"]
        HOST["منصة الاستضافة المعتمدة<br/>(DEP-03 — تُقرر في المرحلة 12)"]
    end

    CLIENT -->|"REST/JSON + JWT"| API
    API --> P
    I --> PG
    I --> FILES
    CLIENT -.->|"طبقات الخرائط"| OSM
    A -.->|"V1.0 فقط"| SMS
    CI -->|"build · test · deploy"| HOST
    HOST -->|"يستضيف"| CLIENT
    HOST -->|"يستضيف"| SERVER
    HOST -->|"يربط"| PG
```

## 2) طبقات Backend — الالتزام بالقواعد الرسمية

| الطبقة | المحتوى | ما يُمنع فيها | المتطلب الرسمي |
|---|---|---|---|
| **Presentation** | Controllers + Routes + Guards (JWT, RBAC) + DTO Validation Pipes | أي منطق أعمال — لا يتجاوز استدعاء Service | Architecture rules: «no business logic in Controllers» |
| **Application** | Services / Use-Cases · تنسيق العمليات · إحداث Notifications و MatchSuggestions | الوصول المباشر لـ SQL — يمرّ عبر Repository | Separation of concerns |
| **Domain** | كيانات وقواعد: آلة الحالات الثلاث، شروط الإغلاق، قواعد الخصوصية، حساب تشابه المطابقة | الاعتماد على Framework أو قاعدة بيانات | Business rules قابلة للاختبار |
| **Infrastructure** | Prisma Repository implementations · تخزين الملفات · Adapters للخدمات الخارجية | قرارات منطق العمل | قابلية استبدال التنفيذ |

**قاعدة@Module:** موديول واحد لكل مسؤولية — `auth`, `users`, `reports`, `matches`, `messages`, `notifications`, `dashboard`, `common`.

## 3) بنية الواجهة الأمامية (Feature-Based — إلزامية في PDF)

```
src/
├── app/                    # التهيئة العامة: Router, Providers, i18n
├── features/
│   ├── auth/               # pages · components · services · hooks · types
│   ├── reports/            # (إنشاء/قوائم/تفاصيل/بحث) — نفس البنية لكل ميزة
│   ├── maps/
│   ├── messages/
│   ├── notifications/
│   ├── dashboard/
│   └── admin/              # إدارة المستخدمين والأدوار
└── shared/
    ├── i18n/               # AR (RTL) + EN (LTR) — NFR-09
    ├── api/                # axios client + معالجة 401/403
    ├── types/              # مطابقة DTOs — لا منطق أعمال
    └── ui/                 # مكوّنات عرض مشتركة
```

**قواعد:** لا منطق أعمال في Frontend (التحقق النهائي في Backend) · حماية المسارات في Frontend تجميلي **وإجبار RBAC في Backend** (شرط صريح في PDF) · كل نصوص الواجهة عبر i18n بلا نصوص ثابتة (NFR-09).

## 4) تدفق طلب نموذجي (Request Lifecycle) — مثال: تحديث حالة بلاغ

1. **الواجهة** ترسل `PATCH /reports/:id/status` مع `Authorization: Bearer <JWT>` و body مُتحقق منه (DTO).
2. **Guard** في Presentation يتحقق من التوكن (صلاحية + انتهاء) — فشل → `401`.
3. **RBAC Guard** يتحقق أن الدور = AUTHORITY — فشل → `403`.
4. **DTO Pipe** يتحقق من صحة المدخلات — فشل → `400` برسائل واضحة.
5. **ReportService** (Application) يستدعي Domain: التحقق من الانتقال بين الحالات الثلاث + إلزامية ملاحظة الإغلاق.
6. **Domain** يقرّر: مقبول → يستمر؛ مرفوض → استثناء بمعلومية قابلة للعرض (لا تسريب تفاصيل داخلية).
7. **Infrastructure (Prisma)** ينفّذ في معاملة واحدة: تحديث REPORT + إدراج STATUS_HISTORY + إنشاء NOTIFICATION لصاحب البلاغ.
8. **الاستجابة** `200` بالحالة الجديدة — والواجهة تعرض النتيجة من الاستجابة لا بقيم مخزّنة محلياً (لا hardcoded data).

## 5) الأتمتة والنشر (CI/CD — المرحلة 12)

| الحدث | إجراء GitHub Actions |
|---|---|
| PR ← `dev` | Install · Type-check · Lint · Build · اختبارات |
| Push/Merge → `dev` | التحقق من تكامل الأعضاء بعد الدمج |
| PR ← `production` | فحص كandidate الإصدار كاملاً |
| Push/Merge → `production` | Build + Deploy للمنصة المعتمدة + تحديث URL |

**الأسرار:** كل `.env` خارج Git + `.env.example` مرفق + أسرار النشر في GitHub Secrets (لا API keys في المستودع — قاعدة رسمية).

## 6) التتبع

| عنصر | PDF الرسمي | SRS |
|---|---|---|
| طبقات Backend الأربع | Architecture rules — إلزامي | §12 |
| Feature-Based للواجهة | Frontend structure — إلزامي | §12 |
| RBAC في Backend | «frontend route protection ≠ backend authorization» | FR-17، FR-18 |
| RESTful + DTO + أكواد حالة | API design rules | §12 |
| GitHub Actions بأربع مراحل | CI/CD workflow — إلزامي | §12 |
| PostgreSQL + Prisma + Migrations | DB rules — إلزامي | §12 |
