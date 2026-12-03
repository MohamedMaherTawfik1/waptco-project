export const PARTNER_LOGO_ACCEPT = "image/png,image/jpeg,image/jpg,image/pjpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.jfif,.webp,.svg";

const MIME_BY_EXTENSION = {
  ".png": ["image/png"],
  ".jpg": ["image/jpeg", "image/jpg"],
  ".jpeg": ["image/jpeg", "image/jpg"],
  ".jfif": ["image/jpeg", "image/jpg", "image/pjpeg"],
  ".webp": ["image/webp"],
  ".svg": ["image/svg+xml"],
};

export function isPartnerLogoFile(file) {
  const extension = String(file?.name || "").toLowerCase().match(/\.[^.]+$/)?.[0];
  const allowed = MIME_BY_EXTENSION[extension];
  const mime = String(file?.type || "").toLowerCase();
  return Boolean(allowed && (!mime || mime === "application/octet-stream" || allowed.includes(mime)));
}
