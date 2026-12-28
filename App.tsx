
import { useRef, useState } from "react";

import {
  Button,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from "react-native";

import {
  requestLocationPermission,
  watchLocation,
} from "./src/services/location";

import { distanceKm } from "./src/utils/distance";
import { startAlarm, stopAlarm } from "./src/services/alarm";

import AlarmScreen from "./src/screens/AlarmScreen";
import MapScreen from "./src/screens/MapScreen";

type Coords = {
  latitude: number;
  longitude: number;
};

const RADIUS_OPTIONS = [0.5, 1, 2, 5, 10, 20];

export default function App() {

  const [status, setStatus] = useState("Not started");

  const [coords, setCoords] = useState<Coords | null>(null);

  const [destination, setDestination] =
    useState<Coords | null>(null);

  const [mapOpen, setMapOpen] = useState(false);

  const [km, setKm] = useState<number | null>(null);

  const [radius, setRadius] = useState(0.5);

  const [ringing, setRinging] = useState(false);

  const [tracking, setTracking] = useState(false);

  const sub = useRef<{ remove: () => void } | null>(null);

  const fired = useRef(false);

  const session = useRef<object | null>(null);


  // START TRACKING

  const start = async () => {

    if (!destination) {
      setStatus("Please select a destination");
      return;
    }

    if (session.current !== null) return;

    const dest = destination;

    const currentSession = {};

    session.current = currentSession;

    setTracking(true);
    setKm(null);
    setStatus("Requesting location...");

    try {

      const granted = await requestLocationPermission();

      if (session.current !== currentSession) return;

      if (!granted) {
        session.current = null;
        setTracking(false);
        setStatus("Location permission denied");
        return;
      }

      fired.current = false;

      setStatus("Tracking...");

      const subscription = await watchLocation((here) => {

        if (session.current !== currentSession) return;

        const d = distanceKm(here, dest);

        setCoords(here);

        setKm(d);

        if (d <= radius && !fired.current) {

          fired.current = true;

          setRinging(true);

          startAlarm();
        }
      });

      if (session.current !== currentSession) {
        subscription.remove();
        return;
      }

      sub.current = subscription;

    } catch (error) {

      if (session.current !== currentSession) return;

      session.current = null;

      stopAlarm();

      setRinging(false);
      setTracking(false);
      setStatus("Location tracking failed");

      console.error(error);
    }
  };


  // STOP TRACKING

  const stop = () => {

    session.current = null;

    sub.current?.remove();

    sub.current = null;

    stopAlarm();

    setRinging(false);

    setTracking(false);

    setStatus("Stopped");
  };


  // ALARM SCREEN

  if (ringing) {
    return (
      <AlarmScreen
        distance={km}
        onAwake={stop}
      />
    );
  }


  // MAP SCREEN

  if (mapOpen) {
    return (
      <MapScreen
        destination={destination}
        radius={radius}
        onConfirm={(selected) => {

          setDestination(selected);

          setMapOpen(false);

          setKm(null);

          setStatus("Destination selected");

        }}
        onCancel={() => setMapOpen(false)}
      />
    );
  }


  // MAIN SCREEN

  return (

    <ScrollView contentContainerStyle={styles.container}>

      <Text style={styles.title}>
        Wake Me There
      </Text>

      <Text style={styles.status}>
        {status}
      </Text>

      <Text style={styles.label}>
        Your location
      </Text>

      <Text style={styles.value}>
        {coords
          ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
          : "--"}
      </Text>


      <Text style={styles.label}>
        Destination
      </Text>

      <Text style={styles.value}>
        {destination
          ? `${destination.latitude.toFixed(5)}, ${destination.longitude.toFixed(5)}`
          : "No destination selected"}
      </Text>

      <TouchableOpacity
        style={[
          styles.mapButton,
          tracking && { opacity: 0.5 },
        ]}
        disabled={tracking}
        onPress={() => setMapOpen(true)}
      >
        <Text style={styles.mapButtonText}>
          {destination
            ? "Change Destination"
            : "Select Destination"}
        </Text>
      </TouchableOpacity>


      <Text style={styles.label}>
        Distance to destination
      </Text>

      <Text style={styles.big}>
        {km !== null ? `${km.toFixed(2)} km` : "--"}
      </Text>


      <Text style={styles.radiusTitle}>
        Select alarm radius
      </Text>

      <View style={styles.radiusContainer}>

        {RADIUS_OPTIONS.map((option) => (

          <TouchableOpacity
            key={option}
            disabled={tracking}
            onPress={() => setRadius(option)}
            style={[
              styles.radiusButton,
              radius === option && styles.selectedRadius,
            ]}
          >
            <Text
              style={[
                styles.radiusText,
                radius === option && styles.selectedText,
              ]}
            >
              {option === 0.5
                ? "500 m"
                : `${option} km`}
            </Text>

          </TouchableOpacity>
        ))}

      </View>

      <Text style={styles.info}>
        {tracking
          ? "Stop tracking to change settings."
          : `Alarm will ring within ${radius} km.`}
      </Text>


      <View style={styles.row}>

        <Button
          title="Start"
          onPress={start}
          disabled={tracking || !destination}
        />

        <Button
          title="Stop"
          onPress={stop}
          disabled={!tracking}
          color="#c0392b"
        />

      </View>

    </ScrollView>
  );
}


const styles = StyleSheet.create({

  container: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#fff",
  },

  title: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 8,
  },

  status: {
    marginBottom: 24,
    color: "#666",
  },

  label: {
    marginTop: 12,
    color: "#888",
  },

  value: {
    fontSize: 16,
    textAlign: "center",
  },

  big: {
    fontSize: 40,
    fontWeight: "700",
    marginVertical: 8,
  },

  mapButton: {
    backgroundColor: "#2563eb",
    padding: 15,
    borderRadius: 12,
    marginVertical: 16,
    width: "100%",
    alignItems: "center",
  },

  mapButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  radiusTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 24,
    marginBottom: 16,
  },

  radiusContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },

  radiusButton: {
    width: 90,
    paddingVertical: 15,
    backgroundColor: "#f0f0f0",
    borderRadius: 12,
    alignItems: "center",
  },

  selectedRadius: {
    backgroundColor: "#2563eb",
  },

  radiusText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "600",
  },

  selectedText: {
    color: "#fff",
  },

  info: {
    marginTop: 16,
    color: "#666",
    textAlign: "center",
  },

  row: {
    flexDirection: "row",
    gap: 16,
    marginTop: 25,
  },
});
