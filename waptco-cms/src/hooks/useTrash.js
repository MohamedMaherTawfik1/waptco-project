"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const INITIAL_TRASH_FILTERS = Object.freeze({
  searchTerm: "",
  moduleFilter: "",
});

export function hasActiveTrashFilters(filters = {}) {
  return Boolean(
    String(filters.searchTerm ?? filters.q ?? "").trim() ||
      String(filters.moduleFilter ?? filters.module ?? "").trim()
  );
}

export function resetTrashFilters() {
  return { ...INITIAL_TRASH_FILTERS };
}

export function useTrash(params = {}) {
  return useQuery({
    queryKey: ["trash", params],
    queryFn: async () => {
      const res = await api.get("/trash", { params });
      return res.data; // { data: [...], meta: { displayed, total, modules } }
    },
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useRestoreTrashItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, id }) => {
      const res = await api.post(`/trash/${type}/${id}/restore`);
      return res.data?.data; // { name, adjustments: [] }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      queryClient.invalidateQueries({ queryKey: ["partners-technologies"] });
      queryClient.invalidateQueries({ queryKey: ["chemical-catalogue"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });

      if (data?.adjustments && data.adjustments.length > 0) {
        toast.success(
          `Restored "${data.name}". Adjustments: ${data.adjustments.join(", ")}`,
          { duration: 6000 }
        );
      } else {
        toast.success(
          t("toast.trash.restored", `Restored "${data?.name || "item"}" successfully`)
        );
      }
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.trash.restoreFailed", "Failed to restore item"))
      );
    },
  });
}

export function usePermanentlyDeleteTrashItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, id }) => {
      await api.delete(`/trash/${type}/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.success(
        t("toast.trash.permanentlyDeleted", "Item permanently deleted from storage")
      );
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(
          error,
          t("toast.trash.permanentDeleteFailed", "Failed to permanently delete item")
        )
      );
    },
  });
}
