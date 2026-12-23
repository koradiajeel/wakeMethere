import { Vibration } from "react-native";

// Start vibrating in a repeating pattern: wait 0ms, vibrate 800ms, pause 400ms, repeat
export function startAlarm() {
  Vibration.vibrate([0, 800, 400], true);
}

export function stopAlarm() {
  Vibration.cancel();
}