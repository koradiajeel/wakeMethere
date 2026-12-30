
import { useEffect, useRef, useState } from "react";

import {
  AppState,
  Alert,
  Button,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from "react-native";

import * as Location from "expo-location";

import {
  startBackgroundTracking,
  stopBackgroundTracking,
  getBackgroundState,
} from "./src/services/backgroundLocation";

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

  const [busy, setBusy] = useState(false);

  const [ready, setReady] = useState(false);

  const operation = useRef(false);

  const revision = useRef(0);


  // READ BACKGROUND TRACKING DATA

  useEffect(() => {

    let mounted = true;

    let refreshing = false;

    const refresh = async () => {

      if (operation.current || refreshing) return;

      refreshing = true;

      const currentRevision = revision.current;

      try {

        const { trip, update } =
          await getBackgroundState();

        if (
          !mounted ||
          operation.current ||
          revision.current !== currentRevision
        ) return;

        setReady(true);

        if (trip) {

          setTracking(true);
          setDestination(trip.destination);
          setRadius(trip.radius);
          setMapOpen(false);

          setStatus("Background tracking active");

          if (update) {

            setCoords(update.coords);

            setKm(update.distance);

            setRinging(update.ringing);
          } else {
            setRinging(false);
          }

        } else {

          setTracking(false);

          setRinging(false);
        }

      } catch (error) {

        console.error("Refresh error:", error);

      } finally {

        refreshing = false;
      }
    };

    refresh();

    const interval = setInterval(() => {

      if (AppState.currentState === "active") {
        refresh();
      }

    }, 1000);

    const listener = AppState.addEventListener(
      "change",
      (state) => {

        if (state === "active") {
          refresh();
        }
      }
    );

    return () => {

      mounted = false;

      clearInterval(interval);

      listener.remove();
    };

  }, []);


  // START TRACKING

  const start = async () => {

    if (!destination || operation.current) return;

    operation.current = true;

    revision.current++;

    setBusy(true);

    setStatus("Starting background GPS...");

    setKm(null);

    try {

      await startBackgroundTracking(
        destination,
        radius
      );

      setTracking(true);

      setStatus("Background tracking active");

    } catch (error) {

      setTracking(false);

      setStatus(String(error));

    } finally {

      operation.current = false;

      setBusy(false);
    }
  };


  // STOP TRACKING AND ALARM

  const stop = async () => {

    if (operation.current) return;

    operation.current = true;

    revision.current++;

    setBusy(true);

    try {

      await stopBackgroundTracking();

      setRinging(false);

      setTracking(false);

      setStatus("Stopped");

    } catch (error) {

      Alert.alert("Stop failed", String(error));

    } finally {

      operation.current = false;

      setBusy(false);
    }
  };


  // TEMPORARY DESTINATION FOR TESTING

  const useCurrentLocation = async () => {

    if (operation.current) return;

    operation.current = true;

    revision.current++;

    setBusy(true);

    try {

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        throw new Error("Location permission denied");
      }

      const location =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      const selected = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setDestination(selected);

      setCoords(selected);

      setKm(null);

      setStatus("Test destination selected");

    } catch (error) {

      setStatus(String(error));

    } finally {

      operation.current = false;

      setBusy(false);
    }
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
        style={styles.mapButton}
        disabled={!ready || tracking || busy}
        onPress={() => setMapOpen(true)}
      >
        <Text style={styles.mapButtonText}>
          Select Destination
        </Text>
      </TouchableOpacity>

      <Button
        title="Use Current Location (Test)"
        onPress={useCurrentLocation}
        disabled={!ready || tracking || busy}
      />

      <Text style={styles.label}>
        Distance to destination
      </Text>

      <Text style={styles.big}>
        {km !== null
          ? `${km.toFixed(2)} km`
          : "--"}
      </Text>

      <Text style={styles.radiusTitle}>
        Select alarm radius
      </Text>

      <View style={styles.radiusContainer}>

        {RADIUS_OPTIONS.map((option) => (

          <TouchableOpacity
            key={option}
            disabled={!ready || tracking || busy}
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
          ? "Tracking continues when your phone is locked."
          : `Alarm will ring within ${radius} km.`}
      </Text>

      <View style={styles.row}>

        <Button
          title="Start"
          onPress={start}
          disabled={!ready || tracking || busy || !destination}
        />

        <Button
          title="Stop"
          onPress={stop}
          disabled={!tracking || busy}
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
