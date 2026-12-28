
import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Button } from "react-native";
import MapView, { Marker, Circle } from "react-native-maps";
import * as Location from "expo-location";

type Coords = {
    latitude: number;
    longitude: number;
};

type Props = {
    destination: Coords | null;
    radius: number;
    onConfirm: (coords: Coords) => void;
    onCancel: () => void;
};

export default function MapScreen({
    destination,
    radius,
    onConfirm,
    onCancel,
}: Props) {

    const [selected, setSelected] = useState<Coords | null>(
        destination
    );

    const [currentLocation, setCurrentLocation] =
        useState<Coords | null>(null);

    const [permission, setPermission] = useState(false);
    const [mapReady, setMapReady] = useState(false);

    const mapRef = useRef<MapView>(null);
    const interacted = useRef(false);

    useEffect(() => {
        let cancelled = false;

        const getLocation = async () => {
            try {
                const { status } =
                    await Location.requestForegroundPermissionsAsync();

                if (cancelled || status !== "granted") return;

                setPermission(true);

                const location =
                    await Location.getCurrentPositionAsync({});

                if (!cancelled) {
                    setCurrentLocation({
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                    });
                }
            } catch (error) {
                console.error(error);
            }
        };

        getLocation();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (
            mapReady &&
            currentLocation &&
            !destination &&
            !interacted.current
        ) {
            mapRef.current?.animateToRegion({
                ...currentLocation,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
            }, 700);
        }
    }, [mapReady, currentLocation, destination]);

    return (
        <View style={styles.container}>

            <View style={styles.header}>
                <Text style={styles.title}>
                    Select Destination
                </Text>
                <Text>Tap anywhere on the map</Text>
            </View>

            <MapView
                ref={mapRef}
                style={styles.map}
                showsUserLocation={permission}
                showsMyLocationButton={permission}
                onMapReady={() => setMapReady(true)}
                onPanDrag={() => {
                    interacted.current = true;
                }}
                initialRegion={{
                    latitude: destination?.latitude ?? 22,
                    longitude: destination?.longitude ?? 79,
                    latitudeDelta: destination ? 0.05 : 25,
                    longitudeDelta: destination ? 0.05 : 25,
                }}
                onPress={(event) => {
                    interacted.current = true;
                    setSelected(event.nativeEvent.coordinate);
                }}
            >
                {selected && (
                    <>
                        <Marker
                            coordinate={selected}
                            title="Your Destination"
                        />

                        <Circle
                            center={selected}
                            radius={radius * 1000}
                            strokeColor="#2563eb"
                            fillColor="rgba(37,99,235,0.15)"
                            strokeWidth={2}
                        />
                    </>
                )}
            </MapView>

            <View style={styles.footer}>

                <Text style={styles.info}>
                    Alarm radius: {radius} km
                </Text>

                <Text style={styles.coordinates}>
                    {selected
                        ? `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}`
                        : "No destination selected"}
                </Text>

                <Button
                    title="Confirm Destination"
                    disabled={!selected}
                    onPress={() => {
                        if (selected) onConfirm(selected);
                    }}
                />

                <View style={{ marginTop: 10 }}>
                    <Button
                        title="Cancel"
                        color="#666"
                        onPress={onCancel}
                    />
                </View>

            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
    },
    header: {
        paddingTop: 45,
        paddingBottom: 15,
        alignItems: "center",
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 5,
    },
    map: {
        flex: 1,
    },
    footer: {
        padding: 20,
        paddingBottom: 35,
    },
    info: {
        fontSize: 18,
        fontWeight: "600",
        marginBottom: 8,
    },
    coordinates: {
        color: "#666",
        marginBottom: 15,
    },
});
