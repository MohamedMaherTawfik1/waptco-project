import type { ServerResponse } from 'http';

// Applies to stored media only. Sandboxing blocks active SVG/PDF content while
// preserving existing image URLs and leaving the Swagger UI unaffected.
export function setMediaSecurityHeaders(
  res: Pick<ServerResponse, 'setHeader'>,
): void {
  res.setHeader(
    'Content-Security-Policy',
    "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
}
