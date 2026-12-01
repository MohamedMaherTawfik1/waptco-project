import { messagesAr } from './messages.ar';
import { messagesEn } from './messages.en';

export type AppLocale = 'en' | 'ar';

const catalogs: Record<AppLocale, Record<string, string>> = {
  en: messagesEn,
  ar: messagesAr,
};

/** Parse Accept-Language / X-Locale → en | ar (default en). */
export function resolveLocale(
  acceptLanguage?: string | string[] | null,
  xLocale?: string | string[] | null,
): AppLocale {
  const explicit = headerValue(xLocale)?.toLowerCase();
  if (explicit?.startsWith('ar')) return 'ar';
  if (explicit?.startsWith('en')) return 'en';

  const accept = headerValue(acceptLanguage)?.toLowerCase() || '';
  // "ar", "ar-SA", "ar,en;q=0.9"
  const primary = accept.split(',')[0]?.trim().split(';')[0]?.trim() || '';
  if (primary.startsWith('ar')) return 'ar';
  return 'en';
}

export function t(key: string, locale: AppLocale = 'en'): string {
  if (!key) return key;
  const catalog = catalogs[locale] || catalogs.en;
  return catalog[key] || catalogs.en[key] || key;
}

/** Translate field messages: keys like `errors.*` are localized; plain text passes through. */
export function localizeFields(
  fields: Record<string, string[] | string> | undefined,
  locale: AppLocale,
): Record<string, string[] | string> | undefined {
  if (!fields) return fields;
  const out: Record<string, string[] | string> = {};
  for (const [field, messages] of Object.entries(fields)) {
    if (typeof messages === 'string') {
      out[field] = messages.startsWith('errors.')
        ? t(messages, locale)
        : messages;
    } else if (Array.isArray(messages)) {
      out[field] = (messages || []).map((msg) =>
        typeof msg === 'string' && msg.startsWith('errors.')
          ? t(msg, locale)
          : msg,
      );
    } else {
      out[field] = messages;
    }
  }
  return out;
}

function headerValue(value?: string | string[] | null): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}
