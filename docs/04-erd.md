# ERD — مخطط الكيانات والعلاقات — نظام أثر (ATHAR)

> **المرحلة 3 من المنهجية** — الإصدار 1.0 — التاريخ: 2026-12-14
> مبني على: `docs/02-srs-final.md` (FR-01…FR-19 + القسم 12: الكيانات) + قواعد العمل في SRS §11.
> هذا المخطط هو **مصدر الحقيقة** لمخطط Prisma في المرحلة 7 — أي تعديل عليه يمرّ بتحديث هذا الملف أولاً.

---

## 1) المخطط البياني

```mermaid
erDiagram

    USER ||--o{ REPORT : "creates"
    USER ||--o{ STATUS_HISTORY : "changes"
    REPORT ||--|{ STATUS_HISTORY : "has"
    USER ||--o{ MESSAGE : "sends"
    REPORT ||--o{ MESSAGE : "carries"
    USER ||--o{ NOTIFICATION : "receives"
    REPORT ||--o{ NOTIFICATION : "refers_to"
    REPORT ||--o{ MATCH_SUGGESTION : "as_report_A"
    REPORT ||--o{ MATCH_SUGGESTION : "as_report_B"
    USER ||--o{ MATCH_SUGGESTION : "reviews"

    USER {
        uuid id PK
        string fullName "الاسم الكامل"
        string email UK "بريد فريد — nullable"
        string phone UK "هاتف فريد — لتسجيل الدخول"
        string passwordHash "bcrypt — لا يُرجَع أبداً"
        string role "FAMILY|FINDER|AUTHORITY|ADMIN"
        bool isActive "تفعيل/تعطيل FR-18"
        datetime createdAt
        datetime updatedAt
    }

    REPORT {
        uuid id PK
        string referenceNumber UK "الرقم المرجعي ATH-xxxx"
        string type "MISSING|FOUND"
        string status "IN_SEARCH|FOUND|CLOSED"
        string personName "إلزامي للفقدان — اختياري للعثور"
        string gender "MALE|FEMALE|UNKNOWN"
        int age "nullable"
        text description "الوصف"
        text clothing "الملابس"
        text marks "العلامات المميزة"
        string photoUrl "صورة واحدة على الأقل — MVP-06"
        float latitude "nullable — موقع الخريطة"
        float longitude "nullable — موقع الخريطة"
        string address "عنوان يدوي — بديل الخريطة"
        string contactPhone "تواصل المُبلِّغ — لا يُعرض للعامة"
        string contactEmail "nullable"
        uuid reporterId FK "صاحب البلاغ"
        datetime closedAt "nullable — عند الإغلاق"
        datetime deletedAt "soft delete — لا حذف فيزيائي"
        datetime createdAt
        datetime updatedAt
    }

    STATUS_HISTORY {
        uuid id PK
        uuid reportId FK
        string previousStatus "nullable — الحالة السابقة"
        string newStatus "الحالة الجديدة"
        text note "إلزامية عند الإغلاق"
        uuid changedById FK "الفاعل"
        datetime createdAt "لا يُحذف حتى بعد الإغلاق"
    }

    MESSAGE {
        uuid id PK
        uuid reportId FK "محادثة مرتبطة بالبلاغ"
        uuid senderId FK
        text body "نص الرسالة"
        datetime readAt "nullable"
        datetime createdAt
    }

    NOTIFICATION {
        uuid id PK
        uuid userId FK "المستلم"
        uuid reportId FK "nullable — سياق التنبيه"
        string type "REPORT_CREATED|STATUS_CHANGED|NEW_MESSAGE|NEW_MATCH"
        string content "نص التنبيه"
        bool isRead
        datetime createdAt
    }

    MATCH_SUGGESTION {
        uuid id PK
        uuid reportAId FK "بلاغ أ smaller id"
        uuid reportBId FK "بلاغ ب larger id"
        float similarityScore "درجة التشابه"
        text reason "الأسباب: عمر/جنس/وصف/ملابس/موقع"
        string status "PENDING|CONFIRMED|DISMISSED"
        uuid reviewedById FK "nullable — الجهة المختصة"
        text reviewNote "ملاحظة القرار"
        datetime reviewedAt "nullable"
        datetime createdAt
    }
```

