import { useQuery } from "@tanstack/react-query";
import { fetchHourlyEnergyHistory } from "../api/energyApi";

export function useHourlyEnergyHistory(lineId: string, meterId: string, hours = 72, enabled = true) {
  return useQuery({
    queryKey: ["plant-lan-hourly-energy", lineId, meterId, hours],
    queryFn: () => fetchHourlyEnergyHistory(lineId, meterId, hours),
    enabled: enabled && Boolean(lineId) && Boolean(meterId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
