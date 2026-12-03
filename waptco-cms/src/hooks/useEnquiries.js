"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage, downloadApiFile } from "@/app/api/api";
import { toast } from "react-hot-toast";
import { t } from "@/lib/i18n";

export const ENQUIRY_STATUSES = ["New", "Reviewed", "Closed"];

export function getEnquiryDetailUrl(ref) {
  return `/dashboard/enquiries/view/?id=${encodeURIComponent(String(ref || ""))}`;
}

export function useEnquiries(params = {}) {
  return useQuery({
    queryKey: ["enquiries", params],
    queryFn: async () => {
      const res = await api.get("/enquiries", { params });
      return res.data; // { data: [...], meta: { total, filtered, page, perPage, pages } }
    },
  });
}

export function useEnquiryNewCount() {
  return useQuery({
    queryKey: ["enquiries", "new-count"],
    queryFn: async () => {
      const res = await api.get("/enquiries/new-count");
      return res.data?.data?.count ?? 0;
    },
    refetchInterval: 60000,
  });
}

export function useEnquiryTypeOptions() {
  return useQuery({
    queryKey: ["enquiries", "type-options"],
    queryFn: async () => {
      const res = await api.get("/enquiries/type-options");
      const raw = res.data?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === "object") {
        const current = Array.isArray(raw.current)
          ? raw.current.map((t) => ({
              value: t.id || t.slug,
              label: t.name,
              removed: false,
            }))
          : [];
        const inactive = Array.isArray(raw.inactive)
          ? raw.inactive.map((t) => ({
              value: t.id,
              label: t.name || t.label,
              removed: true,
            }))
          : [];
        const legacy = Array.isArray(raw.legacy)
          ? raw.legacy.map((t) => ({
              value: t.id,
              label: t.name || t.label,
              removed: true,
            }))
          : [];
        return [...current, ...inactive, ...legacy];
      }
      return [];
    },
  });
}

export function useEnquiryDashboard() {
  return useQuery({
    queryKey: ["enquiries", "dashboard"],
    queryFn: async () => {
      const res = await api.get("/enquiries/dashboard");
      return res.data?.data;
    },
  });
}

export function useEnquiry(reference) {
  return useQuery({
    queryKey: ["enquiries", reference],
    queryFn: async () => {
      if (!reference) return null;
      const res = await api.get(`/enquiries/${reference}`);
      return res.data?.data;
    },
    enabled: Boolean(reference),
  });
}

export function useOpenEnquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reference) => {
      const res = await api.post(`/enquiries/${reference}/open`);
      return res.data?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
}

export function useUpdateEnquiryStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ reference, status }) => {
      const res = await api.patch(`/enquiries/${reference}/status`, { status });
      return res.data?.data;
    },
    onSuccess: (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["enquiries", variables.reference], saved);
        queryClient.setQueriesData({ queryKey: ["enquiries"] }, (current) =>
          current?.data && Array.isArray(current.data)
            ? {
                ...current,
                data: current.data.map((item) => item.reference === variables.reference ? saved : item),
              }
            : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success(t("toast.enquiry.statusUpdated", "Enquiry status updated"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.enquiry.statusFailed", "Failed to update status"))
      );
    },
  });
}

export function useDeleteEnquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reference) => {
      await api.delete(`/enquiries/${reference}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.success(t("toast.enquiry.deleted", "Enquiry moved to trash"));
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, t("toast.enquiry.deleteFailed", "Failed to delete enquiry"))
      );
    },
  });
}

export async function exportEnquiriesCsv(params = {}) {
  try {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Riyadh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    await downloadApiFile("/enquiries/export", `enquiries-${today}.csv`, params);
    toast.success(t("toast.enquiry.exported", "CSV exported successfully"));
  } catch (error) {
    toast.error(
      getApiErrorMessage(error, t("toast.enquiry.exportFailed", "Failed to export CSV"))
    );
    throw error;
  }
}
