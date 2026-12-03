# Activity Log: المرحلة الأولى

`ActivityLogModule` مسجل في `AppModule` ويصدّر `ActivityLogService` لموديولات التطبيق. توجد قراءتان HTTP محميتان بجلسة أدمن نشط وصلاحية `activity-log:read`. لا تُستقبل هوية الأدمن أو اسمه من body عام: على الموديول المستقبلي أخذها من الجلسة الموثوقة.

## تسجيل الأحداث

بعد نجاح العملية يستدعي الموديول `record({ type, adminId, adminName, itemId?, itemType?, itemName?, enquiryReference?, enquiryStatus? })`. يتحقق من UUID والحقول اللازمة ويكتب وقت الخادم؛ لا يقبل وقتًا من المستدعي. يحفظ الاسم والهوية وبيانات العنصر كلقطات مستقلة، ولا يوجد foreign key إلى حساب المدير، فيبقى السجل بعد تعطيل الحساب أو حذفه. `itemId` اختياري ويقبل معرّفًا نصيًا. الخطأ في حفظ السجل يُرجع للمستدعي؛ يمكن تمرير EntityManager الخاص بمعاملة العملية إلى record كوسيط ثانٍ ليتم تسجيل النشاط في نفس المعاملة؛ Enquiries يستخدم ذلك لتغيير الحالة اليدوي والحذف والاستعادة. الاستدعاء بلا manager مستقل عن معاملة المستدعي.

الأنواع المدعومة: `content_updated`, `partner_added`, `resource_added`, `partner_updated`, `resource_updated`, `item_deleted`, `item_restored`, `enquiry_status_changed_manual`, `enquiry_deleted`, `catalogue_row_added`, `catalogue_updated`, `seo_updated`, `admin_added`, `admin_updated`, `admin_deleted`. يشترط اسم العنصر لجميع الأنواع ما عدا حركتي الكتالوج وتغيير حالة الاستفسار؛ الحذف العام يشترط نوع العنصر، وتغيير حالة الاستفسار اليدوي يشترط الرقم المرجعي والحالة `New`, `Reviewed`, أو `Closed`. اسم النشاط `enquiry_status_changed_manual` مخصص للتغيير اليدوي؛ فتح استفسار وتحويله تلقائيًا من New إلى Reviewed يجب ألا يستدعي `record` مطلقًا. أنواع الحركات وحدها لا تستطيع إثبات مصدر التغيير؛ مسؤولية الربط والاختبار على موديول Enquiries المستقبلي. تصاغ الأوصاف في `describeActivity` وفق الصيغ الإنجليزية في المواصفات، باستخدام لقطة الاسم.

## القراءة والاحتفاظ