---

## 2) وصف الكيانات وربطها بالمتطلبات

| الكيان | سبب وجوده | المتطلبات | ملاحظات خصوصية |
|---|---|---|---|
| **USER** | حسابات الأدوار الأربعة + الدخول + التفعيل/التعطيل | FR-01، FR-18 | `passwordHash` لا يُرجَع في أي API أبداً؛ `isActive=false` يمنع الدخول فوراً |
| **REPORT** | قلب النظام — بلاغ واحد برقم مرجعي يربط كل شيء | FR-02…FR-11 | بيانات التواصل والموقع الدقيق: لصاحب البلاغ والجهة فقط (NFR-04) |
| **STATUS_HISTORY** | سجل زمني غير قابل للحذف لكل تغيير حالة | FR-12، NFR-05 | الإغلاق لا يحذف السجل — قاعدة عمل عامة 4 في SRS §11 |
| **MESSAGE** | تواصل داخل سياق البلاغ | FR-14 | رسالة لا تغيّر حالة البلاغ (قاعدة 3، SRS §11) |
| **NOTIFICATION** | تنبيهات داخل المنصة مع رابط سياق | FR-15 | كل تنبيه يقود إلى بلاغه/محادثته الصحيحة |
| **MATCH_SUGGESTION** | اقتراح تشابه بين بلاغين — للمراجعة البشرية فقط | FR-13 | `status` يبدأ PENDING؛ لا يغيّر حالة أي بلاغ إطلاقاً |

## 3) القواعد والقيود (Constraints)

### 3.1 قيود التكامل (Integrity)

| القيود | النوع | التفصيل |
|---|---|---|
| `USER.phone` | UNIQUE NOT NULL | معرّف الدخول الأساسي (FR-01) |
| `USER.email` | UNIQUE | فريد عند الوجود — nullable لأن بعض المستخدمين بلا بريد |
| `REPORT.referenceNumber` | UNIQUE NOT NULL | الصيغة المقترحة: `ATH-YYYY-XXXXXX` — يُولَّد عند التأكيد فقط (FR-06) |
| `REPORT.reporterId` | FK → USER، ON DELETE RESTRICT | لا حذف مستخدم له بلاغات؛ التعطيل يكفي (FR-18) |
| `REPORT.type` | CHECK ∈ {MISSING, FOUND} | يُفرض من الـ Enum في Prisma |
| `REPORT.status` | CHECK ∈ {IN_SEARCH, FOUND, CLOSED} | الحالات الثلاث فقط (C-02) |
| `STATUS_HISTORY.reportId` | FK → REPORT، ON DELETE RESTRICT | سجل لا يُحذف |
| `STATUS_HISTORY.previousStatus` | NULLABLE | القيمة الأولى عند إنشاء البلاغ (الحالة تالية: «قيد البحث») |
| `MATCH_SUGGESTION.(reportAId, reportBId)` | UNIQUE + قاعدة `A < B` | تمنع تكرار الاقتراح نفسه بترتيبين |
| `MATCH_SUGGESTION.status` | CHECK ∈ {PENDING, CONFIRMED, DISMISSED} | قرار بشري موثّق (FR-13) |
| `NOTIFICATION.reportId` | FK → REPORT، ON DELETE SET NULL | حذف بلاغ (نادراً/soft) لا يمحو إشعاراته |
| `REPORT.(latitude, longitude)` أو `address` | قاعدة تحقق على مستوى الخدمة | واحد على الأقل ممتلئ (FR-05) |
| `REPORT.personName` | قاعدة تحقق على مستوى الخدمة | إلزامي لـ MISSING، اختياري لـ FOUND (FR-03 مقابل FR-04) |

### 3.2 قواعد الحذف (Delete Policy) — متوافقة مع PDF وSRS

