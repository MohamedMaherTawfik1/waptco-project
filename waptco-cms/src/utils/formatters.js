export function formatDate(dateStr, locale = "en") {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(locale === "ar" ? "ar-SA" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Riyadh",
    });
  } catch {
    return String(dateStr);
  }
}

export function formatDateTime(dateStr, locale = "en") {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Riyadh",
    }).format(d);
  } catch {
    return String(dateStr);
  }
}

export function formatLastSignIn(value, locale = "en") {
  const neverLabel = locale === "ar" ? "لم يسجل الدخول بعد" : "Never";
  if (!value) return neverLabel;
  const d = new Date(value);
  if (isNaN(d.getTime())) return neverLabel;
  return formatDateTime(d.toISOString(), locale);
}
