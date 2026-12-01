"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/app/api/api";

export function useDashboardData() {
  return useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const res = await api.get("/dashboard");
      return res.data?.data || null;
    },
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });
}
