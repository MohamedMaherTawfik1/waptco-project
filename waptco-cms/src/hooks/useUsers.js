"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import api, { getApiErrorMessage } from "@/app/api/api";
import { t } from "@/lib/i18n";

export const USER_STATUSES = ["Active", "Inactive"];

export function getAdminEditUrl(id) {
  return `/dashboard/users/edit/?id=${encodeURIComponent(String(id || ""))}`;
}

export function canRemoveAdmin(admin, currentUser) {
  if (!admin) return false;
  if (admin.isCurrentAdmin === true) return false;
  if (currentUser?.id && admin.id) {
    return (
      String(admin.id).trim().toLowerCase() !==
      String(currentUser.id).trim().toLowerCase()
    );
  }
  if (currentUser?.email && admin.email) {
    return (
      String(admin.email).trim().toLowerCase() !==
      String(currentUser.email).trim().toLowerCase()
    );
  }
  return true;
}

export function useUsers() {
  return useQuery({
    queryKey: ["admins"],
    queryFn: async () => {
      const res = await api.get("/admins");
      return res.data?.data || [];
    },
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useUser(id) {
  return useQuery({
    queryKey: ["admins", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/admins/${id}`);
      return res.data?.data;
    },
    enabled: Boolean(id),
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useAddUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newItem) => {
      if (!newItem.password) {
        throw new Error("Password is required");
      }
      if (newItem.password !== newItem.confirmPassword) {
        throw new Error("Passwords don't match");
      }
      const res = await api.post("/admins", {
        fullName: newItem.fullName || newItem.name,
        email: newItem.email?.trim().toLowerCase(),
        password: newItem.password,
        confirmPassword: newItem.confirmPassword,
        active: newItem.active !== undefined ? Boolean(newItem.active) : true,
      });
      return res.data?.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast.success(
        t("toast.admin.added") || "Admin added. Share the password with them securely."
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, t("toast.admin.couldNotAdd") || "Could not add admin"));
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (updated) => {
      const payload = {
        fullName: updated.fullName || updated.name,
        email: updated.email?.trim().toLowerCase(),
        active: Boolean(updated.active),
      };
      if (updated.newPassword || updated.password) {
        payload.newPassword = updated.newPassword || updated.password;
        payload.confirmPassword = updated.confirmPassword || payload.newPassword;
      }
      const res = await api.put(`/admins/${updated.id}`, payload);
      return res.data?.data;
    },
    onSuccess: async (saved, variables) => {
      if (saved) {
        queryClient.setQueryData(["admins", variables.id], saved);
        queryClient.setQueryData(["admins"], (current) =>
          Array.isArray(current) ? current.map((item) => item.id === variables.id ? { ...item, ...saved } : item) : current
        );
      }
      await queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast.success(t("toast.admin.updated") || "Admin updated successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, t("toast.admin.couldNotUpdate") || "Could not update admin"));
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/admins/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admins"] });
      await queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.success(t("toast.admin.deleted") || "Admin deleted successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, t("toast.admin.couldNotDelete") || "Could not delete admin"));
    },
  });
}
