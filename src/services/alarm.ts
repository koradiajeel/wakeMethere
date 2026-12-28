
import { Vibration } from "react-native";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import type { AudioPlayer } from "expo-audio";

let player: AudioPlayer | null = null;
let alarmActive = false;

export async function startAlarm() {
    if (alarmActive) return;

    alarmActive = true;

    Vibration.vibrate([0, 800, 400], true);

    try {
        await setAudioModeAsync({
            playsInSilentMode: true,
            shouldPlayInBackground: true,
        });

        if (!alarmActive) return;

        player = createAudioPlayer(
            require("../../assets/sounds/alarm.wav")
        );

        player.loop = true;
        player.volume = 1.0;
        player.play();

    } catch (error) {
        console.error("Alarm audio error:", error);
    }
}

export function stopAlarm() {
    alarmActive = false;

    Vibration.cancel();

    if (player) {
        player.pause();
        player.remove();
        player = null;
    }
}
