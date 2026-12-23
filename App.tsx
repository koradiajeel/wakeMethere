import { useRef, useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";
import { requestLocationPermission, watchLocation } from "./src/services/location";
import { distanceKm } from "./src/utils/distance";
import { startAlarm, stopAlarm } from "./src/services/alarm";

// TODO: replace with your test destination.
// Tip: in Google Maps, long-press a place and copy the coordinates shown at the top.
const DEST = { latitude: 0, longitude: 0 };
// Ring when closer than this many km (we'll make it user-selectable later)
const RADIUS_KM = 10000;





export default function App() {
  const [status, setStatus] = useState("Not started");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [km, setKm] = useState<number | null>(null);
  const sub = useRef<{ remove: () => void } | null>(null);
  const [ringing, setRinging] = useState(false);
  const fired = useRef(false); // makes sure the alarm triggers only once per trip


const start = async () => {
  const granted = await requestLocationPermission();
  if (!granted) {
    setStatus("Location permission denied");
    return;
  }
  fired.current = false;
  setStatus("Tracking...");
  sub.current = await watchLocation((here) => {
    const d = distanceKm(here, DEST);
    setCoords(here);
    setKm(d);
    if (d <= RADIUS_KM && !fired.current) {
      fired.current = true;
      setRinging(true);
      startAlarm();
    }
  });
};

const stop = () => {
  sub.current?.remove();
  sub.current = null;
  stopAlarm();
  setRinging(false);
  setStatus("Stopped");
};
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Wake Me There</Text>
      <Text style={styles.status}>{status}</Text>

      <Text style={styles.label}>Your location</Text>
      <Text style={styles.value}>
        {coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : "--"}
      </Text>

      <Text style={styles.label}>Distance to destination</Text>
      <Text style={styles.big}>{km !== null ? `${km.toFixed(2)} km` : "--"}</Text>
      {ringing && <Text style={styles.alert}>You are arriving! Wake up!</Text>}
      <View style={styles.row}>
        <Button title="Start" onPress={start} />
        <Button title="Stop" onPress={stop} color="#c0392b" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#fff" },
  title: { fontSize: 26, fontWeight: "700", marginBottom: 8 },
  status: { marginBottom: 24, color: "#666" },
  label: { marginTop: 12, color: "#888" },
  value: { fontSize: 16 },
  big: { fontSize: 40, fontWeight: "700", marginVertical: 8 },
  row: { flexDirection: "row", gap: 16, marginTop: 32 },
  alert: { fontSize: 22, fontWeight: "700", color: "#c0392b", marginTop: 16 },
});