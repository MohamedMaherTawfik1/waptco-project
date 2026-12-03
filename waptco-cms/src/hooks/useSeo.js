"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import api, { getApiErrorMessage, sendMultipart, isConflictError } from "@/app/api/api";
import { t } from "@/lib/i18n";

export const SEO_KEYS = [
  "home",
  "about",
  "solutions",
  "industries",
  "partners",
  "resources",
  "contact",
];

export const TITLE_MAX = 51; // WAPTCO backend limit without " | WAPTCO"
export const DESC_MAX = 160;

export function getSeoPagePath(page, lang = "en") {
  const safeLang = lang === "ar" ? "ar" : "en";
  if (typeof page === "string") {
    return page === "home" ? `/${safeLang}/home` : `/${safeLang}/${page}/`;
  }
  const explicit = page?.paths?.[safeLang];
  if (explicit) return explicit;
  const key = page?.key || "home";
  return key === "home" ? `/${safeLang}/home` : `/${safeLang}/${key}/`;
}

export function countMissingSeoArabic(seo) {
  const titleAr =
    typeof seo?.metaTitle?.ar === "string" ? seo.metaTitle.ar.trim() : "";
  const descAr =
    typeof seo?.metaDescription?.ar === "string"
      ? seo.metaDescription.ar.trim()
      : "";
  return (titleAr ? 0 : 1) + (descAr ? 0 : 1);
}

export function buildSeoSavePayload(form = {}, imageFile = null) {
  return {
    metaTitle: {
      en: String(form?.metaTitle?.en || "").trim(),
      ar: String(form?.metaTitle?.ar || "").trim(),
    },
    metaDescription: {
      en: String(form?.metaDescription?.en || "").trim(),
      ar: String(form?.metaDescription?.ar || "").trim(),
    },
    image: imageFile ? undefined : (form?.image ?? null),
  };
}

export const computeSeoHealth = (metaTitle = "", metaDescription = "") => {
  const titleLen = String(metaTitle || "").trim().length;
  const descLen = String(metaDescription || "").trim().length;

  if (titleLen === 0 || descLen === 0) return "Missing";
  if (titleLen > TITLE_MAX || descLen > DESC_MAX) return "Warning";
  if (titleLen < 15 || descLen < 40) return "Warning";
  return "Good";
};

export function useSeoPages() {
  return useQuery({
    queryKey: ["seo"],
    queryFn: async () => {
      const res = await api.get("/seo");
      return res.data; // { data: [...], meta: { missingArabic } }
    },
  });
}

export function useSeoPage(key) {
  return useQuery({
    queryKey: ["seo", key],
    queryFn: async () => {
      if (!key) return null;
      const res = await api.get(`/seo/${key}`);
      return res.data?.data;
    },
    enabled: Boolean(key),
  });
}

export function useUpdateSeoPage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, payload, imageFile }) => {
      const files = {};
      if (imageFile) files.image = imageFile;
      const res = await sendMultipart("put", `/seo/${key}`, payload, files);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["seo", variables.key], saved);
        queryClient.setQueryData(["seo"], (current) =>
          current?.data
            ? { ...current, data: current.data.map((item) => item.key === variables.key ? saved : item) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["seo"] });
      queryClient.invalidateQueries({ queryKey: ["seo", variables.key] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.seo.updated", "SEO settings updated successfully"));
    },
    onError: (error) => {
      if (isConflictError(error)) {
        toast.error(
          t(
            "toast.seo.conflict",
            "This SEO record was modified in another session. Please reload the latest data."
          )
        );
      } else {
        toast.error(
          getApiErrorMessage(error, t("toast.seo.updateFailed", "Failed to update SEO settings"))
        );
      }
    },
  });
}

export function useRemoveSeoImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (key) => {
      const res = await api.delete(`/seo/${key}/image`);
      return res.data?.data;
    },
    onSuccess: (saved, key) => {
      if (saved) {
        queryClient.setQueryData(["seo", key], saved);
        queryClient.setQueryData(["seo"], (current) =>
          current?.data
            ? { ...current, data: current.data.map((item) => (item.key === key ? saved : item)) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["seo"] });
      queryClient.invalidateQueries({ queryKey: ["seo", key] });
      toast.success(
        t("toast.seo.imageRemoved", "Share image removed. Reverted to default image.")
      );
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(
          error,
          t("toast.seo.imageRemoveFailed", "Failed to remove share image")
        )
      );
    },
  });
}
