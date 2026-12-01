"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import api, { getApiErrorMessage, sendMultipart } from "@/app/api/api";
import { t } from "@/lib/i18n";

const trimText = (value) => (typeof value === "string" ? value.trim() : "");

const cleanLocalized = (value) => ({
  en: trimText(value?.en),
  ar: trimText(value?.ar),
});

/**
 * Construct a strict Settings PUT payload containing only the 6 editable sections.
 * Server-managed metadata (lastUpdatedAt, updatedAt, createdAt, id, missingArabic) is excluded.
 */
export function buildSettingsUpdatePayload(input = {}, files = {}) {
  const hasUpload = (field) =>
    Boolean(files?.[field] && (typeof Blob === "undefined" || files[field] instanceof Blob || typeof files[field]?.arrayBuffer === "function"));

  const branding = {
    headerLogo: hasUpload("headerLogo") ? null : input?.branding?.headerLogo || null,
    footerLogo: hasUpload("footerLogo") ? null : input?.branding?.footerLogo || null,
    favicon: hasUpload("favicon") ? null : input?.branding?.favicon || null,
    defaultShareImage: hasUpload("defaultShareImage") ? null : input?.branding?.defaultShareImage || null,
  };

  const contactInfo = {
    headOffice: cleanLocalized(input?.contactInfo?.headOffice),
    businessHours: cleanLocalized(input?.contactInfo?.businessHours),
    phone: trimText(input?.contactInfo?.phone),
    publicEmail: trimText(input?.contactInfo?.publicEmail),
    mapLink: trimText(input?.contactInfo?.mapLink),
  };

  const socialLinks = {
    linkedin: trimText(input?.socialLinks?.linkedin),
    x: trimText(input?.socialLinks?.x),
    instagram: trimText(input?.socialLinks?.instagram),
    youtube: trimText(input?.socialLinks?.youtube),
    facebook: trimText(input?.socialLinks?.facebook),
  };

  const footer = {
    tagline: cleanLocalized(input?.footer?.tagline),
    enquiriesText: cleanLocalized(input?.footer?.enquiriesText),
    copyright: cleanLocalized(input?.footer?.copyright),
  };

  const enquiryTypes = (Array.isArray(input?.enquiryTypes) ? input.enquiryTypes : []).map((et) => {
    const item = {
      name: cleanLocalized(et?.name),
      description: cleanLocalized(et?.description),
    };
    const id = trimText(et?.id);
    if (id) item.id = id;
    const slug = trimText(et?.slug).toLowerCase();
    if (slug) item.slug = slug;
    return item;
  });

  const notifications = {
    emails: (Array.isArray(input?.notifications?.emails) ? input.notifications.emails : []).map((em) =>
      trimText(em)
    ),
  };

  return {
    branding,
    contactInfo,
    socialLinks,
    footer,
    enquiryTypes,
    notifications,
  };
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      // res.data is envelope: { data: { branding, contactInfo, socialLinks, footer, enquiryTypes, notifications }, lastUpdatedAt, missingArabic }
      const body = res.data?.data || res.data;
      return {
        ...body,
        updatedAt: res.data?.updatedAt || body?.updatedAt || null,
        lastUpdatedAt: res.data?.lastUpdatedAt || body?.lastUpdatedAt || body?.updatedAt || null,
        missingArabic: res.data?.missingArabic || 0,
      };
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, files }) => {
      const cleanPayload = buildSettingsUpdatePayload(payload, files);
      const hasFiles = files && Object.values(files).some((f) => f instanceof File || f instanceof Blob);
      let res;
      if (hasFiles) {
        res = await sendMultipart("PUT", "/settings", cleanPayload, files);
      } else {
        res = await api.put("/settings", cleanPayload);
      }
      const result = res.data || {};
      return {
        ...(result.data || {}),
        updatedAt: result.updatedAt || result.lastUpdatedAt || null,
        lastUpdatedAt: result.lastUpdatedAt || result.updatedAt || null,
        missingArabic: result.missingArabic || 0,
      };
    },
    onSuccess: async (savedSettings) => {
      queryClient.setQueryData(["settings"], savedSettings);
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.settings.saved") || "Settings saved successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, t("toast.settings.couldNotSave") || "Could not save settings"));
    },
  });
}
