
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { distanceKm } from "../utils/distance";
import type { Coords } from "../utils/distance";
import { startAlarm, stopAlarm } from "./alarm";

const TASK_NAME = "WAKE_ME_THERE_LOCATION";

const TRIP_KEY = "active_trip";

const UPDATE_KEY = "trip_update";

let generation = 0;

let taskQueue = Promise.resolve();


type Trip = {
    id: string;
    destination: Coords;
    radius: number;
    startedAt: number;
};


type TripUpdate = {
    tripId: string;
    coords: Coords;
    distance: number;
    ringing: boolean;
    timestamp: number;
};


// GET SAVED TRIP

async function getActiveTrip(): Promise<Trip | null> {

    const data = await AsyncStorage.getItem(TRIP_KEY);

    return data ? JSON.parse(data) : null;
}


// GET TRACKING UPDATE

async function getTripUpdate(): Promise<TripUpdate | null> {

    const data = await AsyncStorage.getItem(UPDATE_KEY);

    return data ? JSON.parse(data) : null;
}


// BACKGROUND TASK

TaskManager.defineTask<{
    locations: Location.LocationObject[];
}>(TASK_NAME, async ({ data, error }) => {

    if (error) {
        console.error(error);
        return;
    }

    if (!data?.locations.length) return;

    const locations = data.locations;

    const currentGeneration = generation;

    const work = taskQueue.then(async () => {

        const trip = await getActiveTrip();

        if (!trip || generation !== currentGeneration) {
            return;
        }

        const previous = await getTripUpdate();

        const validPrevious =
            previous?.tripId === trip.id ? previous : null;

        const freshLocations = locations
            .filter((location) =>
                location.timestamp >= trip.startedAt &&
                location.timestamp >
                    (validPrevious?.timestamp ?? 0)
            )
            .sort((a, b) => a.timestamp - b.timestamp);

        if (!freshLocations.length) return;

        let ringing = validPrevious?.ringing ?? false;

        const wasRinging = ringing;

        for (const location of freshLocations) {

            const distance = distanceKm(
                location.coords,
                trip.destination
            );

            if (distance <= trip.radius) {
                ringing = true;
            }
        }

        const latest =
            freshLocations[freshLocations.length - 1];

        const coords = {
            latitude: latest.coords.latitude,
            longitude: latest.coords.longitude,
        };

        const distance = distanceKm(
            coords,
            trip.destination
        );

        const activeTrip = await getActiveTrip();

        if (
            activeTrip?.id !== trip.id ||
            generation !== currentGeneration
        ) return;

        const update: TripUpdate = {
            tripId: trip.id,
            coords,
            distance,
            ringing,
            timestamp: latest.timestamp,
        };

        await AsyncStorage.setItem(
            UPDATE_KEY,
            JSON.stringify(update)
        );

        console.log("Remaining distance:", distance);

        if (ringing && !wasRinging) {

            const currentTrip = await getActiveTrip();

            if (
                currentTrip?.id === trip.id &&
                generation === currentGeneration
            ) {
                console.log("Destination alarm triggered");

                await startAlarm();
            }
        }
    });

    taskQueue = work.catch((error) => {
        console.error("Background task error:", error);
    });

    await taskQueue;
});


// START BACKGROUND TRACKING

export async function startBackgroundTracking(
    destination?: Coords,
    radius?: number
) {

    if (!destination || !radius || radius <= 0) {
        throw new Error("Select destination and radius first");
    }

    const foreground =
        await Location.requestForegroundPermissionsAsync();

    if (!foreground.granted) {
        throw new Error("Foreground permission denied");
    }

    const background =
        await Location.requestBackgroundPermissionsAsync();

    if (!background.granted) {
        throw new Error("Background permission denied");
    }

    await stopBackgroundTracking();

    const trip: Trip = {
        id: String(Date.now()),
        destination,
        radius,
        startedAt: Date.now(),
    };

    await AsyncStorage.setItem(
        TRIP_KEY,
        JSON.stringify(trip)
    );

    try {

        await Location.startLocationUpdatesAsync(TASK_NAME, {

            accuracy: Location.Accuracy.High,

            timeInterval: 5000,

            distanceInterval: 0,

            foregroundService: {
                notificationTitle: "WakeMeThere",
                notificationBody: "Tracking your destination",
                notificationColor: "#2563eb",
                killServiceOnDestroy: true,
            },
        });

    } catch (error) {

        await stopBackgroundTracking();

        throw error;
    }
}


// STOP TRACKING

export async function stopBackgroundTracking() {

    generation++;

    await AsyncStorage.removeItem(TRIP_KEY);

    try {

        const running =
            await Location.hasStartedLocationUpdatesAsync(
                TASK_NAME
            );

        if (running) {
            await Location.stopLocationUpdatesAsync(TASK_NAME);
        }

    } finally {

        stopAlarm();

        await AsyncStorage.removeItem(UPDATE_KEY);
    }
}


// RETURN DATA TO APP.TSX

export async function getBackgroundState() {

    const trip = await getActiveTrip();

    const update = await getTripUpdate();

    return {
        trip,
        update:
            trip && update?.tripId === trip.id
                ? update
                : null,
    };
}


// TEMPORARY COMPATIBILITY WITH TEST SCREEN

export async function getLastBackgroundUpdate() {

    const { update } = await getBackgroundState();

    return update
        ? new Date(update.timestamp).toISOString()
        : null;
}
