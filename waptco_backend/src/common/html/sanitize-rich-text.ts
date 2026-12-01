import sanitizeHtml from 'sanitize-html';

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'h2',
    'h3',
    'ul',
    'ol',
    'li',
    'blockquote',
    'a',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: {
    a: ['http', 'https', 'mailto'],
  },
  transformTags: {
    a: (_tagName, attribs) => {
      const next: sanitizeHtml.Attributes = {
        rel: 'noopener noreferrer',
      };
      if (attribs.href) next.href = attribs.href;
      if (attribs.target === '_blank') next.target = '_blank';
      return { tagName: 'a', attribs: next };
    },
  },
};

export function sanitizeRichText(input: string | null | undefined): string {
  return sanitizeHtml(input ?? '', OPTIONS);
}

export function sanitizeLocalizedRichText<
  T extends { en?: string | null; ar?: string | null } | null | undefined,
>(value: T): T {
  if (!value) return value;
  return {
    ...value,
    en: sanitizeRichText(value.en),
    ar: sanitizeRichText(value.ar),
  };
}
