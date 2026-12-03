"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const AVAILABILITY_OPTIONS = [
  { code: "On enquiry", en: "On enquiry", ar: "عند الطلب" },
  { code: "In stock", en: "In stock", ar: "متوفر بالمخزون" },
  { code: "Custom", en: "Custom", ar: "مخصص" },
];

export function useChemicalCatalogue() {
  return useQuery({
    queryKey: ["chemical-catalogue"],
    queryFn: async () => {
      const res = await api.get("/chemical-catalogue");
      return res.data; // { data: [...], meta: { total, updatedAt, updatedMonth: { en, ar } } }
    },
  });
}

export function useChemicalCatalogueNextOrder() {
  return useQuery({
    queryKey: ["chemical-catalogue", "next-order"],
    queryFn: async () => {
      const res = await api.get("/chemical-catalogue/next-order");
      return res.data?.data?.order ?? 1;
    },
  });
}

export function useChemicalCatalogueDashboard() {
  return useQuery({
    queryKey: ["chemical-catalogue", "dashboard"],
    queryFn: async () => {
      const res = await api.get("/chemical-catalogue/dashboard");
      return res.data?.data;
    },
  });
}

export function useChemicalCatalogueRow(id) {
  return useQuery({
    queryKey: ["chemical-catalogue", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/chemical-catalogue/${id}`);
      return res.data?.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateChemicalRow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const res = await api.post("/chemical-catalogue", payload);
      return res.data?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chemical-catalogue"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.chemical.created", "Catalogue item created"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.chemical.createFailed", "Failed to create item"))
      );
    },
  });
}

export function useUpdateChemicalRow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await api.put(`/chemical-catalogue/${id}`, payload);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["chemical-catalogue", variables.id], saved);
        queryClient.setQueryData(["chemical-catalogue"], (current) =>
          current?.data
            ? { ...current, data: current.data.map((item) => item.id === variables.id ? saved : item) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["chemical-catalogue"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.chemical.updated", "Catalogue item updated"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.chemical.updateFailed", "Failed to update item"))
      );
    },
  });
}

export function useDeleteChemicalRow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/chemical-catalogue/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chemical-catalogue"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.success(t("toast.chemical.deleted", "Catalogue item moved to trash"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.chemical.deleteFailed", "Failed to delete item"))
      );
    },
  });
}
