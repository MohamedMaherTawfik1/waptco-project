"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage, sendMultipart } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const RESOURCE_FORMATS = ["PDF", "Listing"];
export const RESOURCE_STATUSES = ["Published", "Hidden"];

export function normalizeResourceCategories(categoriesData) {
  if (Array.isArray(categoriesData)) return categoriesData;
  if (Array.isArray(categoriesData?.data)) return categoriesData.data;
  return [];
}

export function getResourceCategoryLabel(category, locale = "en") {
  if (!category) return "";
  if (typeof category === "string") return category;
  const primary = locale === "ar" ? category.name?.ar : category.name?.en;
  const secondary = locale === "ar" ? category.name?.en : category.name?.ar;
  return (primary || secondary || category.slug || "").trim();
}

export function useResources(params = {}) {
  return useQuery({
    queryKey: ["resources", params],
    queryFn: async () => {
      const res = await api.get("/resources", { params });
      return res.data; // { data: [...], meta: { displayed, total, featured } }
    },
  });
}

export function useResourceNextOrder() {
  return useQuery({
    queryKey: ["resources", "next-order"],
    queryFn: async () => {
      const res = await api.get("/resources/next-order");
      return res.data?.data?.order ?? 1;
    },
  });
}

export function useResourceDashboard() {
  return useQuery({
    queryKey: ["resources", "dashboard"],
    queryFn: async () => {
      const res = await api.get("/resources/dashboard");
      return res.data?.data;
    },
  });
}

export function useResource(id) {
  return useQuery({
    queryKey: ["resources", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/resources/${id}`);
      return res.data?.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, files = {} }) => {
      const hasFiles = Boolean(files.fileEn || files.fileAr);
      if (hasFiles) {
        const res = await sendMultipart("post", "/resources", payload, files);
        return res.data?.data;
      }
      const res = await api.post("/resources", payload);
      return res.data?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.resource.created", "Resource created successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.resource.createFailed", "Failed to create resource"))
      );
    },
  });
}

export function useUpdateResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload, files = {} }) => {
      const hasFiles = Boolean(files.fileEn || files.fileAr);
      if (hasFiles) {
        const res = await sendMultipart("put", `/resources/${id}`, payload, files);
        return res.data?.data;
      }
      const res = await api.put(`/resources/${id}`, payload);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["resources", variables.id], saved);
        queryClient.setQueriesData({ queryKey: ["resources"] }, (current) =>
          current?.data && Array.isArray(current.data)
            ? { ...current, data: current.data.map((item) => item.id === variables.id ? saved : item) }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.resource.updated", "Resource updated successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.resource.updateFailed", "Failed to update resource"))
      );
    },
  });
}

export function useDeleteResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/resources/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.success(t("toast.resource.deleted", "Resource moved to trash"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.resource.deleteFailed", "Failed to delete resource"))
      );
    },
  });
}

/* Category Hooks */

export function useResourceCategories() {
  return useQuery({
    queryKey: ["resources", "categories"],
    queryFn: async () => {
      const res = await api.get("/resources/categories");
      return normalizeResourceCategories(res.data);
    },
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useCategoryNextOrder() {
  return useQuery({
    queryKey: ["resources", "categories", "next-order"],
    queryFn: async () => {
      const res = await api.get("/resources/categories/next-order");
      return res.data?.data?.order ?? 1;
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const res = await api.post("/resources/categories", payload);
      return res.data?.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["resources", "categories"] });
      await queryClient.invalidateQueries({ queryKey: ["resources"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.category.created", "Category created successfully"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.category.createFailed", "Failed to create category"))
      );
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await api.put(`/resources/categories/${id}`, payload);
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["resources", "categories"], (current) =>
          Array.isArray(current) ? current.map((item) => item.id === variables.id ? { ...item, ...saved } : item) : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["resources", "categories"] });
      queryClient.invalidateQueries({ queryKey: ["resources"] });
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

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/resources/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources", "categories"] });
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

export const useCreateResourceCategory = useCreateCategory;
export const useUpdateResourceCategory = useUpdateCategory;
export const useDeleteResourceCategory = useDeleteCategory;
