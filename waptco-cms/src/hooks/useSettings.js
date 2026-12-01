"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import api, { getApiErrorMessage, sendMultipart } from "@/app/api/api";
import { t } from "@/lib/i18n";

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
      const hasFiles = files && Object.values(files).some((f) => f instanceof File || f instanceof Blob);
      let res;
      if (hasFiles) {
        res = await sendMultipart("PUT", "/settings", payload, files);
      } else {
        res = await api.put("/settings", payload);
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
