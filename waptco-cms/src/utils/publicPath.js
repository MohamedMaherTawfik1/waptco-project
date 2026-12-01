const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function publicPath(path) {
  if (!path || /^(?:https?:|data:|blob:)/.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const stripped = normalized.replace(/^\/crm-skybridge(?=\/|$)/, "");
  return `${basePath}${stripped}`;
}

export function resolveUploadUrl(url) {
  if (!url) return "";
  if (/^(?:https?:|data:|blob:)/.test(url)) return url;
  const backendOrigin = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3020").replace(/\/api\/v1.*$/, "");
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${backendOrigin}${cleanPath}`;
}