| الكيان | السياسة | المبرر |
|---|---|---|
| REPORT | **Soft Delete** عبر `deletedAt` | PDF يتطلب عملية حذف في CRUD، وSRS يتطلب بقاء السجل بعد الإغلاق (قاعدة 4) — الحذف المنطقي يوفّق بينهما: يستجيب للـ API ويبقي التاريخ |
| USER | **تعطيل فقط** (`isActive=false`) — لا حذف | FR-18 نصّاً: تفعيل/تعطيل؛ الحذف الفعلي يُرفض بـ RESTRICT لوجود بلاغات |
| STATUS_HISTORY / MESSAGE / MATCH_SUGGESTION | لا حذف (RESTRICT) | NFR-05: سجل كامل 100% |

### 3.3 فهارس الأداء (Indexes) — لدعم NFR-02 (بحث ≤ ثانيتين على 1,000 بلاغ)

| الفهرس | الأعمدة | يخدم |
|---|---|---|
| فهرس فريد | `REPORT.referenceNumber` | البحث بالرقم المرجعي (FR-09) |
| فهرس مركّب | `REPORT(status, type)` | القوائم والتصفية (FR-08/09) + إحصاءات Dashboard (FR-19) |
| فهرس | `REPORT(reporterId, createdAt)` | بلاغات صاحب البلاغ (FR-07) |
| فهرس | `STATUS_HISTORY(reportId, createdAt)` | سجل الحالة التتابعي (FR-12) |
| فهرس | `NOTIFICATION(userId, isRead)` | التنبيهات غير المقروءة (FR-15) |
| فهرس | `MATCH_SUGGESTION(status)` | اقتراحات بانتظار المراجعة (FR-13) |
| فهرس نصّي GIN | `REPORT(personName)` + `description` | البحث بالاسم والوصف (FR-09) — `pg_trgm` في المرحلة 7 |

## 4) قرارات تصميمية (Design Decisions) — للمناقشة مع المشرفة

1. **الرقم المرجعي يُولَّد في الخادم وقت التأكيد فقط** — لا توليد في الواجهة (يمنع التخمين والتلاعب) (FR-06).
2. **بيانات التواصل داخل REPORT لا في USER** — لأن بيانات تواصل البلاغ قد تختلف عن حساب المُبلِّغ، وهي محمية بخصوصية البلاغ لا بخصوصية الحساب (NFR-04).
3. **الصورة `photoUrl` في REPORT** — MVP-06 يتطلب صورة واحدة على الأقل؛ جدول منفصل للصور متعدد يتاح لاحقاً دون كسر المخطط (التقاء بسيط = إضافة جدول يُربط بـ REPORT).
4. **MatchSuggestion بلاغان اثنان بالضبط** — لا جدول أزواج متعدد؛ يبسّط المراجعة ويمنع الازدواج.
5. **لا كيان للـ OTP** — خارج MVP (DEP-02)؛ يُضاف لاحقاً كـ `OTP_CODE` عند اعتماد SMS.
6. **Soft Delete للبلاغ** — التوفيق بين شرط PDF (حذف) وشرط SRS (حفظ السجل).

## 5) التتبع

| من المخطط | إلى SRS | إلى PDF الرسمي |
|---|---|---|
| USER | FR-01، FR-18 | User Management + Auth (hashing, disabled accounts) |
| REPORT | FR-02…FR-11 | Business CRUD (Create/Read/Update/Search) |
| STATUS_HISTORY | FR-12، NFR-05 | Business rules + Error handling/Audit trail |
| MESSAGE، NOTIFICATION | FR-14، FR-15 | Communication requirements |
| MATCH_SUGGESTION | FR-13 | Business rules (no auto-decision) |
| الفهارس والقيود | NFR-02، NFR-04 | Performance + privacy في الـ APIs |

> **المرحلة 7 (قاعدة البيانات):** تحوِّل هذا المخطط حرفياً إلى `schema.prisma` ثم `prisma migrate` — بنفس الأسماء والقيود.
