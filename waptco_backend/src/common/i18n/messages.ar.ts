/** Stable error message keys → Arabic */
export const messagesAr: Record<string, string> = {
  'errors.event.required': 'تفاصيل الفعالية مطلوبة للفعاليات والمعارض',
  'errors.event.start_required': 'تاريخ بدء الفعالية مطلوب',
  'errors.event.end_before_start':
    'يجب أن يكون تاريخ انتهاء الفعالية في نفس يوم البدء أو بعده',
  'errors.company.not_found': 'الشركة غير موجودة',
  'errors.company.name_max': 'اسم الشركة لا يمكن أن يتجاوز 100 حرف',
  'errors.company.short_code_max':
    'الاسم المختصر / الرمز لا يمكن أن يتجاوز 12 حرفًا',
  'errors.company.certification_invalid':
    'واحدة أو أكثر من الشهادات غير موجودة في قسم الشهادات',
  'errors.industry.not_found': 'القطاع غير موجود',
  'errors.payload.invalid_json': 'بيانات JSON غير صالحة',
  'errors.payload.invalid_post': 'بيانات المنشور غير صالحة',
  'errors.payload.invalid_project': 'بيانات المشروع غير صالحة',
  'errors.payload.invalid_client': 'بيانات العميل غير صالحة',
  'errors.payload.invalid_certificate': 'بيانات الشهادة غير صالحة',
  'errors.payload.invalid_company': 'بيانات الشركة غير صالحة',
  'errors.payload.invalid_industry': 'بيانات القطاع غير صالحة',
  'errors.payload.invalid_job': 'بيانات الوظيفة غير صالحة',
  'errors.file.required': 'الملف مطلوب',
  'errors.slug.in_use':
    'هذا الرابط التعريفي مستخدم بالفعل. يرجى إدخال رابط تعريفي فريد.',
  'errors.slug.required': 'الرابط التعريفي مطلوب',
  'errors.restore.failed': 'تعذّر استعادة السجل',
  'errors.job.has_applications':
    'لا يمكن حذف الوظيفة نهائيًا لوجود طلبات توظيف مرتبطة بها',
  'errors.job.not_found': 'الوظيفة غير موجودة',
  'errors.application.consent_required': 'الموافقة على معالجة البيانات مطلوبة',
  'errors.payload.invalid_application': 'بيانات طلب التوظيف غير صالحة',
  'errors.payload.invalid_message': 'بيانات الرسالة غير صالحة',
  'errors.payload.invalid_download': 'بيانات ملف التحميل غير صالحة',
  'errors.download.file_required': 'ملف PDF مطلوب',
  'errors.download.restore_failed': 'تعذّر استعادة ملف التحميل',
  'errors.page.section_unknown': 'قسم الصفحة غير معروف',
  'errors.page.section_invalid': 'بيانات القسم غير صالحة',
  'errors.page.sections_required': 'كائن الأقسام مطلوب',
  'errors.page.introductory_heading_required': 'العنوان التمهيدي مطلوب',
  'errors.page.section_removed': 'تمت إزالة هذا القسم من فهرس الصفحة',
  'errors.page.our_values_max_cards':
    'قسم قيمنا لا يمكن أن يحتوي على أكثر من 4 بطاقات',
  'errors.page.saudi_manufacturing_max_features':
    'قسم التصنيع والتوطين السعودي لا يمكن أن يحتوي على أكثر من 4 ميزات',
  'errors.url.invalid': 'صيغة الرابط غير صالحة',
  'errors.mobile.invalid': 'رقم الجوال يجب أن يتكون من 9 إلى 12 رقمًا فقط',
  'errors.payload.invalid_seo': 'بيانات تحسين محركات البحث غير صالحة',
  'errors.seo.url_slug_format': 'مسار الرابط يجب أن يبدأ بـ /',
  'errors.payload.invalid_settings': 'بيانات الإعدادات غير صالحة',
  'errors.html.not_allowed': 'وسوم HTML غير مسموح بها في هذا الحقل',
};
