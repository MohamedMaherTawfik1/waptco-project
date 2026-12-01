"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/app/api/api";

export function useActivityLog(filters = {}) {
  const { adminId, from, to } = filters;
  return useQuery({
    queryKey: ["activity-log", { adminId, from, to }],
    queryFn: async () => {
      const params = {};
      if (adminId) params.adminId = adminId;
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await api.get("/activity-log", { params });
      return res.data?.data !== undefined ? res.data : { data: [], displayed: 0, total: 0, admins: [] };
    },
    staleTime: 15000,
  });
}

export function useRecentActivity() {
  return useQuery({
    queryKey: ["recent-activity"],
    queryFn: async () => {
      const res = await api.get("/activity-log/recent");
      return res.data?.data || [];
    },
    staleTime: 15000,
  });
}
