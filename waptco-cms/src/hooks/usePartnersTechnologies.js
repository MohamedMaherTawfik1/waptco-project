"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage, sendMultipart } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const RELATIONSHIP_TYPES = [
  "Group company",
  "Authorised partner",
  "Technology partner",
];

export const RELATIONSHIP_TYPE_LABEL_KEYS = {
  "Group company": "partners.relationshipType.groupCompany",
  "Authorised partner": "partners.relationshipType.authorisedPartner",
  "Technology partner": "partners.relationshipType.technologyPartner",
};

export function usePartners(params = {}) {
  return useQuery({
    queryKey: ["partners-technologies", "partners", params],
    queryFn: async () => {
      const res = await api.get("/partners-technologies/partners", { params });
      return res.data; // { data: [...], meta: { displayed, total } }
    },
  });
}

export function usePartnerNextOrder() {
  return useQuery({
    queryKey: ["partners-technologies", "partners", "next-order"],
    queryFn: async () => {
      const res = await api.get("/partners-technologies/partners/next-order");
      return res.data?.data?.order ?? 1;
    },
  });
}

export function usePartnersDashboard() {
  return useQuery({
    queryKey: ["partners-technologies", "dashboard"],
    queryFn: async () => {
      const res = await api.get("/partners-technologies/dashboard");
      return res.data?.data;
    },
  });
}

export function usePartner(id) {
  return useQuery({
    queryKey: ["partners-technologies", "partners", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/partners-technologies/partners/${id}`);
      return res.data?.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreatePartner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, logoFile }) => {
      const files = {};
      if (logoFile) files.logo = logoFile;
      const res = await sendMultipart(
        "post",
        "/partners-technologies/partners",
        payload,
        files
      );
      return res.data?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners-technologies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.partner.created", "Partner created successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.partner.createFailed", "Failed to create partner"))
      );
    },
  });
}

export function useUpdatePartner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload, logoFile }) => {
      const files = {};
      if (logoFile) files.logo = logoFile;
      const res = await sendMultipart(
        "put",
        `/partners-technologies/partners/${id}`,
        payload,
        files
      );
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["partners-technologies", "partners", variables.id], saved);
        queryClient.setQueriesData({ queryKey: ["partners-technologies", "partners"] }, (current) =>
          current?.data && Array.isArray(current.data)
            ? { ...current, data: current.data.map((item) => item.id === variables.id ? saved : item) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["partners-technologies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.partner.updated", "Partner updated successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.partner.updateFailed", "Failed to update partner"))
      );
    },
  });
}

export function useDeletePartner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/partners-technologies/partners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners-technologies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.success(t("toast.partner.deleted", "Partner moved to trash"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.partner.deleteFailed", "Failed to delete partner"))
      );
    },
  });
}

/* Category Hooks */

export function useTechCategories() {
  return useQuery({
    queryKey: ["partners-technologies", "categories"],
    queryFn: async () => {
      const res = await api.get("/partners-technologies/categories");
      return res.data?.data || [];
    },
  });
}

export function useTechCategoryNextOrder() {
  return useQuery({
    queryKey: ["partners-technologies", "categories", "next-order"],
    queryFn: async () => {
      const res = await api.get("/partners-technologies/categories/next-order");
      return res.data?.data?.order ?? 1;
    },
  });
}

export function useCreateTechCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const res = await api.post("/partners-technologies/categories", payload);
      return res.data?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["partners-technologies", "categories"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.category.created", "Category created successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.category.createFailed", "Failed to create category"))
      );
    },
  });
}

export function useUpdateTechCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await api.put(`/partners-technologies/categories/${id}`, payload);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["partners-technologies", "categories"], (current) =>
          Array.isArray(current) ? current.map((item) => item.id === variables.id ? { ...item, ...saved } : item) : current
        );
      }
      queryClient.invalidateQueries({
        queryKey: ["partners-technologies", "categories"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.category.updated", "Category updated successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.category.updateFailed", "Failed to update category"))
      );
    },
  });
}

export function useDeleteTechCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/partners-technologies/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["partners-technologies", "categories"],
      });
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.category.deleted", "Category deleted"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.category.deleteFailed", "Failed to delete category"))
      );
    },
  });
}
