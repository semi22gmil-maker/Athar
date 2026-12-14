# Sequence Diagrams — مخططات التسلسل — نظام أثر (ATHAR)

> **المرحلة 3 من المنهجية** — الإصدار 1.0 — التاريخ: 2026-12-14
> الملف الرسمي يشترط **مخطط تسلسل على الأقل اثنين** (مثل: تسجيل الدخول + إنشاء سجل) — هنا ثلاثة تغطيها وتحتها.
> الأداة: Mermaid (يُعرض على GitHub ويُصدَّر كصور).

---

## 1) التسلسل 1: تسجيل الدخول وإصدار التوكن (UC-01) — FR-01

```mermaid
sequenceDiagram
    autonumber
    actor U as المستخدم (أي دور)
    participant FE as React Frontend<br/>features/auth
    participant CTL as AuthController<br/>Presentation
    participant SVC as AuthService<br/>Application
    participant DB as PostgreSQL<br/>via Prisma

    U->>FE: إدخال الهاتف/البريد + كلمة المرور
    FE->>CTL: POST /auth/login { identifier, password }
    CTL->>CTL: Validate DTO (class-validator)

    CTL->>SVC: login(dto)
    SVC->>DB: findUnique(user by phone/email)
    DB-->>SVC: user | null

    alt الحساب غير موجود
        SVC-->>FE: 401 { message: "بيانات الدخول غير صحيحة" }
        FE-->>U: رسالة خطأ عند الحقل + إعادة المحاولة
    else الحساب موجود لكن isActive = false
        SVC-->>FE: 403 { message: "الحساب معطّل" }
        FE-->>U: رسالة: الحساب معطّل — لا دخول
    else كلمة المرور غير مطابقة (bcrypt.compare = false)
        SVC-->>FE: 401 { message: "بيانات الدخول غير صحيحة" }
        Note over FE,U: نفس رسالة "غير صحيح" لمنع اكتشاف الحسابات (security)
    else بيانات صحيحة وحساب نشط
        SVC->>SVC: sign JWT { sub: userId, role, exp }
        SVC-->>FE: 200 { accessToken, user: { id, name, role } }
        Note over FE: يُخزَّن التوكن ويُرفق في Authorization لكل طلب لاحق
        FE-->>U: تحويل حسب الدور: أسرة/عاثر → الرئيسية<br/>جهة → لوحة الإدارة<br/>مسؤول → إدارة المستخدمين
    end

    Note over CTL,DB: أي endpoint محمي لاحقاً يمر بـ JwtAuthGuard:<br/>توكن مفقود/منتهٍ → 401 · دور غير كافٍ → 403
```

**نقاط الدفاع أمام المشرفة:**
- **رسالة موحّدة للفشل** (غير موجود + كلمة خاطئة) = منع User Enumeration.
- **الحساب المعطّل = 403 واضح** — يستوفي «block disabled accounts» من PDF.
- **التحقق من الدور يحدث في Guard على كل طلب** — لا يُخفى في الواجهة فقط.

---

## 2) التسلسل 2: إنشاء بلاغ وتأكيده (UC-02/03/04/05) — FR-03…FR-06

```mermaid
sequenceDiagram
    autonumber
    actor U as أسرة / عاثر
    participant FE as React Frontend<br/>features/reports
    participant CTL as ReportsController<br/>Presentation
    participant GRD as JwtAuthGuard<br/>Presentation
    participant SVC as ReportsService<br/>Application
    participant RULE as ReportRules<br/>Domain
    participant DB as PostgreSQL<br/>via Prisma

    U->>FE: ملء النموذج + رفع الصورة + تحديد الموقع
    FE->>CTL: POST /reports (Bearer JWT)
    GRD->>GRD: verify token → 401 إن فشل
    GRD->>CTL: user موثّق (role: FAMILY أو FINDER)
    CTL->>CTL: Validate CreateReportDto

    CTL->>SVC: create(dto, currentUser)
    SVC->>RULE: validate by type<br/>MISSING: name إلزامي · FOUND: يكفي المتاح<br/>واحد على الأقل: lat/lng أو address
    RULE-->>SVC: OK | ValidationError

    alt حقل إلزامي ناقص / غير صالح
        SVC-->>FE: 400 { errors: [field, message] }
        FE-->>U: تمييز الحقل + رسالة موضعية (FR-03)
    else البيانات صالحة
        SVC->>SVC: توليد referenceNumber في الخادم<br/>ATH-YYYY-XXXXXX (FR-06)
        SVC->>DB: BEGIN TRANSACTION
        SVC->>DB: INSERT REPORT (status=IN_SEARCH, reporterId)
        SVC->>DB: INSERT STATUS_HISTORY (previous=null, new=IN_SEARCH)
        SVC->>DB: INSERT NOTIFICATION (reporter: "تم تسجيل بلاغك")
        SVC->>DB: COMMIT
        DB-->>SVC: report مُنشأ
        SVC-->>FE: 201 { id, referenceNumber, status, ... }
        FE-->>U: شاشة النجاح U-09: «تم إرسال البلاغ بنجاح»<br/>+ الرقم المرجعي + روابط المتابعة
    end

    Note over SVC,DB: لا رقم مرجعي ولا سجل قبل التأكيد النهائي<br/>الصور تُرفع عبر Endpoint منفصل ثم يُحفظ رابطها في photoUrl
```

