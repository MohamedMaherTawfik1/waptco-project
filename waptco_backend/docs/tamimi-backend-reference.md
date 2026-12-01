# مرجع tamimi_backend

هذه الوثيقة وملفات الموديولات مبنية على قراءة المصدر داخل `tamimi_backend`؛ لم تُشغّل endpoints المرجع أو migrations للتحقق من سلوكها. الأرقام تشير إلى ملفات المشروع المرجعي. فهارس الموديولات آلية وليست وصفًا مكتملًا لكل فرع تنفيذ؛ أي تفصيل غير موضح فيها غير مؤكد حتى مراجعة جسم الدالة المشار إليه.

## التشغيل ودورة الطلب

`src/main.ts:16–32` ينشئ Nest Express ويضبط prefix `api/v1/admin`؛ Swagger اختياري على `/docs` (`main.ts:119–140`). Helmet وcookie parser وفلتر origin وCORS في `main.ts:33–98`؛ توجد معاملة خاصة لمسار `pages/public/call-to-action`. الملفات الثابتة تحت `/uploads/` (`main.ts:109–115`). ValidationPipe عام يحوّل ويحظر الحقول الزائدة (`main.ts:100–107`). `src/app.module.ts:80–87` يسجل filter، sanitize pipe، response interceptor ثم guards: Throttler، SessionAuth، CSRF، Permissions. ترتيب تسجيل هذه المكونات ظاهر؛ ترتيب Nest التنفيذي العابر لأنواع المكونات وتداخل الاستثناءات يحتاج تحقق وقت التشغيل. الـ multipart في features مثل clients يحلل `payload` JSON ويجري validation يدويًا، بخلاف DTO JSON المعتاد (`src/modules/clients/clients.controller.ts:74–98,172–211`).

`src/common/interceptors/response-envelope.interceptor.ts:10–28` يترك `{data}` أو `{meta}` كما هو ويغلف القيم الأخرى في `{data}`، ويمرر null/undefined. `src/common/filters/http-exception.filter.ts` يحول الاستثناءات إلى `{error:{code,fields?}}`، ويعالج validation و429 وتعارضات قاعدة البيانات. تفاصيل الترجمة في `src/common/i18n/`.

## الإعدادات والبيانات

