import * as Location from "expo-location";
import { Coords } from "../utils/distance";

// Ask the user for location permission. Returns true if allowed.
export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === "granted";
}

// Start watching GPS. Calls onUpdate with the new position every few seconds.
// Returns a subscription; call .remove() on it to stop.
export function watchLocation(onUpdate: (coords: Coords) => void) {
  return Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 },
    (loc) =>
      onUpdate({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      })
  );
}