"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage, sendMultipart, isConflictError } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const INDUSTRY_KEYS = ["industrial", "potable", "process"];

export const INDUSTRY_ICONS = [
  "No icon",
  "Target",
  "Loop",
  "Check",
  "Clock",
  "Shield",
  "Drop",
  "Gauge",
  "Leaf",
];

export function useIndustries() {
  return useQuery({
    queryKey: ["industries"],
    queryFn: async () => {
      const res = await api.get("/industries");
      return res.data; // { data: [...], meta: { missingArabic } }
    },
  });
}

export function useIndustry(key) {
  return useQuery({
    queryKey: ["industries", key],
    queryFn: async () => {
      if (!key) return null;
      const res = await api.get(`/industries/${key}`);
      return res.data?.data;
    },
    enabled: Boolean(key),
  });
}

export function useUpdateIndustry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, payload, imageFile }) => {
      const files = {};
      if (imageFile) files.image = imageFile;
      const res = await sendMultipart("put", `/industries/${key}`, payload, files);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["industries", variables.key], saved);
        queryClient.setQueryData(["industries"], (current) =>
          current?.data
            ? { ...current, data: current.data.map((item) => item.key === variables.key ? saved : item) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["industries"] });
      queryClient.invalidateQueries({ queryKey: ["industries", variables.key] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.industry.updated", "Industry updated successfully"));
    },
    onError: (error) => {
      if (isConflictError(error)) {
        toast.error(
          t(
            "toast.industry.conflict",
            "This industry was updated in another session. Please reload to see the latest version before saving."
          ),
          { duration: 6000 }
        );
      } else {
        toast.error(
          getApiErrorMessage(error, t("toast.industry.updateFailed", "Failed to update industry"))
        );
      }
    },
  });
}