`src/config/configuration.ts` و`env.validation.ts` يقرآن: `APP_ENV`, `APP_PORT`, `PORT`, `APP_URL`, `FRONTEND_ORIGINS`, `SWAGGER_ENABLED` للتطبيق؛ `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` للاتصال؛ `COOKIE_NAME`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `COOKIE_DOMAIN`, `COOKIE_PARTITIONED` للكوكي؛ `SESSION_TTL_MINUTES`, `SESSION_IDLE_MINUTES` للجلسة؛ `UPLOAD_ROOT`, `UPLOAD_MAX_BYTES` للرفع؛ `RATE_LIMIT_TTL`, `RATE_LIMIT_LIMIT`, `LOGIN_RATE_LIMIT_LIMIT` للحدود؛ و`SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, `SUPER_ADMIN_NAME` للتهيئة. يظهر limit تسجيل الدخول ثابتًا في controller (`src/modules/auth/auth.controller.ts:34–36`)؛ استخدام إعداد loginLimit هناك غير ظاهر.

TypeORM/MySQL في `src/app.module.ts:49–61`: تحميل entities المسجلة تلقائيًا و`synchronize: false`. CLI في `src/database/data-source.ts:24–35` يستخدم glob للـ entities والـ migrations. ملفات migrations في `src/database/migrations/`، والأوامر في `package.json:23–29`. عند بدء admins، `BootstrapService.onModuleInit` يضيف الصلاحيات ويضمن دورًا وحسابًا إداريًا مشروطًا (`src/modules/admins/bootstrap.service.ts:29–93`).

## الجلسات والصلاحيات

`AuthController.login` عام ويتجاوز CSRF ويطبق حدًا على الطلبات؛ يستدعي `AuthService.login` ويضع cookie ويرجع بيانات المستخدم وCSRF (`src/modules/auth/auth.controller.ts:30–48`). يتحقق service من الحساب وكلمة المرور ويحدثه وينشئ جلسة (`src/modules/auth/auth.service.ts:34–55`). `SessionService.create` يحفظ hash لمعرف الجلسة وCSRF وبيانات وصفية وتاريخ الانتهاء؛ `findValid` يحذف المنتهية أو الخاملة ويحدّث آخر نشاط (`src/modules/auth/session.service.ts:22–74`). logout يحذف الجلسة ويمسح cookie (`auth.controller.ts:50–63`؛ `auth.service.ts:58–60`). cookie مهيأ HttpOnly وخصائصه من الإعدادات (`auth.controller.ts:99–145`).

`forgotPassword` ينشئ reset token مجزأً بصلاحية محدودة، ويسجل رابط إعادة الضبط في log؛ لا يظهر إرسال بريد في هذه الدالة (`auth.service.ts:62–85`). `resetPassword` يفحص الرمز ويحدث كلمة المرور ويضع علامة الاستخدام (`auth.service.ts:87–112`). `@Public` و`@SkipCsrf` يضعان metadata في `src/common/decorators/`؛ تقرؤها guards في `src/modules/auth/guards/`. الصلاحيات تأتي من `@RequirePermissions` والأدوار المرتبطة بالـ admin؛ Super Admin يعامل وفق `permissions.guard.ts`. راجع صفحة auth للتعريفات والمسارات.

## المكونات المشتركة

`src/common/dto/` للمترجمات والقوائم؛ `validators/` للتحقق من الهاتف؛ `html/` لتنظيف body وrich text؛ `errors/`, `filters/`, `interceptors/`, `i18n/` للأخطاء والاستجابات والترجمة؛ `utils/pagination.util.ts` و`display-order.util.ts` للقوائم والترتيب؛ `storage/` لتخزين القرص وفحص النوع والتواقيع والصور ورؤوس الوسائط. `StorageModule` عام (`storage.module.ts:4–9`) وتستخدمه services مثل clients وcompanies وprojects. `current-admin.decorator.ts` يعتمد على AdminEntity، و`swagger/extra-models.ts` يستورد DTOs من features، واختبار media-security يستورد pages وfiles؛ لذلك لم تُنقل هذه الملفات للأساس الحالي.

## تتبع Client

`POST /api/v1/admin/clients`: `ClientsController.create` يشترط `clients:write` ويستقبل multipart وشعارًا اختياريًا ويحلل DTO (`src/modules/clients/clients.controller.ts:74–98,172–211`). `ClientInputDto` يحدد التحقق (`dto/client.dto.ts:54–98`). `ClientsService.create` يتحقق من الصناعة ويضبط الترتيب داخل transaction، ثم ينشئ ويحفظ الـ entity، ثم يحفظ الشعار ومساره بحفظ ثان، ويرجع `get` (`clients.service.ts:119–166`). الـ transaction الخاصة بالترتيب تنتهي قبل حفظ العميل؛ عملية إنشاء العميل والملف ليست transaction واحدة. الجدول والعلاقة في `entities/client.entity.ts:14–30`.

## فهرس موديولات المرجع

- [admins](tamimi/modules/admins.md)
- [applications](tamimi/modules/applications.md)
- [auth](tamimi/modules/auth.md)
- [certificates](tamimi/modules/certificates.md)
- [clients](tamimi/modules/clients.md)
- [companies](tamimi/modules/companies.md)
- [downloads](tamimi/modules/downloads.md)
- [files](tamimi/modules/files.md)
- [industries](tamimi/modules/industries.md)
- [jobs](tamimi/modules/jobs.md)
- [messages](tamimi/modules/messages.md)
- [pages](tamimi/modules/pages.md)
- [posts](tamimi/modules/posts.md)
- [projects](tamimi/modules/projects.md)
- [seo](tamimi/modules/seo.md)
- [settings](tamimi/modules/settings.md)

## تفاصيل تنفيذية مشتركة ومراجعة المطابقة

في المرجع، الـ global guards المسجلة في `src/app.module.ts:84–87` تعمل على الطلبات وفق ترتيب تسجيلها: rate limiting، ثم الجلسة، ثم CSRF، ثم الصلاحيات. `SessionAuthGuard` يسمح للعام دون جلسة صالحة، ويضع المدير والجلسة على الطلب عند توفر جلسة صالحة (`src/modules/auth/guards/session-auth.guard.ts:29–52`). فحص CSRF يتجاوز GET وHEAD وOPTIONS، و`@Public` و`@SkipCsrf`؛ أما الطلب المحمي غير الآمن فيحتاج session وheader مطابقًا (`src/modules/auth/guards/csrf.guard.ts:25–59`). `PermissionsGuard` يعفي العام، ويسمح عند غياب متطلبات صلاحية، ويعفي الدور super، وإلا يشترط جميع الصلاحيات المعلنة (`src/modules/auth/guards/permissions.guard.ts:17–49`).

`PaginationQueryDto` يقبل `page`, `perPage`, `limit`, `q` كسلاسل اختيارية؛ ويضيف `TrashableListQueryDto` الحقل `trashed` الاختياري (`src/common/dto/pagination-query.dto.ts`). الدالة المشتركة `parsePaginationParams` تحوّل القيم رقميًا وتستخدم صفحة 1 وحجم 20 افتراضيًا وحدًا أقصى 100 وفق الوسائط الافتراضية (`src/common/utils/pagination.util.ts:16–29`)، مع ملاحظة أن كل controller قد يعالج query على نحو مختلف. `LocalizedRequiredDto` يتطلب سلسلتي `en` و`ar`، بينما الحقول في `LocalizedOptionalDto` اختيارية (`src/common/dto/localized.dto.ts`).

مسار login يبدأ بـ `LoginDto` الذي يفحص البريد وسلسلة كلمة المرور، ثم `AuthService.login` يبحث بالبريد بعد تحويله لحروف صغيرة مع الأدوار وصلاحياتها، ويتحقق من hash ويمنع غير النشط ويحدث آخر دخول (`src/modules/auth/dto/login.dto.ts:4–13`, `src/modules/auth/auth.service.ts:34–55`). بعدها تحفظ `SessionService.create` hash لمعرف الجلسة وCSRF وتنشئ وقت انتهاء، ويرسل controller cookie ويعيد بيانات `toMe` متضمنة CSRF (`src/modules/auth/session.service.ts:23–51`, `src/modules/auth/auth.controller.ts:37–48`, `src/modules/auth/auth.service.ts:115–147`). الاستعادة تسجل الرابط في log حسب التنفيذ الحالي؛ إرسال البريد غير موجود في الدالة المقروءة.

مطابقة آلية لعدد decorators HTTP مع عناوين الصفحات: admins 9، applications 5، auth 5، certificates 8، clients 9، companies 10، downloads 8، files 2، industries 9، jobs 8، messages 7، pages 9، posts 8، projects 8، seo 4، settings 2؛ المجموع **111**، منها مسارا files معرفان وغير مربوطين. مطابقة العدد لا تثبت اكتمال شرح كل فرع أو عقد كل استجابة. مقاطع الدوال في الصفحات تعرض الكود الداعم، وبعض التفسير التفصيلي للحقول المركبة والاستجابات والآثار الجانبية ما زال غير مكتمل ويجب الرجوع إلى المصدر للتحقق منه.

اختبار اتصال `waptco_backend` الكامل معلّق: في فحص 18 نوفمبر 2026 لم يكن MySQL يستجيب على `127.0.0.1:3306`. لم يُستخدم اتصال تميمي أو أي قاعدة بيانات قائمة.
