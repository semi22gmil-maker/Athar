import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Link,
  Route,
  Switch,
  Router as WouterRouter,
  useLocation,
  useParams,
} from "wouter";
import {
  setAuthTokenGetter,
  useHealthCheck,
  useGetCurrentUser,
  useLogin,
  useRegisterReporter,
  useListPublicReports,
  useGetPublicReport,
  useListMyReports,
  useGetReport,
  useCreateReport,
  useUpdateReport,
  useArchiveReport,
  useChangeReportStatus,
  useSetReportUrgency,
  useListSightings,
  useCreateSighting,
  useListReportMessages,
  useSendReportMessage,
  useRequestUploadUrl,
  useAddReportPhoto,
  useListReports,
  useGetAuthorityDashboard,
  useListMatches,
  useRecalculateMatches,
  useDecideMatch,
  useGetAdminDashboard,
  useListUsers,
  useGetUser,
  useCreateUser,
  useUpdateUser,
  useSetUserStatus,
  useArchiveUser,
  useUpdateProfile,
  useChangePassword,
  useListNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  getGetCurrentUserQueryKey,
  getListMyReportsQueryKey,
  getListReportMessagesQueryKey,
  getListSightingsQueryKey,
  getGetUserQueryKey,
} from "@workspace/api-client-react";
import type {
  ReportInput,
  Report,
  PublicReport,
  User,
  Match,
} from "@workspace/api-client-react";
import {
  Search,
  ShieldCheck,
  HeartHandshake,
  MapPin,
  UserRound,
  FilePlus2,
  Menu,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CircleCheck,
  CircleX,
  Bell,
  LogOut,
  Filter,
  Plus,
  Printer,
  MessageCircle,
  Check,
  Shield,
  Users,
  FileSearch,
  Archive,
  RefreshCw,
  KeyRound,
  Siren,
  X,
  ClipboardList,
  Send,
  Pencil,
} from "lucide-react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIconUrl from "leaflet/dist/images/marker-icon.png";
import markerShadowUrl from "leaflet/dist/images/marker-shadow.png";

const queryClient = new QueryClient();
const tokenKey = "athar_jwt";
setAuthTokenGetter(() => localStorage.getItem(tokenKey));
const governorates = [
  "أبين",
  "عدن",
  "البيضاء",
  "الجوف",
  "الحديدة",
  "المحويت",
  "أمانة العاصمة",
  "عمران",
  "ذمار",
  "ريمة",
  "شبوة",
  "صعدة",
  "صنعاء",
  "تعز",
  "لحج",
  "مأرب",
  "حضرموت",
  "المهرة",
];
const phoneValid = (v: string) => /^\+967(70|71|73|77|78)\d{7}$/.test(v);
const fmtDate = (v?: string | null) =>
  v
    ? new Intl.DateTimeFormat("ar-YE", { dateStyle: "medium" }).format(
        new Date(v),
      )
    : "غير محدد";
