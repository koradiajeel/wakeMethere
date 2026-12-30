
import { Vibration } from "react-native";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import type { AudioPlayer } from "expo-audio";

let player: AudioPlayer | null = null;

let alarmActive = false;

let session = 0;


// START ALARM

export async function startAlarm() {

    if (alarmActive) return;

    alarmActive = true;

    const currentSession = ++session;

    Vibration.vibrate([0, 800, 400], true);

    try {

        await setAudioModeAsync({
            playsInSilentMode: true,
            shouldPlayInBackground: true,
            interruptionMode: "doNotMix",
        });

        if (!alarmActive || session !== currentSession) {
            return;
        }

        player = createAudioPlayer(
            require("../../assets/sounds/alarm.wav")
        );

        player.loop = true;

        player.volume = 1.0;

        // Enable lock-screen audio controls

        try {
            player.setActiveForLockScreen(true, {
                title: "Wake up!",
                artist: "WakeMeThere",
                albumTitle: "Destination Alarm",
            });
        } catch (error) {
            console.error("Lock screen controls error:", error);
        }

        player.play();

        console.log("Alarm started");

    } catch (error) {

        console.error("Alarm audio error:", error);
    }
}


// STOP ALARM

export function stopAlarm() {

    alarmActive = false;

    session++;

    Vibration.cancel();

    if (player) {

        const currentPlayer = player;

        player = null;

        try {

            currentPlayer.pause();

            currentPlayer.setActiveForLockScreen(false);

        } finally {

            currentPlayer.remove();
        }
    }

    console.log("Alarm stopped");
}