- `recent()` يعيد أحدث خمسة كحد أقصى، و`list({ adminId?, from?, to? })` يعيد `{ data, displayed, total, admins }`. `total` وخيارات الأدمنز من كل الحركات غير المنتهية قبل فلاتر القراءة؛ `displayed` بعد الفلاتر. تستخدم خيارات الأدمن أحدث اسم محفوظ لكل هوية في فترة الاحتفاظ، حتى إذا عُطّل الحساب أو حذف. لا توجد pagination أو export.
- الترتيب `occurredAt DESC, id DESC` لضمان ترتيب ثابت عند تساوي الوقت. العناصر تتضمن الوقت UTC ولقطة المدير وبيانات العنصر والوصف. تعرض الواجهة المستقبلية الوقت بتوقيت `Asia/Riyadh`.
- الحذف عند بلوغ العمر **30 × 24 ساعة**: عند `now` تُحذف أحداث `occurredAt <= now - 30d`. القراءة تستبعد نفس الحدود حتى قبل دورة الحذف. تخزن `datetime(3)` في MySQL؛ إعداد TypeORM في التطبيق وCLI هو `timezone: 'Z'`؛ يُضبط MySQL session على `+00:00` عند كل checkout من الـ pool، ويلزم التحقق من معنى البيانات التاريخية.
- عند تهيئة الموديول تُشغّل عملية حذف، ثم تتكرر كل ساعة طوال حياة التطبيق وتتوقف عند إغلاقه. فشل الحذف يُسجّل ويُعاد في الدورة التالية. في حالة توقف كل نسخ التطبيق لا تعمل المهمة، ثم تستأنف عند بدء نسخة؛ في النشر متعدد النسخ يمكن أن تنفذها أكثر من نسخة، والحذف متكرر بأمان.
- فلاتر `from` و`to` هي `YYYY-MM-DD` صالحة من يوم السعودية الحالي ناقص 30 يومًا حتى اليوم شاملًا، و`from <= to`. اليوم يُحوّل من منتصفه في السعودية إلى UTC؛ بداية `from` شاملة ونهاية `to` هي بداية اليوم التالي حصرية. يتم تقاطع هذه الحدود مع نافذة الاحتفاظ بالساعات؛ لذلك اليوم الأقدم قد يُعرض جزئيًا. السعودية ثابتة UTC+03:00 في سياسة هذه المرحلة. أخطاء الفلاتر ترفع 400.
- تنفذ MySQL الفلترة والترتيب والعدادات واختيار أحدث اسم لكل أدمن باستعلامات مستقلة. يعاد كل ما يطابق الفلاتر بلا pagination وقد تكون الاستجابة كبيرة. الاستعلامات منفصلة وقد تختلف النتائج عند التغيير المتزامن.

## عقد HTTP المحمي

- GET /api/v1/admin/activity-log مع adminId وfrom وto يرجع { data, displayed, total, admins }.
- GET /api/v1/admin/activity-log/recent يرجع { data }.
- المساران يحتاجان جلسة أدمن نشط؛ دور Admin الوحيد يملك `activity-log:read` وكافة صلاحيات الموديولات. بدون جلسة 401 والفلاتر غير الصحيحة 400. لا يحتاج GET إلى CSRF.
- هوية كاتب الأحداث المستقبلية تؤخذ من request.authSession.admin الموثوقة؛ لا يوجد endpoint لكتابة السجل.

## التحقق

اختبارات الوحدة تستخدم repository بديلًا ولا تثبت SQL أو سلوك MySQL. عند توفر قاعدة اختبار مستقلة شغّل migration عليها، واختبر الحفظ والقراءة والحذف الحقيقيين مع ضبط اتصال UTC. لا تشغّل migration على قاعدة تميمي.

## Historical timezone verification

Before deploying the TypeORM timezone change, compare the database's historical wall-clock values with trusted UTC instants from the same events (for example, an independently recorded audit event). `datetime` does not store an offset; the current server timezone alone cannot establish how old rows were written. Run these read-only queries in the target database:

```sql
SELECT @@global.time_zone, @@session.time_zone, @@system_time_zone,
       NOW(3), UTC_TIMESTAMP(3);
SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND DATA_TYPE IN ('datetime', 'timestamp')
ORDER BY TABLE_NAME, ORDINAL_POSITION;
SELECT occurred_at FROM activity_logs ORDER BY occurred_at DESC LIMIT 10;
```

Also record the historical Node process `TZ`, OS timezone, MySQL session timezone, prior TypeORM timezone and any changes in deployment history. Compare matching event instants without exposing user data. `CURRENT_TIMESTAMP` defaults use the MySQL session timezone. Preserve backups and determine a per-period conversion plan if historical conventions differ; do not reinterpret or rewrite rows based solely on the current settings.


## UTC connection policy

Both runtime and migration CLI inject `utcMysqlDriver` into TypeORM. It wraps mysql2 pool checkout and waits for `SET SESSION time_zone = '+00:00'` on each checkout, including reused connections, before returning the connection. Initialization errors destroy the connection and propagate to the caller. TypeORM `timezone: Z` controls JavaScript date conversion separately. This does not change MySQL global settings. Verify the behavior with multiple concurrent connections on the target MySQL server; local integration depends on an available MySQL instance. Existing `datetime` test rows written under another convention may appear shifted; no rows are converted by this configuration change.