const statusText: Record<string, string> = {
  PENDING_REVIEW: "بانتظار المراجعة",
  SEARCHING: "جارٍ البحث",
  FOUND: "تم العثور",
  REJECTED: "غير مقبول",
  CLOSED: "مغلق",
  CONFIRMED: "تم التأكيد",
  DISMISSED: "مرفوض",
};
function Status({ value }: { value: string }) {
  const cls =
    value === "FOUND" || value === "CONFIRMED"
      ? "found"
      : value === "SEARCHING"
        ? "searching"
        : value === "REJECTED" || value === "DISMISSED"
          ? "rejected"
          : value === "CLOSED"
            ? "closed"
            : "pending";
  const Icon =
    value === "FOUND" || value === "CONFIRMED"
      ? CircleCheck
      : value === "REJECTED" || value === "DISMISSED"
        ? CircleX
        : value === "CLOSED"
          ? Archive
          : value === "SEARCHING"
            ? Search
            : Clock3;
  return (
    <span className={`status ${cls}`}>
      <Icon aria-hidden="true" />
      {statusText[value] || value}
    </span>
  );
}
function Busy({ label = "جارٍ تحميل المعلومات" }: { label?: string }) {
  return (
    <div className="card" aria-live="polite">
      <div className="skeleton" />
      <p className="sub">{label}</p>
    </div>
  );
}
function Failure({ retry }: { retry: () => void }) {
  return (
    <div className="alert error" role="alert">
      تعذر تحميل المعلومات. تحقق من الاتصال ثم حاول مجدداً{" "}
      <button className="btn small" onClick={retry}>
        إعادة المحاولة
      </button>
    </div>
  );
}
function Empty({
  title = "لا توجد نتائج",
  body = "ستظهر المعلومات هنا عند توفرها",
  icon: Icon = FileSearch,
}: {
  title?: string;
  body?: string;
  icon?: any;
}) {
  return (
    <div className="card empty">
      <Icon size={30} />
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}
function Field({
  label,
  children,
  wide = false,
  hint,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
  hint?: string;
}) {
  return (
    <div className={`field ${wide ? "wide" : ""}`}>
      <label>{label}</label>
      {children}
      {hint && <small>{hint}</small>}
    </div>
  );
}
function Shell({ children }: { children: ReactNode }) {
  const [path] = useLocation();
  const { data: user } = useGetCurrentUser({ query: { retry: false } });
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = user?.role;
  const nav = [
    ["/", "الرئيسية"],
    ["/reports", "بلاغات البحث"],
    ...(role === "REPORTER"
      ? ([
          ["/report/new", "تقديم بلاغ"],
          ["/my-reports", "بلاغاتي"],
          ["/notifications", "الإشعارات"],
          ["/profile", "حسابي"],
        ] as string[][])
      : role === "AUTHORITY"
        ? ([
            ["/report/new", "تقديم بلاغ"],
            ["/notifications", "الإشعارات"],
            ["/profile", "حسابي"],
          ] as string[][])
        : role === "ADMIN"
          ? ([
              ["/notifications", "الإشعارات"],
              ["/profile", "حسابي"],
            ] as string[][])
          : []),
  ];
  if (role === "AUTHORITY")
    nav.push(
      ["/authority", "لوحة الجهة"],
      ["/authority/reports", "إدارة البلاغات"],
      ["/authority/matches", "المطابقات"],
      ["/authority/map", "الخريطة"],
      ["/authority/messages", "الرسائل"],
    );
  if (role === "ADMIN")
    nav.push(
      ["/admin", "الإدارة"],
      ["/admin/users", "المستخدمون"],
      ["/admin/permissions", "الصلاحيات"],
    );
  return (
    <>
      <header className="topbar">
        <div className="topinner">
          <Link href="/" className="brand">
            <span className="mark">أ</span>
            <span>
              أثَر<small>منصة البلاغات الإنسانية</small>
            </span>
          </Link>
          <button
            className="iconbtn"
            aria-label="القائمة"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu size={21} />
          </button>
          <nav className={`navlinks ${mobileOpen ? "open" : ""}`}>
            {nav.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={path === href ? "active" : ""}
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="authnav">
            {user ? (
              <>
                <span className="sub" style={{ fontSize: 13 }}>
                  {user.fullName.split(" ")[0]}
                </span>
                <button
                  className="iconbtn"
                  title="تسجيل الخروج"
                  onClick={() => {
                    localStorage.removeItem(tokenKey);
                    queryClient.clear();
                    location.assign("/");
                  }}
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn small">
                  دخول
                </Link>
                <Link href="/register" className="btn primary small">
                  إنشاء حساب
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <div className="footerinner">
          <div>
            <strong>أثَر | ATHAR</strong>
            <div>معاً نبحث، وبأمانة نحفظ الأثر.</div>
          </div>
          <div>
            خصوصية المبلّغين أولوية: بيانات التواصل لا تظهر في البلاغات العامة.
          </div>
          <div>خدمة إنسانية لليمن</div>
        </div>
      </footer>
    </>
  );
}
function PublicHome() {
  const { data: health } = useHealthCheck();
  const {
    data: page,
    isLoading,
    error,
    refetch,
  } = useListPublicReports({ page: 1, pageSize: 3 });
  return (
    <div className="page">
      <section className="hero">
        <div>
          <div className="eyebrow">أثَر · منصة إنسانية موثوقة</div>
          <h1>
            حين يغيب أحدهم،
            <br />
            لا تبحث الأسرة وحدها.
          </h1>
          <p>
            مساحة آمنة لتسجيل البلاغات والعثور على المفقودين. نشارك المعلومات
            الضرورية للبحث فقط، ونحفظ بيانات التواصل بسرية.
          </p>
          <div className="toolbar" style={{ marginTop: 23 }}>
            <Link
              href="/reports"
              className="btn"
              style={{ background: "white", color: "#0f2942" }}
            >
              <Search size={17} /> تصفح البلاغات
            </Link>
            <Link href="/report/new" className="btn teal">
              <FilePlus2 size={17} /> ابدأ بلاغاً
            </Link>
          </div>
        </div>
        <div className="heroart" aria-hidden="true">
          <div className="orbit">
            <span className="orb-dot a" />
            <span className="orb-dot b" />
            <div className="orbitcore">
              <HeartHandshake size={45} />
            </div>
          </div>
        </div>
      </section>
      <div className="privacy" style={{ marginTop: 18 }}>
        <LockKeyhole
          size={16}
          style={{ verticalAlign: "middle", marginLeft: 7 }}
        />{" "}
        لا نعرض رقم هاتف المبلّغ أو اسمه في صفحات البحث العامة. تتم المراجعة قبل
        النشر.
      </div>
      <section className="sectionhead">
        <div>
          <h2>كيف يساعدك أثَر؟</h2>
          <p className="sub">خطوات واضحة، ومعلومات تصل لمن يستطيع المساعدة.</p>
        </div>
        <span className="tag info">
          <ShieldCheck size={15} /> اتصال المنصة{" "}
          {health?.status === "ok" ? "متاح" : health?.status || "جارٍ التحقق"}
        </span>
      </section>
      <div className="grid">
        <article className="card feature">
          <div className="featureicon">
            <FilePlus2 />
          </div>
          <div>
            <h3>قدّم بلاغاً آمناً</h3>
            <p>أدخل وصفاً مفيداً ومكاناً واضحاً، وسنتعامل مع التفاصيل بحساسية.</p>
          </div>
        </article>
        <article className="card feature">
          <div className="featureicon">
            <FileSearch />
          </div>
          <div>
            <h3>ابحث في البلاغات</h3>
            <p>تصفّح البلاغات المنشورة بعد اعتمادها من الجهات المختصة.</p>
          </div>
        </article>
        <article className="card feature">
          <div className="featureicon">
            <HeartHandshake />
          </div>
          <div>
            <h3>أرسل معلومة موثوقة</h3>
            <p>شارك ما تعرفه عبر القنوات الآمنة دون نشر بيانات شخصية.</p>
          </div>
        </article>
      </div>
      <div className="sectionhead">
        <div>
          <h2>أحدث البلاغات المعتمدة</h2>
          <p className="sub">يعرض هذا القسم المعلومات العامة فقط.</p>
        </div>
        <Link className="btn small" href="/reports">
          كل البلاغات <ChevronLeft size={16} />
        </Link>
      </div>
      {isLoading ? (
        <div className="grid">
          <div className="card reportcard skeleton" />
          <div className="card reportcard skeleton" />
          <div className="card reportcard skeleton" />
        </div>
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : page?.items?.length ? (
        <div className="grid">
          {page.items.map((r) => (
            <PublicCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <Empty
          title="لا توجد بلاغات منشورة حالياً"
          body="عند اعتماد بلاغات جديدة ستظهر هنا."
        />
      )}
    </div>
  );
}
function PublicCard({ r }: { r: PublicReport }) {
  return (
    <Link href={`/reports/${r.id}`} className="card reportcard">
      <div className="photo">
        {r.photos?.[0]?.fileUrl ? (
          <img
            src={
              r.photos[0].fileUrl.startsWith("/objects/")
                ? `/api/storage${r.photos[0].fileUrl}`
                : r.photos[0].fileUrl
            }
            alt="صورة مرتبطة بالبلاغ"
          />
        ) : (
          <UserRound size={42} />
        )}
      </div>
      <div className="reportbody">
        <span className="tag">
          <span className="badge-dot" />
          {r.reportType === "MISSING" ? "مفقود" : "شخص عُثر عليه"}
        </span>
        <h3>{r.personName}</h3>
        <div className="sub">
          {r.governorate} · {r.age ?? "العمر غير محدد"} سنة
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 13,
          }}
        >
          <Status value={r.status} />
          <span className="sub" style={{ fontSize: 12 }}>
            {r.referenceCode}
          </span>
        </div>
      </div>
    </Link>
  );
}
function PublicReports() {
  const [search, setSearch] = useState("");
  const [gov, setGov] = useState("");
  const [kind, setKind] = useState("");
  const params = useMemo(
    () => ({
      page: 1,
      pageSize: 24,
      ...(search ? { search } : {}),
      ...(gov ? { governorate: gov } : {}),
      ...(kind ? { type: kind as any } : {}),
    }),
    [search, gov, kind],
  );
  const { data, isLoading, error, refetch } = useListPublicReports(params);
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">بحث عام</div>
          <h1 className="title">بلاغات البحث</h1>
          <p className="sub">
            بلاغات معتمدة فقط. معلومات المبلّغ ووسائل التواصل غير معروضة.
          </p>
        </div>
      </div>
      <div className="card toolbar">
        <input
          className="searchbox"
          aria-label="ابحث بالاسم أو الوصف"
          placeholder="ابحث بالاسم أو الوصف"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="searchbox"
          aria-label="المحافظة"
          value={gov}
          onChange={(e) => setGov(e.target.value)}
        >
          <option value="">كل المحافظات</option>
          {governorates.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <select
          className="searchbox"
          aria-label="نوع البلاغ"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="">كل الأنواع</option>
          <option value="MISSING">مفقود</option>
          <option value="FOUND_PERSON">شخص عُثر عليه</option>
        </select>
        <span className="tag">
          <Filter size={14} />
          {data?.total ?? 0} بلاغ
        </span>
      </div>
      {isLoading ? (
        <div className="grid" style={{ marginTop: 16 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="card reportcard skeleton" />
          ))}
        </div>
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : data?.items?.length ? (
        <div className="grid" style={{ marginTop: 16 }}>
          {data.items.map((r) => (
            <PublicCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <Empty
          title="لم نعثر على بلاغات مطابقة"
          body="جرّب تغيير كلمة البحث أو المحافظة."
        />
      )}
    </div>
  );
}
function PublicDetail() {
  const { id = "" } = useParams();
  const {
    data: r,
    isLoading,
    error,
    refetch,
  } = useGetPublicReport(id, {
    query: { queryKey: ["/api/public/reports", id], enabled: !!id },
  });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error || !r)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  return (
    <div className="page">
      <Link href="/reports" className="btn small no-print">
        <ChevronRight size={16} /> العودة للبلاغات
      </Link>
      <div className="split" style={{ marginTop: 18 }}>
        <section className="card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <span className="tag">
                {r.reportType === "MISSING"
                  ? "بلاغ عن مفقود"
                  : "بلاغ عن شخص عُثر عليه"}
              </span>
              <h1 className="title" style={{ marginTop: 10 }}>
                {r.personName}
              </h1>
            </div>
            <Status value={r.status} />
          </div>
          <p className="sub">رقم البلاغ {r.referenceCode}</p>
          {r.photos?.length > 0 && (
            <img
              className="detailphoto"
              src={
                r.photos[0].fileUrl.startsWith("/objects/")
                  ? `/api/storage${r.photos[0].fileUrl}`
                  : r.photos[0].fileUrl
              }
              alt="صورة الشخص"
            />
          )}
          <div className="formgrid" style={{ marginTop: 20 }}>
            <Info label="العمر" value={r.age ? `${r.age} سنة` : "غير محدد"} />
            <Info label="الجنس" value={genderLabel(r.gender)} />
            <Info label="المحافظة" value={r.governorate} />
            <Info label="تاريخ الواقعة" value={fmtDate(r.incidentDate)} />
            <Info label="المكان" value={r.address} wide />
            <Info label="الملابس" value={r.clothing || "غير مذكور"} wide />
            <Info
              label="علامات مميزة"
              value={r.distinguishingMarks || "غير مذكور"}
              wide
            />
            <Info
              label="الحالة الصحية"
              value={r.healthCondition || "غير مذكور"}
              wide
            />
          </div>
        </section>
        <aside>
          <div className="card">
            <div className="featureicon">
              <ShieldCheck />
            </div>
            <h3 style={{ marginTop: 12 }}>معلومات التواصل محفوظة</h3>
            <p className="sub">
              لحماية الأسرة، لا تظهر بيانات المبلّغ علناً. إذا كانت لديك معلومة،
              تواصل مع الجهة المحلية المختصة.
            </p>
            <div className="privacy">
              لا ترسل بيانات حساسة في التعليقات العامة.
            </div>
          </div>
          <div className="card" style={{ marginTop: 15 }}>
            <MapPin size={20} color="#0D9488" />
            <h3>آخر مكان معروف</h3>
            <p className="sub">
              {r.address}، {r.governorate}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
function Info({
  label,
  value,
  wide,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={`field ${wide ? "wide" : ""}`}>
      <small>{label}</small>
      <strong>{value || "غير محدد"}</strong>
    </div>
  );
}
function genderLabel(v: string) {
  return v === "MALE" ? "ذكر" : v === "FEMALE" ? "أنثى" : "غير محدد";
}
function Auth({ register = false }: { register?: boolean }) {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const login = useLogin();
  const signup = useRegisterReporter();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    identifier: "",
    phone: "+967",
    email: "",
    password: "",
  });
  const busy = login.isPending || signup.isPending;
  function submit(e: any) {
    e.preventDefault();
    setError("");
    if (register) {
      if (form.fullName.trim().length < 2)
        return setError("يرجى إدخال الاسم الكامل.");
      if (!phoneValid(form.phone))
        return setError(
          "أدخل رقماً يمنياً صحيحاً بصيغة +967 متبوعاً بالبادئة والرقم.",
        );
      signup.mutate(
        {
          data: {
            fullName: form.fullName,
            phone: form.phone,
            email: form.email || null,
            password: form.password,
          },
        },
        {
          onSuccess: (r) => {
            localStorage.setItem(tokenKey, r.token);
            qc.setQueryData(getGetCurrentUserQueryKey(), r.user);
            setLocation("/my-reports");
          },
          onError: () =>
            setError("تعذر إنشاء الحساب. تحقق من البيانات وحاول مرة أخرى."),
        },
      );
    } else
      login.mutate(
        { data: { identifier: form.identifier, password: form.password } },
        {
          onSuccess: (r) => {
            localStorage.setItem(tokenKey, r.token);
            qc.setQueryData(getGetCurrentUserQueryKey(), r.user);
            setLocation(
              r.user.role === "ADMIN"
                ? "/admin"
                : r.user.role === "AUTHORITY"
                  ? "/authority"
                  : "/my-reports",
            );
          },
          onError: () => setError("بيانات الدخول غير صحيحة أو تعذر الاتصال."),
        },
      );
  }
  return (
    <div className="page">
      <div className="authwrap">
        <div className="authlogo">
          <Link href="/" className="brand">
            <span className="mark">أ</span>
            <span>
              أثَر<small>منصة البلاغات الإنسانية</small>
            </span>
          </Link>
        </div>
        <div className="card">
          <div className="eyebrow">
            {register ? "حساب جديد" : "مرحباً بعودتك"}
          </div>
          <h1 className="title">
            {register ? "أنشئ حساب المبلّغ" : "تسجيل الدخول"}
          </h1>
          <p className="sub">
            {register
              ? "تُستخدم بياناتك للتواصل الآمن بشأن البلاغ فقط."
              : "ادخل إلى حسابك لمتابعة البلاغات والرسائل."}
          </p>
          {error && <div className="alert error">{error}</div>}
          <form onSubmit={submit} style={{ marginTop: 20 }}>
            {register && (
              <Field label="الاسم الكامل">
                <input
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                />
              </Field>
            )}
            <Field
              label={
                register
                  ? "رقم الهاتف اليمني"
                  : "رقم الهاتف أو البريد الإلكتروني"
              }
              hint={
                register
                  ? "صيغة الهاتف: +967 ثم إحدى البادئات المعتمدة 70، 71، 73، 77، 78"
                  : "رقم الهاتف أو البريد المسجل"
              }
            >
              <input
                required
                value={register ? form.phone : form.identifier}
                dir="ltr"
                placeholder={
                  register ? "+9677XXXXXXXX" : "رقم الهاتف أو البريد"
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    [register ? "phone" : "identifier"]: e.target.value,
                  })
                }
              />
            </Field>
            {register && (
              <Field label="البريد الإلكتروني (اختياري)">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
            )}
            <Field label="كلمة المرور">
              <input
                type="password"
                required
                minLength={register ? 8 : 1}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
            <button
              className="btn primary"
              style={{ width: "100%" }}
              disabled={busy}
            >
              {busy ? "جارٍ الإرسال…" : register ? "إنشاء الحساب" : "دخول آمن"}
            </button>
          </form>
          <p className="sub" style={{ textAlign: "center", marginTop: 15 }}>
            {register ? "لديك حساب؟ " : "ليس لديك حساب؟ "}
            <Link
              href={register ? "/login" : "/register"}
              style={{ color: "#0B4F8A", fontWeight: 700 }}
            >
              {register ? "تسجيل الدخول" : "إنشاء حساب"}
            </Link>
          </p>
        </div>
        <p className="sub" style={{ textAlign: "center" }}>
          <LockKeyhole size={14} style={{ verticalAlign: "middle" }} /> بياناتك
          لا تظهر للعموم.
        </p>
      </div>
    </div>
  );
}
const initialReport: ReportInput = {
  reportType: "MISSING",
  personName: "",
  age: null,
  gender: "UNKNOWN",
  clothing: "",
  distinguishingMarks: "",
  healthCondition: "",
  incidentDate: new Date().toISOString().slice(0, 10),
  governorate: "",
  address: "",
  latitude: null,
  longitude: null,
  contactName: "",
  contactPhone: "",
  secondaryPhone: null,
  isStillWithReporter: null,
  transferredTo: null,
  transferredAt: null,
};
function ReportCreate() {
  const [type, setType] = useState<"MISSING" | "FOUND_PERSON" | null>(null);
  const [form, setForm] = useState<ReportInput>(initialReport);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [created, setCreated] = useState<Report | null>(null);
  const create = useCreateReport();
  const uploadUrl = useRequestUploadUrl();
  const addPhoto = useAddReportPhoto();
  const qc = useQueryClient();
  const set = (k: keyof ReportInput, v: any) =>
    setForm((f) => ({ ...f, [k]: v }));
  const busy = create.isPending || uploadUrl.isPending || addPhoto.isPending;
  if (created)
    return (
      <div className="page">
        <div className="authwrap">
          <div className="card empty">
            <CircleCheck size={48} />
            <h1>تم استلام البلاغ</h1>
            {error && <div className="alert error">{error}</div>}
            <p>
              رقم البلاغ <strong>{created.referenceCode}</strong>. ستظهر حالته
              في صفحة بلاغاتي بعد المراجعة.
            </p>
            <Link className="btn primary" href={`/my-reports/${created.id}`}>
              متابعة البلاغ
            </Link>
            <Link className="btn" href="/reports">
              تصفح البلاغات
            </Link>
          </div>
        </div>
      </div>
    );
  return (
    <div className="page">
      <div className="eyebrow">إبلاغ آمن</div>
      <h1 className="title">تقديم بلاغ جديد</h1>
      <p className="sub">
        أدخل المعلومات التي تساعد في البحث. يمكنك مراجعة التفاصيل قبل الإرسال.
      </p>
      <div className="stepbar">
        <div className={`step ${step === 1 ? "active" : ""}`}>
          ١ · نوع البلاغ
        </div>
        <div className={`step ${step === 2 ? "active" : ""}`}>
          ٢ · المعلومات
        </div>
        <div className={`step ${step === 3 ? "active" : ""}`}>
          ٣ · المراجعة والإرسال
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      {step === 1 ? (
        <div className="grid">
          <button
            className="card feature"
            onClick={() => {
              setType("MISSING");
              set("reportType", "MISSING");
              setStep(2);
            }}
          >
            <div className="featureicon">
              <Search />
            </div>
            <div>
              <h3>أبحث عن شخص مفقود</h3>
              <p>للإبلاغ عن شخص انقطع الاتصال به أو فُقد.</p>
            </div>
          </button>
          <button
            className="card feature"
            onClick={() => {
              setType("FOUND_PERSON");
              set("reportType", "FOUND_PERSON");
              setStep(2);
            }}
          >
            <div className="featureicon">
              <HeartHandshake />
            </div>
            <div>
              <h3>عُثر على شخص</h3>
              <p>للإبلاغ عن شخص يحتاج إلى المساعدة أو لم يُعرف ذويه.</p>
            </div>
          </button>
        </div>
      ) : step === 2 ? (
        <div className="card">
          <div className="privacy">
            <LockKeyhole size={16} /> بيانات التواصل سرية، ولا تظهر في صفحة
            البلاغ العامة.
          </div>
          <div className="formgrid" style={{ marginTop: 18 }}>
            <Field label="اسم الشخص">
              <input
                required
                value={form.personName}
                onChange={(e) => set("personName", e.target.value)}
              />
            </Field>
            <Field label="العمر">
              <input
                type="number"
                min="0"
                max="120"
                value={form.age ?? ""}
                onChange={(e) =>
                  set(
                    "age",
                    e.target.value === "" ? null : Number(e.target.value),
                  )
                }
              />
            </Field>
            <Field label="الجنس">
              <select
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
              >
                <option value="UNKNOWN">غير محدد</option>
                <option value="MALE">ذكر</option>
                <option value="FEMALE">أنثى</option>
              </select>
            </Field>
            <Field label="تاريخ الواقعة">
              <input
                required
                type="date"
                value={form.incidentDate}
                onChange={(e) => set("incidentDate", e.target.value)}
              />
            </Field>
            <Field label="المحافظة">
              <select
                required
                value={form.governorate}
                onChange={(e) => set("governorate", e.target.value)}
              >
                <option value="">اختر المحافظة</option>
                {governorates.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </Field>
            <Field label="العنوان أو آخر مكان معروف">
              <input
                required
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </Field>
            <Field label="تحديد الموقع على الخريطة" wide>
              <LocationPicker
                latitude={form.latitude}
                longitude={form.longitude}
                onChange={(latitude, longitude) =>
                  setForm((current) => ({ ...current, latitude, longitude }))
                }
              />
            </Field>
            <Field label="الملابس">
              <textarea
                value={form.clothing}
                onChange={(e) => set("clothing", e.target.value)}
                placeholder="اللون، النوع، تفاصيل واضحة"
              />
            </Field>
            <Field label="علامات مميزة">
              <textarea
                value={form.distinguishingMarks}
                onChange={(e) => set("distinguishingMarks", e.target.value)}
              />
            </Field>
            <Field label="الحالة الصحية">
              <textarea
                value={form.healthCondition}
                onChange={(e) => set("healthCondition", e.target.value)}
              />
            </Field>
            <Field label="اسم المبلّغ">
              <input
                required
                value={form.contactName}
                onChange={(e) => set("contactName", e.target.value)}
              />
            </Field>
            <Field label="رقم التواصل">
              <input
                required
                dir="ltr"
                value={form.contactPhone}
                placeholder="+9677XXXXXXXX"
                onChange={(e) => set("contactPhone", e.target.value)}
              />
            </Field>
            <Field label="رقم بديل (اختياري)">
              <input
                dir="ltr"
                value={form.secondaryPhone || ""}
                onChange={(e) => set("secondaryPhone", e.target.value || null)}
              />
            </Field>
            {type === "FOUND_PERSON" && (
              <>
                <Field label="هل لا يزال الشخص معك؟">
                  <select
                    value={String(form.isStillWithReporter ?? "")}
                    onChange={(e) =>
                      set(
                        "isStillWithReporter",
                        e.target.value === ""
                          ? null
                          : e.target.value === "true",
                      )
                    }
                  >
                    <option value="">اختر</option>
                    <option value="true">نعم</option>
                    <option value="false">لا</option>
                  </select>
                </Field>
                <Field label="تم التسليم إلى">
                  <input
                    value={form.transferredTo || ""}
                    onChange={(e) =>
                      set("transferredTo", e.target.value || null)
                    }
                  />
                </Field>
                <Field label="تاريخ التسليم">
                  <input
                    type="datetime-local"
                    value={form.transferredAt || ""}
                    onChange={(e) =>
                      set("transferredAt", e.target.value || null)
                    }
                  />
                </Field>
              </>
            )}
            <Field
              label="إحداثيات اختيارية"
              hint="يمكن تركها فارغة وإدخال العنوان يدوياً."
            >
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  aria-label="خط العرض"
                  placeholder="خط العرض"
                  type="number"
                  value={form.latitude ?? ""}
                  onChange={(e) =>
                    set(
                      "latitude",
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                />
                <input
                  aria-label="خط الطول"
                  placeholder="خط الطول"
                  type="number"
                  value={form.longitude ?? ""}
                  onChange={(e) =>
                    set(
                      "longitude",
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                />
              </div>
            </Field>
            <Field label="صور مساعدة (حتى 3 ميغابايت للصورة)" wide>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) =>
                  (() => {
                    const picked = Array.from(e.target.files || []);
                    if (
                      picked.some(
                        (f) =>
                          f.size > 3145728 ||
                          !["image/jpeg", "image/png", "image/webp"].includes(
                            f.type,
                          ),
                      )
                    ) {
                      alert(
                        "الصور المقبولة JPEG أو PNG أو WebP وبحجم لا يتجاوز 3 ميغابايت.",
                      );
                      e.currentTarget.value = "";
                      return;
                    }
                    setFiles(picked);
                  })()
                }
              />
              <small>
                تُرفع الصور إلى مساحة التخزين الآمنة، ثم تُرفق بالبلاغ.
              </small>
            </Field>
          </div>
          <div
            className="toolbar"
            style={{ justifyContent: "space-between", marginTop: 10 }}
          >
            <button className="btn" onClick={() => setStep(1)}>
              السابق
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setError("");
                if (
                  form.personName.trim().length < 2 ||
                  !form.governorate ||
                  !form.address ||
                  !form.contactName ||
                  !phoneValid(form.contactPhone) ||
                  (form.secondaryPhone && !phoneValid(form.secondaryPhone))
                ) {
                  setError(
                    "أكمل الاسم والمحافظة والعنوان وبيانات المبلّغ، وتحقق من رقم الهاتف اليمني.",
                  );
                  return;
                }
                setStep(3);
              }}
            >
              مراجعة البلاغ <ChevronLeft size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="card">
          <h2>راجع المعلومات قبل الإرسال</h2>
          <p className="sub">بيانات المبلّغ محفوظة ولا تظهر للعامة.</p>
          <div className="formgrid">
            {[
              ["نوع البلاغ", type === "MISSING" ? "مفقود" : "شخص عُثر عليه"],
              ["الاسم", form.personName],
              ["العمر", form.age ?? "غير محدد"],
              ["المحافظة", form.governorate],
              ["الموقع", form.address],
              ["رقم التواصل", form.contactPhone],
              ["الصور", files.length + " صورة"],
            ].map(([a, b]) => (
              <Info key={String(a)} label={String(a)} value={String(b)} />
            ))}
          </div>
          <div
            className="toolbar"
            style={{ justifyContent: "space-between", marginTop: 16 }}
          >
            <button className="btn" onClick={() => setStep(2)}>
              تعديل
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => {
                if (!confirm("هل تريد إرسال هذا البلاغ للمراجعة؟")) return;
                setError("");
                create.mutate(
                  { data: form },
                  {
                    onSuccess: async (report) => {
                      try {
                        for (const f of files) {
                          const signed = await uploadUrl.mutateAsync({
                            data: {
                              name: f.name,
                              size: f.size,
                              contentType: f.type as any,
                            },
                          });
                          const up = await fetch(signed.uploadURL, {
                            method: "PUT",
                            headers: { "Content-Type": f.type },
                            body: f,
                          });
                          if (!up.ok) throw new Error("تعذر رفع الصورة");
                          await addPhoto.mutateAsync({
                            id: report.id,
                            data: {
                              fileUrl: signed.objectPath,
                              mimeType: f.type as any,
                              sizeBytes: f.size,
                              isPrimary: files[0] === f,
                            },
                          });
                        }
                        setCreated(report);
                        qc.invalidateQueries({
                          queryKey: getListMyReportsQueryKey(),
                        });
                      } catch {
                        setCreated(report);
                        setError(
                          "تم استلام البلاغ، لكن تعذر إرفاق إحدى الصور. يمكنك متابعة البلاغ دونها.",
                        );
                      }
                    },
                    onError: () =>
                      setError(
                        "تعذر إرسال البلاغ. تحقق من اتصالك وحاول مرة أخرى.",
                      ),
                  },
                );
              }}
            >
              {busy ? "جارٍ إرسال البلاغ…" : "إرسال للمراجعة"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
function MyReports() {
  const { data, isLoading, error, refetch } = useListMyReports({
    page: 1,
    pageSize: 50,
  });
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">مساحة المبلّغ</div>
          <h1 className="title">بلاغاتي</h1>
          <p className="sub">تابع حالة البلاغات وتواصل مع فريق المراجعة.</p>
        </div>
        <Link href="/report/new" className="btn primary">
          <Plus size={17} /> بلاغ جديد
        </Link>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : data?.items?.length ? (
        <div className="card tablewrap">
          <table className="table">
            <thead>
              <tr>
                <th>رقم البلاغ</th>
                <th>الشخص</th>
                <th>المحافظة</th>
                <th>الحالة</th>
                <th>تاريخ الإرسال</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td>{r.referenceCode}</td>
                  <td>{r.personName}</td>
                  <td>{r.governorate}</td>
                  <td>
                    <Status value={r.status} />
                  </td>
                  <td>{fmtDate(r.createdAt)}</td>
                  <td>
                    <Link className="btn small" href={`/my-reports/${r.id}`}>
                      التفاصيل <ChevronLeft size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="لم تقدم أي بلاغ بعد"
          body="ابدأ بتسجيل بلاغ، وسنساعدك على متابعة كل تحديث."
        />
      )}
    </div>
  );
}
function MessagePanel({
  id,
  readOnly = false,
}: {
  id: string;
  readOnly?: boolean;
}) {
  const {
    data: msgs,
    isLoading,
    error,
    refetch,
  } = useListReportMessages(id, {
    query: { queryKey: getListReportMessagesQueryKey(id), enabled: !!id },
  });
  const send = useSendReportMessage();
  const [text, setText] = useState("");
  return (
    <div className="card">
      <h3>
        <MessageCircle
          size={18}
          style={{ verticalAlign: "middle", marginLeft: 7 }}
        />{" "}
        الرسائل الآمنة
      </h3>
      {isLoading ? (
        <div className="skeleton" />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : msgs?.length ? (
        <div className="timeline" style={{ marginTop: 15 }}>
          {msgs.map((m) => (
            <div className="timelineitem" key={m.id}>
              <strong>
                {m.senderName}{" "}
                <small>
                  · {m.senderRole === "AUTHORITY" ? "الجهة المختصة" : "المبلّغ"}
                </small>
              </strong>
              <p style={{ margin: "3px 0" }}>{m.content}</p>
              <small>{fmtDate(m.createdAt)}</small>
            </div>
          ))}
        </div>
      ) : (
        <p className="sub">لا توجد رسائل بعد.</p>
      )}
      {readOnly ? (
        <div className="alert" role="status">
          هذه المحادثة للقراءة فقط بعد إغلاق البلاغ أو رفضه.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            send.mutate(
              { id, data: { content: text.trim() } },
              {
                onSuccess: () => {
                  setText("");
                  queryClient.invalidateQueries({
                    queryKey: getListReportMessagesQueryKey(id),
                  });
                },
              },
            );
          }}
          style={{ marginTop: 15 }}
        >
          <Field label="رسالة للفريق">
            <textarea
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="اكتب رسالة واضحة ومختصرة"
            />
          </Field>
          <button
            className="btn primary small"
            disabled={send.isPending || !text.trim()}
          >
            <Send size={15} /> إرسال الرسالة
          </button>
        </form>
      )}
    </div>
  );
}
function MyReportDetail() {
  const { id = "" } = useParams();
  const {
    data: r,
    isLoading,
    error,
    refetch,
  } = useGetReport(id, {
    query: { queryKey: ["/api/reports", id], enabled: !!id },
  });
  const { data: sightings } = useListSightings(id, {
    query: { queryKey: getListSightingsQueryKey(id), enabled: !!id },
  });
  const update = useUpdateReport();
  const archive = useArchiveReport();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error || !r)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  const begin = () => {
    setForm({
      personName: r.personName,
      age: r.age,
      gender: r.gender,
      clothing: r.clothing,
      distinguishingMarks: r.distinguishingMarks,
      healthCondition: r.healthCondition,
      incidentDate: r.incidentDate.slice(0, 10),
      governorate: r.governorate,
      address: r.address,
      contactName: r.contactName,
      contactPhone: r.contactPhone,
      secondaryPhone: r.secondaryPhone,
    });
    setEditing(true);
  };
  return (
    <div className="page">
      <Link href="/my-reports" className="btn small no-print">
        العودة لبلاغاتي
      </Link>
      <div className="sectionhead">
        <div>
          <div className="eyebrow">{r.referenceCode}</div>
          <h1 className="title">{r.personName}</h1>
          <p className="sub">تاريخ البلاغ {fmtDate(r.createdAt)}</p>
        </div>
        <Status value={r.status} />
      </div>
      <div className="toolbar no-print" style={{ marginBottom: 16 }}>
        <button className="btn" onClick={begin}>
          <Pencil size={16} /> تعديل البيانات
        </button>
        <button
          className="btn danger"
          onClick={() => {
            if (confirm("أرشفة هذا البلاغ؟ لن يظهر ضمن البلاغات النشطة."))
              archive.mutate(
                { id },
                { onSuccess: () => location.assign("/my-reports") },
              );
          }}
        >
          <Archive size={16} /> أرشفة
        </button>
        <button className="btn" onClick={() => window.print()}>
          <Printer size={16} /> طباعة الملخص
        </button>
      </div>
      {editing && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>تعديل البلاغ</h3>
          <div className="formgrid">
            {[
              ["personName", "اسم الشخص"],
              ["age", "العمر"],
              ["governorate", "المحافظة"],
              ["address", "العنوان"],
              ["clothing", "الملابس"],
              ["distinguishingMarks", "علامات مميزة"],
              ["healthCondition", "الحالة الصحية"],
              ["contactName", "اسم المبلّغ"],
              ["contactPhone", "رقم التواصل"],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <input
                  value={form[key] ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      [key]:
                        key === "age"
                          ? e.target.value
                            ? Number(e.target.value)
                            : null
                          : e.target.value,
                    })
                  }
                />
              </Field>
            ))}
          </div>
          <div className="toolbar">
            <button
              className="btn primary"
              onClick={() => {
                if (!phoneValid(form.contactPhone)) {
                  alert("رقم الهاتف غير صحيح");
                  return;
                }
                update.mutate(
                  { id, data: form },
                  {
                    onSuccess: () => {
                      setEditing(false);
                      refetch();
                    },
                  },
                );
              }}
              disabled={update.isPending}
            >
              حفظ التعديلات
            </button>
            <button className="btn" onClick={() => setEditing(false)}>
              إلغاء
            </button>
          </div>
        </div>
      )}
      <div className="split">
        <section className="card">
          <h2>ملخص البلاغ</h2>
          <div className="formgrid">
            {[
              ["النوع", r.reportType === "MISSING" ? "مفقود" : "شخص عُثر عليه"],
              ["العمر", r.age ? `${r.age} سنة` : "غير محدد"],
              ["الجنس", genderLabel(r.gender)],
              ["المحافظة", r.governorate],
              ["الموقع", r.address],
              ["الملابس", r.clothing || "غير مذكور"],
              ["علامات مميزة", r.distinguishingMarks || "غير مذكور"],
              ["الحالة الصحية", r.healthCondition || "غير مذكور"],
            ].map(([a, b]) => (
              <Info
                key={a}
                label={a}
                value={b}
                wide={
                  a === "الموقع" ||
                  a === "الملابس" ||
                  a === "علامات مميزة" ||
                  a === "الحالة الصحية"
                }
              />
            ))}
          </div>
          <div className="sectionhead">
            <h3>سجل الحالة</h3>
          </div>
          <div className="timeline">
            {r.history?.map((h) => (
              <div className="timelineitem" key={h.id}>
                <strong>
                  <Status value={h.toStatus} />
                </strong>
                <small>
                  {fmtDate(h.createdAt)} · {h.changedByName}
                </small>
                {h.note && <p>{h.note}</p>}
              </div>
            ))}
          </div>
          <h3>الإفادات الميدانية</h3>
          {sightings?.length ? (
            sightings.map((s) => (
              <div className="alert" key={s.id}>
                <strong>{s.address}</strong>
                <div>
                  {fmtDate(s.seenAt)} · {s.note}
                </div>
              </div>
            ))
          ) : (
            <p className="sub">لا توجد إفادات مسجلة.</p>
          )}
        </section>
        <aside>
          <MessagePanel
            id={id}
            readOnly={r.status === "CLOSED" || r.status === "REJECTED"}
          />
        </aside>
      </div>
    </div>
  );
}
function AuthorityHome() {
  const { data: d, isLoading, error, refetch } = useGetAuthorityDashboard();
  const { data: reports } = useListReports({ page: 1, pageSize: 8 });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  const trend = d?.trends ?? [];
  const maxTrend = Math.max(1, ...trend.map((entry) => entry.reports));
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">بوابة الجهات المختصة</div>
          <h1 className="title">لوحة المتابعة</h1>
          <p className="sub">نظرة يومية على البلاغات والمهام ذات الأولوية.</p>
        </div>
        <Link className="btn primary" href="/authority/reports">
          <ClipboardList size={17} /> إدارة البلاغات
        </Link>
      </div>
      <div className="stats">
        {[
          ["إجمالي البلاغات", d?.totalReports],
          ["بانتظار المراجعة", d?.pendingReports],
          ["قيد البحث", d?.searchingReports],
          ["بلاغات عاجلة", d?.urgentReports],
        ].map(([label, value]) => (
          <div className="stat" key={label}>
            <label>{label}</label>
            <strong>{value ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div className="grid">
        <section className="card" style={{ gridColumn: "span 7" }}>
          <div className="sectionhead" style={{ margin: "0 0 12px" }}>
            <h3>أحدث البلاغات</h3>
            <Link href="/authority/reports" className="btn small">
              عرض الكل
            </Link>
          </div>
          {reports?.items?.length ? (
            <div className="tablewrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>المرجع</th>
                    <th>الشخص</th>
                    <th>المحافظة</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.items.slice(0, 6).map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link href={`/authority/reports/${r.id}`}>
                          {r.referenceCode}
                        </Link>
                      </td>
                      <td>{r.personName}</td>
                      <td>{r.governorate}</td>
                      <td>
                        <Status value={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="لا توجد بلاغات" body="ستظهر البلاغات الجديدة هنا." />
          )}
        </section>
        <section className="card" style={{ gridColumn: "span 5" }}>
          <h3>المطابقات المحتملة</h3>
          <div className="stat">
            <label>بانتظار المراجعة</label>
            <strong>{d?.pendingMatches ?? 0}</strong>
          </div>
          <div className="stat" style={{ marginTop: 10 }}>
            <label>تم تأكيدها</label>
            <strong>{d?.confirmedMatches ?? 0}</strong>
          </div>
          <Link
            className="btn teal"
            href="/authority/matches"
            style={{ marginTop: 12 }}
          >
            مراجعة المطابقات <ChevronLeft size={15} />
          </Link>
        </section>
        <section className="card" style={{ gridColumn: "span 12" }}>
          <div className="sectionhead" style={{ margin: "0 0 12px" }}>
            <div>
              <h3>البلاغات الجديدة خلال 30 يوماً</h3>
              <p className="sub">عدد البلاغات المسجلة يومياً من قاعدة البيانات.</p>
            </div>
            <strong>{trend.reduce((sum, entry) => sum + entry.reports, 0)}</strong>
          </div>
          {trend.length ? (
            <div className="trendbars" aria-label="مخطط البلاغات اليومية">
              {trend.map((entry, index) => (
                <div className="trendbar" key={entry.date}>
                  <span
                    className="trendbar-fill"
                    style={{
                      height: `${Math.max(3, (entry.reports / maxTrend) * 100)}%`,
                    }}
                    title={`${entry.date}: ${entry.reports}`}
                    aria-label={`${entry.date}: ${entry.reports} بلاغ`}
                  />
                  {(index === 0 || index === trend.length - 1 || index % 6 === 0) && (
                    <small>{entry.date.slice(5)}</small>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="sub">لا توجد بيانات يومية بعد.</p>
          )}
        </section>
        <section className="card" style={{ gridColumn: "span 12" }}>
          <h3>آخر النشاطات</h3>
          {d?.recentActivity?.length ? (
            <div className="timeline">
              {d.recentActivity.map((a) => (
                <div className="timelineitem" key={a.id}>
                  <strong>{a.summary}</strong>
                  <small>
                    {a.actorName} · {fmtDate(a.createdAt)}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="sub">لا توجد نشاطات حديثة.</p>
          )}
        </section>
      </div>
    </div>
  );
}
function AuthorityReports() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const params = useMemo(
    () => ({
      page: 1,
      pageSize: 60,
      ...(search ? { search } : {}),
      ...(status ? { status: status as any } : {}),
    }),
    [search, status],
  );
  const { data, isLoading, error, refetch } = useListReports(params);
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">إدارة الحالات</div>
          <h1 className="title">البلاغات</h1>
          <p className="sub">راجع التفاصيل واتخذ إجراءً موثقاً لكل بلاغ.</p>
        </div>
      </div>
      <div className="card toolbar">
        <input
          className="searchbox"
          placeholder="الاسم أو رقم البلاغ"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="searchbox"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">جميع الحالات</option>
          {Object.entries(statusText)
            .slice(0, 5)
            .map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
        </select>
        <span className="tag">
          <ClipboardList size={15} />
          {data?.total ?? 0} بلاغ
        </span>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : data?.items?.length ? (
        <div className="card tablewrap" style={{ marginTop: 16 }}>
          <table className="table">
            <thead>
              <tr>
                <th>المرجع</th>
                <th>الشخص</th>
                <th>النوع</th>
                <th>المحافظة</th>
                <th>الحالة</th>
                <th>تاريخ البلاغ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.referenceCode}
                    {r.isUrgent && (
                      <span className="tag danger" style={{ marginRight: 5 }}>
                        <Siren size={13} />
                        عاجل
                      </span>
                    )}
                  </td>
                  <td>{r.personName}</td>
                  <td>{r.reportType === "MISSING" ? "مفقود" : "عُثر عليه"}</td>
                  <td>{r.governorate}</td>
                  <td>
                    <Status value={r.status} />
                  </td>
                  <td>{fmtDate(r.createdAt)}</td>
                  <td>
                    <Link
                      className="btn small"
                      href={`/authority/reports/${r.id}`}
                    >
                      فتح
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="لا توجد بلاغات مطابقة" />
      )}
    </div>
  );
}
function AuthorityReportDetail() {
  const { id = "" } = useParams();
  const {
    data: r,
    isLoading,
    error,
    refetch,
  } = useGetReport(id, {
    query: { queryKey: ["/api/reports", id], enabled: !!id },
  });
  const { data: sights, refetch: refetchS } = useListSightings(id, {
    query: { queryKey: getListSightingsQueryKey(id), enabled: !!id },
  });
  const change = useChangeReportStatus();
  const urgency = useSetReportUrgency();
  const createS = useCreateSighting();
  const [sighting, setSighting] = useState({
    address: "",
    seenAt: new Date().toISOString().slice(0, 16),
    note: "",
  });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error || !r)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  const updateStatus = (value: string) => {
    const noteText = prompt(
      value === "REJECTED"
        ? "أدخل سبب الرفض (10 أحرف على الأقل):"
        : "أضف ملاحظة اختيارية لهذا التحديث:",
    );
    if (noteText === null) return;
    if (value === "REJECTED" && noteText.trim().length < 10) {
      alert("سبب الرفض يجب أن يتكون من 10 أحرف على الأقل.");
      return;
    }
    const actionLabels: Record<string, string> = {
      SEARCHING: "إعادة البلاغ إلى البحث",
      FOUND: "تأكيد العثور على الشخص",
      REJECTED: "رفض البلاغ",
      CLOSED: "إغلاق البلاغ",
    };
    if (!confirm(`هل تريد ${actionLabels[value] ?? "تحديث الحالة"}؟`)) return;
    change.mutate(
      {
        id,
        data: {
          status: value as any,
          note: noteText || null,
          closureReason: value === "CLOSED" ? noteText : null,
        },
      },
      { onSuccess: () => refetch() },
    );
  };
  const statusActions: Record<string, [string, string][]> = {
    PENDING_REVIEW: [
      ["SEARCHING", "اعتماد وبدء البحث"],
      ["REJECTED", "رفض البلاغ"],
    ],
    SEARCHING: [["FOUND", "تم العثور"]],
    FOUND: [
      ["CLOSED", "إغلاق البلاغ"],
      ["SEARCHING", "إعادة فتح البحث"],
    ],
    CLOSED: [["SEARCHING", "إعادة فتح البحث"]],
    REJECTED: [],
  };
  return (
    <div className="page">
      <div className="toolbar no-print">
        <Link className="btn small" href="/authority/reports">
          العودة للقائمة
        </Link>
        <button className="btn" onClick={() => window.print()}>
          <Printer size={16} /> طباعة
        </button>
        <button
          className="btn"
          onClick={() => {
            if (
              confirm(r.isUrgent ? "إزالة علامة الاستعجال؟" : "وضع علامة عاجل؟")
            )
              urgency.mutate(
                { id, data: { isUrgent: !r.isUrgent } },
                { onSuccess: () => refetch() },
              );
          }}
        >
          <Siren size={16} />
          {r.isUrgent ? "إلغاء العاجل" : "تحديد كعاجل"}
        </button>
      </div>
      <div className="sectionhead">
        <div>
          <div className="eyebrow">
            {r.referenceCode} ·{" "}
            {r.reportType === "MISSING" ? "مفقود" : "شخص عُثر عليه"}
          </div>
          <h1 className="title">{r.personName}</h1>
          <p className="sub">
            مقدم البلاغ: {r.contactName} · {r.contactPhone}
          </p>
        </div>
        <Status value={r.status} />
      </div>
      <div className="toolbar no-print" style={{ marginBottom: 18 }}>
        {(statusActions[r.status] ?? []).map(([v, t]) => (
          <button
            key={v}
            className={`btn small ${v === "FOUND" ? "teal" : v === "REJECTED" ? "danger" : ""}`}
            onClick={() => updateStatus(v)}
            disabled={change.isPending}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="split">
        <section className="card">
          <h2>تفاصيل البلاغ</h2>
          <div className="formgrid">
            {[
              ["العمر", r.age ? `${r.age} سنة` : "غير محدد"],
              ["الجنس", genderLabel(r.gender)],
              ["المحافظة", r.governorate],
              ["العنوان", r.address],
              ["تاريخ الواقعة", fmtDate(r.incidentDate)],
              ["الملابس", r.clothing || "غير مذكور"],
              ["علامات مميزة", r.distinguishingMarks || "غير مذكور"],
              ["الحالة الصحية", r.healthCondition || "غير مذكور"],
              ["رقم بديل", r.secondaryPhone || "غير محدد"],
              [
                "حالة التسليم",
                r.isStillWithReporter === null
                  ? "غير محدد"
                  : r.isStillWithReporter
                    ? "مع المبلّغ"
                    : "تم التسليم",
              ],
              ["تم التسليم إلى", r.transferredTo || "غير محدد"],
            ].map(([a, b]) => (
              <Info
                key={a}
                label={a}
                value={b}
                wide={[
                  "العنوان",
                  "الملابس",
                  "علامات مميزة",
                  "الحالة الصحية",
                ].includes(a)}
              />
            ))}
          </div>
          {r.photos?.length > 0 && (
            <>
              <h3>الصور المرفقة</h3>
              <div className="toolbar">
                {r.photos.map((p) => (
                  <img
                    key={p.id}
                    src={
                      p.fileUrl.startsWith("/objects/")
                        ? `/api/storage${p.fileUrl}`
                        : p.fileUrl
                    }
                    alt="صورة مرتبطة بالبلاغ"
                    style={{
                      width: 120,
                      height: 100,
                      objectFit: "cover",
                      borderRadius: 10,
                    }}
                  />
                ))}
              </div>
            </>
          )}
          {r.photos?.length > 0 && (
            <>
              <h3>الصور المرفقة</h3>
              <div className="toolbar">
                {r.photos.map((p) => (
                  <img
                    key={p.id}
                    src={
                      p.fileUrl.startsWith("/objects/")
                        ? `/api/storage${p.fileUrl}`
                        : p.fileUrl
                    }
                    alt="صورة مرتبطة بالبلاغ"
                    style={{
                      width: 120,
                      height: 100,
                      objectFit: "cover",
                      borderRadius: 10,
                    }}
                  />
                ))}
              </div>
            </>
          )}
          <h3>سجل الحالة</h3>
          <div className="timeline">
            {r.history?.map((h) => (
              <div className="timelineitem" key={h.id}>
                <Status value={h.toStatus} />
                <small>
                  {fmtDate(h.createdAt)} · {h.changedByName}
                </small>
                {h.note && <p>{h.note}</p>}
              </div>
            ))}
          </div>
          <div className="sectionhead">
            <h3>إفادات ميدانية</h3>
          </div>
          {sights?.map((s) => (
            <div className="alert" key={s.id}>
              <strong>{s.address}</strong>
              <div>
                {fmtDate(s.seenAt)} · {s.note}
              </div>
            </div>
          ))}
          <div className="card no-print" style={{ background: "#f7fafb" }}>
            <h3>إضافة إفادة</h3>
            <div className="formgrid">
              <Field label="الموقع">
                <input
                  value={sighting.address}
                  onChange={(e) =>
                    setSighting({ ...sighting, address: e.target.value })
                  }
                />
              </Field>
              <Field label="وقت المشاهدة">
                <input
                  type="datetime-local"
                  value={sighting.seenAt}
                  onChange={(e) =>
                    setSighting({ ...sighting, seenAt: e.target.value })
                  }
                />
              </Field>
              <Field label="ملاحظات">
                <input
                  value={sighting.note}
                  onChange={(e) =>
                    setSighting({ ...sighting, note: e.target.value })
                  }
                />
              </Field>
            </div>
            <button
              className="btn primary small"
              onClick={() =>
                createS.mutate(
                  {
                    id,
                    data: {
                      address: sighting.address,
                      seenAt: sighting.seenAt,
                      latitude: null,
                      longitude: null,
                      note: sighting.note || null,
                    },
                  },
                  {
                    onSuccess: () => {
                      setSighting({ ...sighting, address: "", note: "" });
                      refetchS();
                    },
                  },
                )
              }
              disabled={!sighting.address || createS.isPending}
            >
              تسجيل الإفادة
            </button>
          </div>
          <h3>الموقع</h3>
          <OSMMap
            lat={r.latitude}
            lon={r.longitude}
            address={`${r.address}، ${r.governorate}`}
          />
        </section>
        <aside>
          <MessagePanel
            id={id}
            readOnly={r.status === "CLOSED" || r.status === "REJECTED"}
          />
        </aside>
      </div>
    </div>
  );
}
const atharMarker = L.icon({
  iconUrl: markerIconUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
const yemenCenter: [number, number] = [15.3694, 44.191];
function MapPinOnClick({
  onChange,
}: {
  onChange: (lat: number, lon: number) => void;
}) {
  useMapEvents({
    click: (event) => onChange(event.latlng.lat, event.latlng.lng),
  });
  return null;
}
function LocationPicker({
  latitude,
  longitude,
  onChange,
}: {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number, lon: number) => void;
}) {
  const center: [number, number] =
    latitude !== null && longitude !== null
      ? [latitude, longitude]
      : yemenCenter;
  return (
    <div className="mapbox picker">
      <MapContainer
        key={`${center[0]}-${center[1]}`}
        center={center}
        zoom={latitude !== null && longitude !== null ? 13 : 6}
        scrollWheelZoom={false}
        style={{ height: 260, width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapPinOnClick onChange={onChange} />
        {latitude !== null && longitude !== null && (
          <Marker position={[latitude, longitude]} icon={atharMarker}>
            <Popup>موقع البلاغ</Popup>
          </Marker>
        )}
      </MapContainer>
      <div className="maplabel">
        <MapPin size={14} style={{ verticalAlign: "middle", marginLeft: 5 }} />{" "}
        اضغط على الخريطة لتحديد الموقع. إذا تعذر تحميل الخرائط، أدخل العنوان
        والإحداثيات يدوياً.
      </div>
    </div>
  );
}
function OSMMap({
  lat,
  lon,
  address,
}: {
  lat: number | null;
  lon: number | null;
  address: string;
}) {
  const center: [number, number] =
    lat !== null && lon !== null ? [lat, lon] : yemenCenter;
  return (
    <div className="mapbox">
      <MapContainer
        key={`${center[0]}-${center[1]}`}
        center={center}
        zoom={lat !== null && lon !== null ? 13 : 6}
        scrollWheelZoom={false}
        style={{ height: 300, width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {lat !== null && lon !== null && (
          <Marker position={[lat, lon]} icon={atharMarker}>
            <Popup>{address}</Popup>
          </Marker>
        )}
      </MapContainer>
      <div className="maplabel">
        <MapPin size={14} style={{ verticalAlign: "middle", marginLeft: 5 }} />{" "}
        {address}
        <div className="sub">
          {lat !== null && lon !== null
            ? `${lat}, ${lon}`
            : "لا توجد إحداثيات؛ العنوان اليدوي محفوظ"}
        </div>
      </div>
    </div>
  );
}
function AuthorityMatches() {
  const { data, isLoading, error, refetch } = useListMatches({
    page: 1,
    pageSize: 50,
    status: "PENDING_REVIEW",
  });
  const recalc = useRecalculateMatches();
  const decide = useDecideMatch();
  const [notes, setNotes] = useState<Record<string, string>>({});
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">مراجعة بشرية</div>
          <h1 className="title">المطابقات المحتملة</h1>
          <p className="sub">
            الاقتراحات لا تُعتمد تلقائياً؛ راجع التفاصيل قبل اتخاذ القرار.
          </p>
        </div>
        <button
          className="btn teal"
          disabled={recalc.isPending}
          onClick={() =>
            recalc.mutate(undefined, { onSuccess: () => refetch() })
          }
        >
          <RefreshCw size={16} />{" "}
          {recalc.isPending ? "جارٍ التحليل" : "إعادة احتساب المطابقات"}
        </button>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : data?.items?.length ? (
        <div className="grid">
          {data.items.map((m) => (
            <MatchCard
              key={m.id}
              m={m}
              note={notes[m.id] || ""}
              onNote={(v) => setNotes({ ...notes, [m.id]: v })}
              onDecision={(value) =>
                decide.mutate(
                  {
                    id: m.id,
                    data: {
                      status: value as any,
                      reviewNote: notes[m.id] || null,
                    },
                  },
                  { onSuccess: () => refetch() },
                )
              }
            />
          ))}
        </div>
      ) : (
        <Empty
          title="لا توجد مطابقات بانتظار المراجعة"
          body="يمكنك إعادة احتساب المطابقات عند وصول بلاغات جديدة."
        />
      )}
    </div>
  );
}
function MatchCard({
  m,
  note,
  onNote,
  onDecision,
}: {
  m: Match;
  note: string;
  onNote: (v: string) => void;
  onDecision: (v: string) => void;
}) {
  return (
    <div className="card" style={{ gridColumn: "span 6" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span className="tag info">درجة التشابه {m.score}%</span>
        <Status value={m.status} />
      </div>
      <div className="formgrid" style={{ marginTop: 12 }}>
        <div>
          <small className="sub">بلاغ مفقود</small>
          <h3>{m.missingReport.personName}</h3>
          <p className="sub">
            {m.missingReport.governorate} · {m.missingReport.age ?? "؟"} سنة
          </p>
        </div>
        <div>
          <small className="sub">بلاغ العثور</small>
          <h3>{m.foundReport.personName}</h3>
          <p className="sub">
            {m.foundReport.governorate} · {m.foundReport.age ?? "؟"} سنة
          </p>
        </div>
      </div>
      <Field label="ملاحظة المراجعة">
        <textarea value={note} onChange={(e) => onNote(e.target.value)} />
      </Field>
      <div className="toolbar">
        <button
          className="btn teal small"
          onClick={() => {
            if (confirm("تأكيد هذه المطابقة؟")) onDecision("CONFIRMED");
          }}
        >
          <Check size={15} /> تأكيد المطابقة
        </button>
        <button
          className="btn small"
          onClick={() => {
            if (confirm("استبعاد هذه المطابقة؟")) onDecision("DISMISSED");
          }}
        >
          <X size={15} /> استبعاد
        </button>
        <Link
          className="btn small"
          href={`/authority/reports/${m.missingReport.id}`}
        >
          بلاغ المفقود
        </Link>
        <Link
          className="btn small"
          href={`/authority/reports/${m.foundReport.id}`}
        >
          بلاغ العثور
        </Link>
      </div>
    </div>
  );
}
function AuthorityMap() {
  const { data, isLoading, error, refetch } = useListReports({
    page: 1,
    pageSize: 100,
  });
  const [selected, setSelected] = useState<Report | null>(null);
  const points =
    data?.items?.filter((r) => r.latitude !== null && r.longitude !== null) ??
    [];
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">توزيع جغرافي</div>
          <h1 className="title">خريطة البلاغات</h1>
          <p className="sub">
            يعرض المواقع المسجلة مع الإبقاء على العنوان النصي عند غياب
            الإحداثيات.
          </p>
        </div>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : (
        <div className="split">
          <section className="card">
            <OSMMap
              lat={(selected || points[0])?.latitude ?? null}
              lon={(selected || points[0])?.longitude ?? null}
              address={
                selected
                  ? `${selected.address}، ${selected.governorate}`
                  : points.length
                    ? `${points.length} موقع مسجل`
                    : "مواقع البلاغات"
              }
            />
            {points.length > 1 && (
              <div className="toolbar" style={{ marginTop: 12 }}>
                {points.slice(0, 12).map((r) => (
                  <button
                    className="btn small"
                    key={r.id}
                    onClick={() => setSelected(r)}
                  >
                    <MapPin size={14} />
                    {r.personName}
                  </button>
                ))}
              </div>
            )}
          </section>
          <section className="card">
            <h3>البلاغات ذات المواقع</h3>
            {points.length ? (
              points.map((r) => (
                <button
                  key={r.id}
                  className="btn"
                  style={{
                    width: "100%",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                  onClick={() => setSelected(r)}
                >
                  {r.personName} · {r.governorate}
                  <ChevronLeft size={14} />
                </button>
              ))
            ) : (
              <Empty
                title="لا توجد إحداثيات مسجلة"
                body="يمكن متابعة عناوين البلاغات النصية من قائمة البلاغات."
              />
            )}
            {selected && (
              <div className="alert">
                <strong>{selected.personName}</strong>
                <div>
                  {selected.address}، {selected.governorate}
                </div>
                <Link href={`/authority/reports/${selected.id}`}>
                  فتح البلاغ
                </Link>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
function AuthorityMessages() {
  const {
    data: reports,
    isLoading,
    error,
    refetch,
  } = useListReports({ page: 1, pageSize: 100 });
  const [id, setId] = useState("");
  const chosen = reports?.items?.find((r) => r.id === id);
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">تواصل آمن</div>
          <h1 className="title">رسائل البلاغات</h1>
          <p className="sub">اختر بلاغاً لمتابعة المراسلات مع المبلّغ.</p>
        </div>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : (
        <div className="split">
          <section className="card">
            <Field label="اختر البلاغ">
              <select value={id} onChange={(e) => setId(e.target.value)}>
                <option value="">اختر بلاغاً</option>
                {reports?.items?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.referenceCode} · {r.personName}
                  </option>
                ))}
              </select>
            </Field>
            {chosen && (
              <div className="alert">
                {chosen.governorate} · {chosen.contactName}
              </div>
            )}
          </section>
          {id ? (
            <MessagePanel
              id={id}
              readOnly={
                chosen?.status === "CLOSED" || chosen?.status === "REJECTED"
              }
            />
          ) : (
            <Empty
              title="اختر بلاغاً"
              body="ستظهر المحادثة المرتبطة بالبلاغ هنا."
              icon={MessageCircle}
            />
          )}
        </div>
      )}
    </div>
  );
}
function Notifications() {
  const { data, isLoading, error, refetch } = useListNotifications({
    page: 1,
    pageSize: 60,
  });
  const mark = useMarkNotificationRead();
  const all = useMarkAllNotificationsRead();
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">التحديثات</div>
          <h1 className="title">الإشعارات</h1>
          <p className="sub">تحديثات حالة البلاغات والرسائل المهمة.</p>
        </div>
        <button
          className="btn"
          onClick={() => all.mutate(undefined, { onSuccess: () => refetch() })}
          disabled={all.isPending}
        >
          تحديد الكل كمقروء
        </button>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : data?.items?.length ? (
        <div className="grid">
          {data.items.map((n) => (
            <article
              className="card"
              style={{
                gridColumn: "span 6",
                borderRight: n.isRead ? "" : "4px solid #0D9488",
              }}
              key={n.id}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div>
                  <h3>
                    <Bell
                      size={17}
                      style={{ verticalAlign: "middle", marginLeft: 7 }}
                    />
                    {n.title}
                  </h3>
                  <p>{n.body}</p>
                  <small className="sub">{fmtDate(n.createdAt)}</small>
                </div>
                {!n.isRead && <span className="tag info">جديد</span>}
              </div>
              <div className="toolbar" style={{ marginTop: 12 }}>
                {n.linkPath && (
                  <Link className="btn small primary" href={n.linkPath}>
                    فتح التحديث
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    className="btn small"
                    onClick={() =>
                      mark.mutate({ id: n.id }, { onSuccess: () => refetch() })
                    }
                  >
                    تحديد كمقروء
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="أنت على اطلاع"
          body="لا توجد إشعارات جديدة."
          icon={Bell}
        />
      )}
    </div>
  );
}
function Profile() {
  const {
    data: user,
    isLoading,
    error,
    refetch,
  } = useGetCurrentUser({ query: { retry: false } });
  const profile = useUpdateProfile();
  const pass = useChangePassword();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [ok, setOk] = useState("");
  useEffect(() => {
    if (user) {
      setName(user.fullName);
      setEmail(user.email || "");
    }
  }, [user]);
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error || !user)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">إعدادات الحساب</div>
          <h1 className="title">الملف الشخصي</h1>
          <p className="sub">تحديث معلومات الحساب وكلمة المرور.</p>
        </div>
      </div>
      {ok && <div className="alert success">{ok}</div>}
      <div className="split">
        <section className="card">
          <h2>معلومات الحساب</h2>
          <Field label="الاسم الكامل">
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="رقم الهاتف">
            <input dir="ltr" value={user.phone} disabled />
          </Field>
          <Field label="البريد الإلكتروني">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="نوع الحساب">
            <input
              value={
                user.role === "REPORTER"
                  ? "مبلّغ"
                  : user.role === "AUTHORITY"
                    ? "جهة مختصة"
                    : "مدير النظام"
              }
              disabled
            />
          </Field>
          <button
            className="btn primary"
            disabled={profile.isPending}
            onClick={() =>
              profile.mutate(
                { data: { fullName: name, email: email || null } },
                {
                  onSuccess: () => {
                    setOk("تم تحديث الملف الشخصي.");
                    refetch();
                  },
                },
              )
            }
          >
            حفظ التغييرات
          </button>
        </section>
        <section className="card">
          <h2>
            <KeyRound
              size={19}
              style={{ verticalAlign: "middle", marginLeft: 8 }}
            />{" "}
            تغيير كلمة المرور
          </h2>
          <Field label="كلمة المرور الحالية">
            <input
              type="password"
              value={pw.currentPassword}
              onChange={(e) =>
                setPw({ ...pw, currentPassword: e.target.value })
              }
            />
          </Field>
          <Field label="كلمة المرور الجديدة" hint="ثمانية أحرف على الأقل">
            <input
              type="password"
              minLength={8}
              value={pw.newPassword}
              onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
            />
          </Field>
          <button
            className="btn"
            disabled={pass.isPending || pw.newPassword.length < 8}
            onClick={() =>
              pass.mutate(
                { data: pw },
                {
                  onSuccess: () => {
                    setPw({ currentPassword: "", newPassword: "" });
                    setOk("تم تغيير كلمة المرور بأمان.");
                  },
                },
              )
            }
          >
            تحديث كلمة المرور
          </button>
          <div className="privacy" style={{ marginTop: 18 }}>
            لا تشارك كلمة المرور أو رمز الدخول مع أي شخص.
          </div>
        </section>
      </div>
    </div>
  );
}
function AdminHome() {
  const { data: d, isLoading, error, refetch } = useGetAdminDashboard();
  const { data: reports } = useListReports({ page: 1, pageSize: 6 });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">إدارة المنصة</div>
          <h1 className="title">لوحة الإدارة</h1>
          <p className="sub">إدارة حسابات المستخدمين ومتابعة نشاط المنصة.</p>
        </div>
        <Link className="btn primary" href="/admin/users">
          <Users size={17} /> إدارة المستخدمين
        </Link>
      </div>
      <div className="stats">
        {[
          [
            "إجمالي المستخدمين",
            (d?.usersByRole?.REPORTER || 0) +
              (d?.usersByRole?.AUTHORITY || 0) +
              (d?.usersByRole?.ADMIN || 0),
          ],
          ["مبلّغون", d?.usersByRole?.REPORTER],
          ["جهات مختصة", d?.usersByRole?.AUTHORITY],
          ["البلاغات", d?.totalReports],
        ].map(([a, b]) => (
          <div className="stat" key={a}>
            <label>{a}</label>
            <strong>{b ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div className="grid">
        <div className="card" style={{ gridColumn: "span 4" }}>
          <h3>حسابات نشطة</h3>
          <strong className="title">{d?.activeUsers ?? 0}</strong>
        </div>
        <div className="card" style={{ gridColumn: "span 4" }}>
          <h3>حسابات موقوفة</h3>
          <strong className="title">{d?.disabledUsers ?? 0}</strong>
        </div>
        <div className="card" style={{ gridColumn: "span 4" }}>
          <h3>سياسة الصلاحيات</h3>
          <p className="sub">عرض توضيحي للأدوار وحدود الوصول.</p>
          <Link href="/admin/permissions" className="btn small">
            عرض المصفوفة <ChevronLeft size={14} />
          </Link>
        </div>
        <div className="card" style={{ gridColumn: "span 12" }}>
          <div className="sectionhead" style={{ margin: "0 0 12px" }}>
            <h3>ملخص البلاغات الحديثة</h3>
          </div>
          {reports?.items?.length ? (
            <div className="tablewrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>المرجع</th>
                    <th>الشخص</th>
                    <th>المحافظة</th>
                    <th>الحالة</th>
                    <th>الملخص</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.items.map((report) => (
                    <tr key={report.id}>
                      <td>{report.referenceCode}</td>
                      <td>{report.personName}</td>
                      <td>{report.governorate}</td>
                      <td>
                        <Status value={report.status} />
                      </td>
                      <td>
                        <Link
                          className="btn small"
                          href={`/admin/reports/${report.id}`}
                        >
                          عرض للطباعة
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="لا توجد بلاغات" body="سيظهر ملخص البلاغ عند تسجيله." />
          )}
        </div>
        <div className="card" style={{ gridColumn: "span 12" }}>
          <h3>آخر النشاطات</h3>
          {d?.recentActivity?.length ? (
            <div className="timeline">
              {d.recentActivity.map((a) => (
                <div key={a.id} className="timelineitem">
                  <strong>{a.summary}</strong>
                  <small>
                    {a.actorName} · {fmtDate(a.createdAt)}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="sub">لا توجد نشاطات حديثة.</p>
          )}
        </div>
      </div>
    </div>
  );
}
function AdminReportSummary() {
  const { id = "" } = useParams();
  const { data: report, isLoading, error, refetch } = useGetReport(id, {
    query: { queryKey: ["/api/reports", id], enabled: !!id },
  });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error || !report)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  return (
    <div className="page">
      <div className="toolbar no-print">
        <Link className="btn small" href="/admin">
          العودة للوحة الإدارة
        </Link>
        <button className="btn" onClick={() => window.print()}>
          <Printer size={16} /> طباعة الملخص
        </button>
      </div>
      <div className="sectionhead">
        <div>
          <div className="eyebrow">
            {report.referenceCode} ·{" "}
            {report.reportType === "MISSING" ? "مفقود" : "شخص عُثر عليه"}
          </div>
          <h1 className="title">{report.personName}</h1>
        </div>
        <Status value={report.status} />
      </div>
      <section className="card">
        <h2>ملخص البلاغ</h2>
        <div className="formgrid">
          {[
            ["العمر", report.age === null ? "غير محدد" : `${report.age} سنة`],
            ["الجنس", genderLabel(report.gender)],
            ["المحافظة", report.governorate],
            ["العنوان", report.address],
            ["تاريخ الواقعة", fmtDate(report.incidentDate)],
            ["اسم المبلّغ", report.contactName],
            ["هاتف التواصل", report.contactPhone],
            ["رقم بديل", report.secondaryPhone || "غير محدد"],
            ["الملابس", report.clothing || "غير مذكور"],
            ["علامات مميزة", report.distinguishingMarks || "غير مذكور"],
            ["الحالة الصحية", report.healthCondition || "غير مذكور"],
          ].map(([label, value]) => (
            <Info key={String(label)} label={String(label)} value={String(value)} />
          ))}
        </div>
        {report.photos?.length ? (
          <img
            className="detailphoto"
            src={`/api/storage${report.photos.find((photo) => photo.isPrimary)?.fileUrl ?? report.photos[0].fileUrl}`}
            alt={`صورة البلاغ ${report.referenceCode}`}
          />
        ) : null}
        <h3 style={{ marginTop: 20 }}>الموقع</h3>
        <OSMMap
          lat={report.latitude}
          lon={report.longitude}
          address={report.address}
        />
      </section>
    </div>
  );
}
function AdminUsers() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    role: "AUTHORITY" as "AUTHORITY" | "ADMIN",
  });
  const params = useMemo(
    () => ({
      page: 1,
      pageSize: 70,
      ...(search ? { search } : {}),
      ...(role ? { role: role as any } : {}),
    }),
    [search, role],
  );
  const { data, isLoading, error, refetch } = useListUsers(params);
  const create = useCreateUser();
  const status = useSetUserStatus();
  const archive = useArchiveUser();
  return (
    <div className="page">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">إدارة الحسابات</div>
          <h1 className="title">المستخدمون</h1>
        </div>
        <button className="btn primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> إنشاء حساب جهة
        </button>
      </div>
      <div className="card toolbar">
        <input
          className="searchbox"
          placeholder="بحث بالاسم أو الهاتف"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="searchbox"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="">كل الأدوار</option>
          <option value="REPORTER">مبلّغ</option>
          <option value="AUTHORITY">جهة مختصة</option>
          <option value="ADMIN">مدير</option>
        </select>
      </div>
      {isLoading ? (
        <Busy />
      ) : error ? (
        <Failure retry={() => refetch()} />
      ) : data?.items?.length ? (
        <div className="card tablewrap" style={{ marginTop: 15 }}>
          <table className="table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>الهاتف</th>
                <th>الدور</th>
                <th>الحالة</th>
                <th>انضم في</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link href={`/admin/users/${u.id}`}>{u.fullName}</Link>
                  </td>
                  <td dir="ltr">{u.phone}</td>
                  <td>
                    {u.role === "REPORTER"
                      ? "مبلّغ"
                      : u.role === "AUTHORITY"
                        ? "جهة مختصة"
                        : "مدير"}
                  </td>
                  <td>
                    <span
                      className={`tag ${u.isActive ? "success" : "danger"}`}
                    >
                      {u.isActive ? "نشط" : "موقوف"}
                      {u.isArchived ? " · مؤرشف" : ""}
                    </span>
                  </td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td>
                    <div className="toolbar">
                      <Link className="btn small" href={`/admin/users/${u.id}`}>
                        إدارة
                      </Link>
                      <button
                        className="btn small"
                        onClick={() => {
                          if (
                            confirm(
                              u.isActive
                                ? "إيقاف هذا الحساب؟"
                                : "إعادة تفعيل الحساب؟",
                            )
                          )
                            status.mutate(
                              { id: u.id, data: { isActive: !u.isActive } },
                              { onSuccess: () => refetch() },
                            );
                        }}
                      >
                        {u.isActive ? "إيقاف" : "تفعيل"}
                      </button>
                      <button
                        className="btn danger small"
                        onClick={() => {
                          if (confirm("أرشفة الحساب؟"))
                            archive.mutate(
                              { id: u.id },
                              { onSuccess: () => refetch() },
                            );
                        }}
                      >
                        <Archive size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="لا يوجد مستخدمون مطابقون" />
      )}
      {createOpen && (
        <div className="modalback" onClick={() => setCreateOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modalhead">
              <h2>إنشاء حساب إداري</h2>
              <button className="iconbtn" onClick={() => setCreateOpen(false)}>
                <X />
              </button>
            </div>
            <p className="sub">إنشاء حساب لجهة مختصة أو مدير منصة.</p>
            <Field label="الاسم الكامل">
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </Field>
            <Field label="رقم الهاتف اليمني">
              <input
                dir="ltr"
                value={form.phone}
                placeholder="+9677XXXXXXXX"
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
            <Field label="البريد الإلكتروني">
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="كلمة مرور مؤقتة">
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
            <Field label="الدور">
              <select
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as any })
                }
              >
                <option value="AUTHORITY">جهة مختصة</option>
                <option value="ADMIN">مدير</option>
              </select>
            </Field>
            <button
              className="btn primary"
              disabled={create.isPending}
              onClick={() => {
                if (!phoneValid(form.phone)) {
                  alert("رقم الهاتف اليمني غير صحيح");
                  return;
                }
                create.mutate(
                  { data: { ...form, email: form.email || null } },
                  {
                    onSuccess: () => {
                      setCreateOpen(false);
                      refetch();
                    },
                  },
                );
              }}
            >
              {create.isPending ? "جارٍ الإنشاء" : "إنشاء الحساب"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
function AdminUserDetail() {
  const { id = "" } = useParams();
  const {
    data: user,
    isLoading,
    error,
    refetch,
  } = useGetUser(id, {
    query: { queryKey: getGetUserQueryKey(id), enabled: !!id },
  });
  const update = useUpdateUser();
  const status = useSetUserStatus();
  const archive = useArchiveUser();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("REPORTER");
  useEffect(() => {
    if (user) {
      setName(user.fullName);
      setEmail(user.email || "");
      setRole(user.role);
    }
  }, [user]);
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (error || !user)
    return (
      <div className="page">
        <Failure retry={() => refetch()} />
      </div>
    );
  return (
    <div className="page">
      <Link href="/admin/users" className="btn small">
        عودة للمستخدمين
      </Link>
      <div className="sectionhead">
        <div>
          <div className="eyebrow">إدارة حساب</div>
          <h1 className="title">{user.fullName}</h1>
          <p className="sub" dir="ltr">
            {user.phone}
          </p>
        </div>
        <span className={`tag ${user.isActive ? "success" : "danger"}`}>
          {user.isActive ? "نشط" : "موقوف"}
        </span>
      </div>
      <div className="card" style={{ maxWidth: 700 }}>
        <Field label="الاسم">
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="البريد الإلكتروني">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="الدور">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="REPORTER">مبلّغ</option>
            <option value="AUTHORITY">جهة مختصة</option>
            <option value="ADMIN">مدير</option>
          </select>
        </Field>
        <div className="toolbar">
          <button
            className="btn primary"
            disabled={update.isPending}
            onClick={() => {
              if (
                role !== user.role &&
                !confirm("تأكيد تغيير دور هذا المستخدم؟")
              ) {
                return;
              }
              update.mutate(
                {
                  id,
                  data: {
                    fullName: name,
                    email: email || null,
                    role: role as any,
                  },
                },
                { onSuccess: () => refetch() },
              );
            }}
          >
            حفظ التغييرات
          </button>
          <button
            className="btn"
            onClick={() => {
              if (confirm(user.isActive ? "إيقاف الحساب؟" : "تفعيل الحساب؟"))
                status.mutate(
                  { id, data: { isActive: !user.isActive } },
                  { onSuccess: () => refetch() },
                );
            }}
          >
            {user.isActive ? "إيقاف الحساب" : "تفعيل الحساب"}
          </button>
          <button
            className="btn danger"
            onClick={() => {
              if (confirm("أرشفة الحساب؟ هذا الإجراء حساس."))
                archive.mutate({ id }, { onSuccess: () => refetch() });
            }}
          >
            أرشفة الحساب
          </button>
        </div>
        <div className="alert">
          الدور يحدد الوصول إلى بيانات النظام. لا تمنح صلاحية إدارية إلا
          للمخولين.
        </div>
      </div>
    </div>
  );
}
function PermissionMatrix() {
  const rows = [
    ["استعراض البلاغات المعتمدة", "نعم", "نعم", "نعم"],
    ["تقديم بلاغ ومتابعته", "نعم", "—", "—"],
    ["عرض بيانات التواصل السرية", "بياناته فقط", "حسب التكليف", "إدارة النظام"],
    ["مراجعة البلاغات وتغيير حالتها", "—", "نعم", "إشراف"],
    ["إضافة إفادة ميدانية ورسائل", "بلاغاته", "نعم", "إشراف"],
    ["إدارة حسابات المستخدمين", "—", "—", "نعم"],
    ["تعديل أدوار النظام", "—", "—", "نعم"],
  ];
  return (
    <div className="page">
      <div className="eyebrow">سياسة وصول</div>
      <h1 className="title">مصفوفة الصلاحيات</h1>
      <p className="sub">
        توضيح للأدوار المتاحة في النظام. هذه الصفحة مرجعية فقط ولا تغيّر
        الصلاحيات.
      </p>
      <div className="alert">
        <ShieldCheck
          size={16}
          style={{ verticalAlign: "middle", marginLeft: 7 }}
        />{" "}
        تُطبق الصلاحيات الفعلية من الخادم بناءً على دور الحساب وحالة المستخدم.
      </div>
      <div className="card tablewrap" style={{ marginTop: 18 }}>
        <table className="table">
          <thead>
            <tr>
              <th>الإجراء</th>
              <th>مبلّغ</th>
              <th>جهة مختصة</th>
              <th>مدير</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([a, b, c, d]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{b}</td>
                <td>{c}</td>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid" style={{ marginTop: 18 }}>
        {[
          ["مبلّغ", "يسجل بلاغاته الخاصة ويتابعها ويتواصل بشأنها فقط."],
          [
            "جهة مختصة",
            "تراجع البلاغات وتدير الإفادات والمطابقات وفق الاختصاص.",
          ],
          [
            "مدير",
            "يدير حسابات المنصة وأدوارها، مع بقاء مراجعة الحالات للجهات المختصة.",
          ],
        ].map(([a, b]) => (
          <div className="card feature" key={a}>
            <div className="featureicon">
              <Shield />
            </div>
            <div>
              <h3>{a}</h3>
              <p>{b}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function RoleGate({
  role,
  children,
}: {
  role: "AUTHORITY" | "ADMIN";
  children: ReactNode;
}) {
  const { data: user, isLoading } = useGetCurrentUser({
    query: { retry: false },
  });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (!user)
    return (
      <div className="page">
        <div className="card empty">
          <LockKeyhole size={36} />
          <h2>يلزم تسجيل الدخول</h2>
          <Link className="btn primary" href="/login">
            تسجيل الدخول
          </Link>
        </div>
      </div>
    );
  if (user.role !== role)
    return (
      <div className="page">
        <div className="card empty">
          <Shield size={36} />
          <h2>هذه الصفحة غير متاحة لهذا الحساب</h2>
          <Link className="btn" href="/">
            العودة للرئيسية
          </Link>
        </div>
      </div>
    );
  return <>{children}</>;
}
function ReporterGate({
  children,
  reporterOnly = false,
}: {
  children: ReactNode;
  reporterOnly?: boolean;
}) {
  const { data: user, isLoading } = useGetCurrentUser({
    query: { retry: false },
  });
  if (isLoading)
    return (
      <div className="page">
        <Busy />
      </div>
    );
  if (!user)
    return (
      <div className="page">
        <div className="authwrap">
          <div className="card empty">
            <LockKeyhole size={36} />
            <h2>سجّل الدخول لتقديم بلاغ</h2>
            <p>أنشئ حساباً آمناً أو سجّل الدخول لمتابعة البلاغ.</p>
            <Link className="btn primary" href="/login">
              تسجيل الدخول
            </Link>
            <Link className="btn" href="/register">
              إنشاء حساب مبلّغ
            </Link>
          </div>
        </div>
      </div>
    );
  const allowed = reporterOnly
    ? user.role === "REPORTER"
    : user.role === "REPORTER" || user.role === "AUTHORITY";
  if (!allowed)
    return (
      <div className="page">
        <div className="card empty">
          <Shield size={36} />
          <h2>تقديم البلاغ متاح لحسابات المبلّغين</h2>
        </div>
      </div>
    );
  return <>{children}</>;
}
function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}
function AppRouter() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={PublicHome} />
          <Route path="/reports" component={PublicReports} />
          <Route path="/reports/:id" component={PublicDetail} />
          <Route path="/login">
            <Auth />
          </Route>
          <Route path="/register">
            <Auth register />
          </Route>
          <Route path="/report/new">
            <ReporterGate>
              <ReportCreate />
            </ReporterGate>
          </Route>
          <Route path="/my-reports">
            <ReporterGate reporterOnly>
              <MyReports />
            </ReporterGate>
          </Route>
          <Route path="/my-reports/:id">
            <ReporterGate reporterOnly>
              <MyReportDetail />
            </ReporterGate>
          </Route>
          <Route path="/profile">
            <Profile />
          </Route>
          <Route path="/notifications">
            <Notifications />
          </Route>
          <Route path="/authority">
            <RoleGate role="AUTHORITY">
              <AuthorityHome />
            </RoleGate>
          </Route>
          <Route path="/authority/reports">
            <RoleGate role="AUTHORITY">
              <AuthorityReports />
            </RoleGate>
          </Route>
          <Route path="/authority/reports/:id">
            <RoleGate role="AUTHORITY">
              <AuthorityReportDetail />
            </RoleGate>
          </Route>
          <Route path="/authority/matches">
            <RoleGate role="AUTHORITY">
              <AuthorityMatches />
            </RoleGate>
          </Route>
          <Route path="/authority/map">
            <RoleGate role="AUTHORITY">
              <AuthorityMap />
            </RoleGate>
          </Route>
          <Route path="/authority/messages">
            <RoleGate role="AUTHORITY">
              <AuthorityMessages />
            </RoleGate>
          </Route>
          <Route path="/admin">
            <RoleGate role="ADMIN">
              <AdminHome />
            </RoleGate>
          </Route>
          <Route path="/admin/users">
            <RoleGate role="ADMIN">
              <AdminUsers />
            </RoleGate>
          </Route>
          <Route path="/admin/users/:id">
            <RoleGate role="ADMIN">
              <AdminUserDetail />
            </RoleGate>
          </Route>
          <Route path="/admin/permissions">
            <RoleGate role="ADMIN">
              <PermissionMatrix />
            </RoleGate>
          </Route>
          <Route>
            <div className="page notfound">
              <h1>الصفحة غير موجودة</h1>
              <p className="sub">
                تحقق من الرابط أو انتقل إلى الصفحة الرئيسية.
              </p>
              <Link className="btn primary" href="/">
                العودة للرئيسية
              </Link>
            </div>
          </Route>
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRouter />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
export default App;
