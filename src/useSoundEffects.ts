import { useEffect, useRef, useState } from "react";

export type Cue = "select" | "step" | "success";

type Tone = {
  pitch: number;
  offset: number;
  duration: number;
  volume: number;
  type?: OscillatorType;
};

const sounds: Record<Cue, Tone[]> = {
  select: [{ pitch: 659.25, offset: 0, duration: 0.065, volume: 0.06, type: "triangle" }],
  step: [
    { pitch: 523.25, offset: 0, duration: 0.09, volume: 0.065 },
    { pitch: 783.99, offset: 0.034, duration: 0.12, volume: 0.045 },
  ],
  success: [
    { pitch: 523.25, offset: 0, duration: 0.17, volume: 0.07 },
    { pitch: 659.25, offset: 0.068, duration: 0.21, volume: 0.064 },
    { pitch: 1046.50, offset: 0.138, duration: 0.26, volume: 0.052 },
  ],
};

const preferenceKey = "essentials-sound";

function readPreference() {
  try {
    return localStorage.getItem(preferenceKey) === "on";
  } catch {
    return false;
  }
}

export function useSoundEffects() {
  const supported = typeof window.AudioContext === "function";
  const [enabled, setEnabled] = useState(readPreference);
  const permitted = useRef(enabled);
  const output = useRef<{ context: AudioContext; gain: GainNode } | null>(null);
  const lastCueAt = useRef(-Infinity);

  useEffect(() => () => {
    if (output.current) void output.current.context.close().catch(() => {});
    output.current = null;
  }, []);

  async function play(cue: Cue) {
    if (!supported || !permitted.current) return;
    try {
      if (!output.current) {
        const context = new AudioContext();
        const gain = context.createGain();
        gain.gain.value = 0.65;
        gain.connect(context.destination);
        output.current = { context, gain };
      }

      const { context, gain } = output.current;
      if (context.state !== "running") await context.resume();
      if (!permitted.current || context.state !== "running") return;

      const now = context.currentTime;
      if (cue !== "success" && now - lastCueAt.current < 0.08) return;
      lastCueAt.current = now;

      for (const tone of sounds[cue]) {
        const start = now + 0.012 + tone.offset;
        const end = start + tone.duration;
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = tone.type ?? "sine";
        oscillator.frequency.setValueAtTime(tone.pitch, start);
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.exponentialRampToValueAtTime(tone.volume, start + 0.012);
        envelope.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(envelope);
        envelope.connect(gain);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
        };
        oscillator.start(start);
        oscillator.stop(end);
      }
    } catch {
      // If audio is blocked, the checkout still responds to the action.
    }
  }

  function toggle() {
    const next = !permitted.current;
    permitted.current = next;
    setEnabled(next);
    try {
      localStorage.setItem(preferenceKey, next ? "on" : "off");
    } catch {
      // The toggle still works for the current visit.
    }

    if (output.current) {
      const { gain, context } = output.current;
      gain.gain.setTargetAtTime(next ? 0.65 : 0, context.currentTime, 0.008);
    }
    if (next) {
      lastCueAt.current = -Infinity;
      void play("select");
    }
  }

  return { supported, enabled: supported && enabled, toggle, play };
}
