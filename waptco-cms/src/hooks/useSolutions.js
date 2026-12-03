"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage, getApiFieldErrors, sendMultipart, isConflictError } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const SOLUTION_KEYS = ["technologies", "chemicals", "support"];

export function useSolutions() {
  return useQuery({
    queryKey: ["solutions"],
    queryFn: async () => {
      const res = await api.get("/solutions");
      return res.data; // { data: [...], meta: { missingArabic } }
    },
  });
}

export function useSolution(key) {
  return useQuery({
    queryKey: ["solutions", key],
    queryFn: async () => {
      if (!key) return null;
      const res = await api.get(`/solutions/${key}`);
      return res.data?.data;
    },
    enabled: Boolean(key),
  });
}

export function useUpdateSolution() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, payload, imageFile }) => {
      const files = {};
      if (imageFile) files.image = imageFile;
      const res = await sendMultipart("put", `/solutions/${key}`, payload, files);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["solutions", variables.key], saved);
        queryClient.setQueryData(["solutions"], (current) =>
          current?.data
            ? { ...current, data: current.data.map((item) => item.key === variables.key ? saved : item) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["solutions"] });
      queryClient.invalidateQueries({ queryKey: ["solutions", variables.key] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.solution.updated", "Solution updated successfully"));
    },
    onError: (error) => {
      const fields = getApiFieldErrors(error);
      if (Object.keys(fields).some((field) => field !== "_form")) return;
      if (isConflictError(error)) {
        toast.error(
          t(
            "toast.solution.conflict",
            "This solution was updated in another session. Please reload to see the latest version before saving."
          ),
          { duration: 6000 }
        );
      } else {
        toast.error(
          getApiErrorMessage(error, t("toast.solution.updateFailed", "Failed to update solution"))
        );
      }
    },
  });
}
