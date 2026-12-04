/** Stable error message keys → English */
export const messagesEn: Record<string, string> = {
  'errors.enquiry.required': 'This field is required.',
  'errors.enquiry.email': 'Enter a valid email address, for example name@company.com.',
  'errors.enquiry.form': 'Please complete the highlighted fields.',
  'errors.enquiry.invalid': 'Invalid value.',
  'errors.enquiry.type': 'Please select a valid enquiry type.',
  'errors.partner.logo_format': 'Logo must be a PNG, JPEG, JFIF, WebP, or SVG image.',
  'errors.partner.logo_required': 'Image is required.',
  'errors.partner.logo_size': 'Image is larger than 5 MB.',
  'errors.partner.logo_width': 'Logo must be at least 400 pixels wide.',
  'errors.partner.logo_transparency': 'Logo must have a transparent background.',
  'errors.partner.logo_invalid': 'Image is invalid, corrupted, or contains unsupported SVG content.',
  'errors.event.required':
    'Event details are required for events & exhibitions',
  'errors.event.start_required': 'Event start date is required',
  'errors.event.end_before_start':
    'Event end date must be on or after the start date',
  'errors.company.not_found': 'Company not found',
  'errors.company.name_max': 'Company name cannot exceed 100 characters',
  'errors.company.short_code_max':
    'Short name / code cannot exceed 12 characters',
  'errors.company.certification_invalid':
    'One or more certifications are not in the Certificates module',
  'errors.industry.not_found': 'Industry not found',
  'errors.payload.invalid_json': 'Invalid JSON payload',
  'errors.payload.invalid_post': 'Invalid post payload',
  'errors.payload.invalid_project': 'Invalid project payload',
  'errors.payload.invalid_client': 'Invalid client payload',
  'errors.payload.invalid_certificate': 'Invalid certificate payload',
  'errors.payload.invalid_company': 'Invalid company payload',
  'errors.payload.invalid_industry': 'Invalid industry payload',
  'errors.payload.invalid_job': 'Invalid job payload',
  'errors.file.required': 'File is required',
  'errors.slug.in_use':
    'This slug is already in use. Please enter a unique slug.',
  'errors.slug.required': 'Slug is required',
  'errors.restore.failed': 'Failed to restore record',
  'errors.job.has_applications':
    'Cannot purge job while applications are linked',
  'errors.job.not_found': 'Job not found',
  'errors.application.consent_required': 'Data-processing consent is required',
  'errors.payload.invalid_application': 'Invalid application payload',
  'errors.payload.invalid_message': 'Invalid message payload',
  'errors.payload.invalid_download': 'Invalid download payload',
  'errors.download.file_required': 'A PDF file is required',
  'errors.download.restore_failed': 'Failed to restore download',
  'errors.page.section_unknown': 'Unknown page section',
  'errors.page.section_invalid': 'Invalid section payload',
  'errors.page.sections_required': 'Sections object is required',
  'errors.page.introductory_heading_required':
    'Introductory heading is required',
  'errors.page.section_removed':
    'This section has been removed from the page catalog',
  'errors.page.our_values_max_cards':
    'Our Values section cannot have more than 4 cards',
  'errors.page.saudi_manufacturing_max_features':
    'Saudi Manufacturing section cannot have more than 4 features',
  'errors.url.invalid': 'Invalid URL format',
  'errors.mobile.invalid':
    'Mobile number must contain between 9 and 12 digits (0-9 only)',
  'errors.payload.invalid_seo': 'Invalid SEO payload',
  'errors.seo.url_slug_format': 'URL slug must start with /',
  'errors.payload.invalid_settings': 'Invalid settings payload',
  'errors.html.not_allowed': 'HTML tags are not allowed in this field',
};