## 3) التسلسل 3: تحديث الحالة مع السجل والتنبيه (UC-10) — FR-12

```mermaid
sequenceDiagram
    autonumber
    actor AU as الجهة المختصة (AUTHORITY)
    participant FE as React Frontend<br/>features/admin
    participant CTL as ReportsController<br/>Presentation
    participant GRD as JwtAuthGuard + RolesGuard<br/>Presentation
    participant SVC as ReportsService<br/>Application
    participant RULE as StatusMachine<br/>Domain
    participant DB as PostgreSQL<br/>via Prisma
    actor OWN as صاحب البلاغ (أسرة/عاثر)

    AU->>FE: فتح تفاصيل البلاغ → اختيار «مغلق» + ملاحظة
    FE->>CTL: PATCH /reports/:id/status { status, note } (Bearer JWT)
    GRD->>GRD: verify token + role == AUTHORITY
    alt دور غير كافٍ (مثلاً FAMILY)
        GRD-->>FE: 403 Forbidden
        FE-->>AU: (أو المستخدم) — رفض بدون كشف بيانات
    end
    GRD->>CTL: موثّق كجهة مختصة
    CTL->>CTL: Validate StatusUpdateDto

    CTL->>SVC: updateStatus(reportId, dto, actor)
    SVC->>RULE: canTransition(current → new, note)
    RULE->>RULE: ضمن الحالات الثلاث فقط؟ (C-02)<br/>هل الإغلاق يحمل سبباً؟

    alt انتقال غير صالح أو إغلاق بلا سبب
        RULE-->>SVC: Reject(reason)
        SVC-->>FE: 400 { message: "سبب الإغلاق مطلوب" }
    else انتقال صالح
        SVC->>DB: BEGIN TRANSACTION
        SVC->>DB: UPDATE REPORT.status (+ closedAt إن CLOSED)
        SVC->>DB: INSERT STATUS_HISTORY (prev, new, note, actor, now)
        SVC->>DB: INSERT NOTIFICATION (owner, STATUS_CHANGED)
        SVC->>DB: COMMIT
        SVC-->>FE: 200 { status, closedAt }
        FE-->>AU: تحديث الواجهة من الاستجابة
        Note over DB,OWN: صاحب البلاغ يرى فوراً في تفاصيله U-10:<br/>الحالة الجديدة + سجل زمني جديد + تنبيه FR-07/FR-15<br/>السجل يبقى بعد الإغلاق (NFR-05)
    end
```

## 4) جدول تغطية المتطلبات (PDF يشترط ≥ 2 — هنا 3)

| # | المخطط | المتطلب | يوضّح أيضاً |
|---|---|---|---|
| 1 | تسجيل الدخول | FR-01 | 401/403 · حساب معطّل · hashing · JWT · منع اكتشاف الحسابات |
| 2 | إنشاء بلاغ | FR-03…FR-06 | DTO validation · transaction · توليد المرجع في الخادم · لا سجل قبل التأكيد |
| 3 | تحديث الحالة | FR-12، FR-17 | RBAC في Backend · آلة الحالات · سجل دائم · تنبيه فوري |

## 5) ملاحظات تنفيذية للمرحلة 6 (Backend)

- كل مخطط يقابل كوداً حقيقياً لاحقاً: `AuthController.login` · `ReportsController.create` · `ReportsController.updateStatus`.
- أكواد الأخطاء تُوحَّد في `common/`: `400` تحقق · `401` مصادقة · `403` صلاحية · `404` غير موجود · `409` تعارض — **بدون تفاصيل داخلية في الرسائل**.
- المعاملات (Transaction) عند الإنشاء وتحديث الحالة تمنع حالة نصف محفوظة (Atomicity).
