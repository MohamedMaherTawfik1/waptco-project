"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage, sendMultipart, isConflictError } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const PAGE_KEYS = [
  "home",
  "about",
  "solutions",
  "industries",
  "partners",
  "resources",
  "contact",
  "shared-blocks",
];

export function usePagesHome() {
  return useQuery({
    queryKey: ["pages-home"],
    queryFn: async () => {
      const res = await api.get("/pages-home");
      return res.data; // { data: [...], meta: { missingArabic } }
    },
  });
}

export function usePageHome(key) {
  return useQuery({
    queryKey: ["pages-home", key],
    queryFn: async () => {
      if (!key) return null;
      const res = await api.get(`/pages-home/${key}`);
      return res.data?.data;
    },
    enabled: Boolean(key),
  });
}

export function useUpdatePageHome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, payload, files = {} }) => {
      const hasFiles = files && Object.keys(files).length > 0;
      if (hasFiles) {
        const res = await sendMultipart("put", `/pages-home/${key}`, payload, files);
        return res.data?.data;
      }
      const res = await api.put(`/pages-home/${key}`, payload);
      return res.data?.data;
    },
    onSuccess: (savedPage, variables) => {
      if (savedPage) {
        queryClient.setQueryData(["pages-home", variables.key], savedPage);
        queryClient.setQueryData(["pages-home"], (current) => {
          if (!current?.data) return current;
          return {
            ...current,
            data: current.data.map((page) =>
              page.key === variables.key
                ? { ...page, updatedAt: savedPage.updatedAt, lastUpdatedAt: savedPage.lastUpdatedAt }
                : page
            ),
          };
        });
      }
      queryClient.invalidateQueries({ queryKey: ["pages-home"], exact: true });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.pages.updated", "Page content saved successfully"));
    },
    onError: (error) => {
      if (isConflictError(error)) {
        toast.error(
          t(
            "toast.pages.conflict",
            "This page was modified by another session. Please reload to review changes before overwriting."
          ),
          { duration: 7000 }
        );
      } else {
        toast.error(
          getApiErrorMessage(error, t("toast.pages.updateFailed", "Failed to save page content"))
        );
      }
    },
  });
}
