export function formatDistance(km: number | null): string {
  if (km === null || !Number.isFinite(km) || km < 0) {
    return "--";
  }

  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }

  return `${km.toFixed(2)} km`;
}