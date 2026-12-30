
import { useState } from "react";
import { View, Text, Button, StyleSheet } from "react-native";

import {
    startBackgroundTracking,
    stopBackgroundTracking,
    getLastBackgroundUpdate,
} from "../services/backgroundLocation";

type Props = {
    onClose: () => void;
};

export default function BackgroundTestScreen({
    onClose,
}: Props) {

    const [status, setStatus] = useState("Not started");

    const [lastUpdate, setLastUpdate] = useState("--");

    const [busy, setBusy] = useState(false);

    const start = async () => {
        setBusy(true);

        try {
            await startBackgroundTracking();
            setStatus("Tracking active");
        } catch (error) {
            setStatus(String(error));
        } finally {
            setBusy(false);
        }
    };

    const refresh = async () => {
        try {
            const timestamp = await getLastBackgroundUpdate();

            setLastUpdate(
                timestamp
                    ? new Date(timestamp).toLocaleTimeString()
                    : "No GPS update yet"
            );
        } catch (error) {
            setStatus(String(error));
        }
    };

    const stop = async () => {
        setBusy(true);

        try {
            await stopBackgroundTracking();
            setStatus("Stopped");
        } catch (error) {
            setStatus(String(error));
        } finally {
            setBusy(false);
        }
    };

    const close = async () => {
        setBusy(true);

        try {
            await stopBackgroundTracking();
            onClose();
        } catch (error) {
            setStatus(String(error));
            setBusy(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                Background GPS Test
            </Text>

            <Text>{status}</Text>

            <Text style={styles.label}>
                Last GPS update
            </Text>

            <Text style={styles.time}>
                {lastUpdate}
            </Text>

            <Button
                title="Start Background GPS"
                onPress={start}
                disabled={busy}
            />

            <Button
                title="Refresh Last Update"
                onPress={refresh}
                disabled={busy}
            />

            <Button
                title="Stop Background GPS"
                onPress={stop}
                disabled={busy}
                color="#dc2626"
            />

            <Button
                title="Back"
                onPress={close}
                disabled={busy}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        justifyContent: "center",
        backgroundColor: "#fff",
        gap: 20,
    },
    title: {
        fontSize: 26,
        fontWeight: "bold",
        textAlign: "center",
    },
    label: {
        fontSize: 16,
        textAlign: "center",
    },
    time: {
        fontSize: 32,
        fontWeight: "bold",
        textAlign: "center",
    },
});
