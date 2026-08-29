import { useQuery } from "@tanstack/react-query";
import { fetchDashboardData } from "../api/energyApi";

export function useDashboardData(lineId: string, meterId: string, trendParameterKey = "active_power_total", trendHours?: number) {
  return useQuery({
    queryKey: ["plant-lan-dashboard", lineId, meterId, trendParameterKey, trendHours ?? 0],
    queryFn: () => fetchDashboardData(lineId, meterId, trendParameterKey, trendHours),
    enabled: Boolean(lineId),
    staleTime: 0,
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
}
