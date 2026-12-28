
import React from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
} from "react-native";

type Props = {
    distance: number | null;
    onAwake: () => void;
};

export default function AlarmScreen({
    distance,
    onAwake,
}: Props) {
    return (
        <View style={styles.container}>
           <StatusBar barStyle="light-content" />

            <View style={styles.iconContainer}>
                <Text style={styles.alarmIcon}>⏰</Text>
            </View>

            <Text style={styles.title}>Wake up!</Text>

            <Text style={styles.subtitle}>
                You are approaching your destination.
            </Text>

            <Text style={styles.distance}>
                {distance !== null
                    ? `${distance.toFixed(2)} km`
                    : "-- km"}
            </Text>

            <Text style={styles.label}>
                Distance remaining
            </Text>

            <TouchableOpacity
                style={styles.button}
                onPress={onAwake}
                accessibilityRole="button"
            >
                <Text style={styles.buttonText}>
                    I'm Awake
                </Text>
            </TouchableOpacity>

            <Text style={styles.footer}>
                Dismiss alarm and stop tracking
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#101114",
        alignItems: "center",
        justifyContent: "center",
        padding: 25,
    },
    iconContainer: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: "#3e2024",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 25,
    },
    alarmIcon: {
        fontSize: 55,
    },
    title: {
        fontSize: 38,
        fontWeight: "bold",
        color: "#ffffff",
    },
    subtitle: {
        fontSize: 16,
        color: "#a1a1aa",
        textAlign: "center",
        marginTop: 12,
    },
    distance: {
        fontSize: 48,
        fontWeight: "bold",
        color: "#ffffff",
        marginTop: 40,
    },
    label: {
        fontSize: 15,
        color: "#a1a1aa",
        marginTop: 5,
    },
    button: {
        backgroundColor: "#ef4444",
        width: "100%",
        padding: 20,
        borderRadius: 16,
        alignItems: "center",
        marginTop: 50,
    },
    buttonText: {
        color: "#ffffff",
        fontSize: 20,
        fontWeight: "bold",
    },
    footer: {
        color: "#71717a",
        fontSize: 13,
        marginTop: 15,
    },
});
