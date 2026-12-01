import { sanitizeRichText } from './sanitize-rich-text';

const SKIP_KEYS = new Set([
  'password',
  'passwordConfirmation',
  'confirmPassword',
  'newPassword',
  'currentPassword',
  'token',
]);

/** A real tag such as <script> or </b>, not a bare "a < b". */
const HTML_TAG = /<\s*\/?\s*[a-zA-Z][^>]*>/;

export class HtmlNotAllowedError extends Error {
  constructor(public readonly field: string) {
    super(`HTML is not allowed in ${field}`);
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function isLocalizedRichText(
  key: string,
  value: unknown,
): value is { en?: unknown; ar?: unknown } {
  return key === 'body' && isPlainObject(value);
}

/**
 * Reject HTML tags in plain-text fields. Post `body.{en,ar}` is the only
 * rich-text value and is allowlisted instead. Multipart `payload` JSON is
 * parsed, cleaned, and written back. Call this after Multer has filled
 * req.body (SanitizeBodyPipe); express middleware runs too early.
 */
export function sanitizeRequestBody(value: unknown, path = ''): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      const field = `${path}[${index}]`;
      if (typeof item === 'string') {
        assertPlainText(item, field);
        return;
      }
      sanitizeRequestBody(item, field);
    });
    return;
  }

  if (!isPlainObject(value)) return;

  if (typeof value.payload === 'string') {
    const trimmed = value.payload.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(value.payload);
      } catch {
        return;
      }
      sanitizeRequestBody(parsed, '');
      value.payload = JSON.stringify(parsed);
    }
  }

  for (const [key, child] of Object.entries(value)) {
    if (key === 'payload' && typeof child === 'string') continue;
    if (SKIP_KEYS.has(key)) continue;

    const field = path ? `${path}.${key}` : key;

    if (typeof child === 'string') {
      assertPlainText(child, field);
      continue;
    }

    if (isLocalizedRichText(key, child)) {
      if (typeof child.en === 'string') child.en = sanitizeRichText(child.en);
      if (typeof child.ar === 'string') child.ar = sanitizeRichText(child.ar);
      continue;
    }

    sanitizeRequestBody(child, field);
  }
}

function assertPlainText(value: string, field: string) {
  if (HTML_TAG.test(value)) {
    throw new HtmlNotAllowedError(field);
  }
}
