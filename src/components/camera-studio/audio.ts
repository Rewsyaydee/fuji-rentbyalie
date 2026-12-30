import type { RigKey } from "./types";

export interface StudioAudio {
  setEnabled: (on: boolean) => void;
  isEnabled: () => boolean;
  playAfBeep: (activeKey: RigKey) => void;
  playShutterClick: (activeKey: RigKey) => void;
  dispose: () => void;
}

/**
 * Tiny procedural shutter synth ported from 3DmodelDSLRcamera.html.
 * Muted by default: the AudioContext is only created after an explicit
 * user gesture enables sound, so autoplay policies stay happy.
 */
export function createStudioAudio(initialEnabled = false): StudioAudio {
  let enabled = initialEnabled;
  let ctx: AudioContext | null = null;
  let noiseBuffer: AudioBuffer | null = null;

  const ensure = () => {
    if (typeof window === "undefined") return;
    try {
      if (!ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (Ctor) ctx = new Ctor();
      }
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
    } catch {
      ctx = null;
    }
  };

  const getNoise = (audio: AudioContext): AudioBuffer => {
    const seconds = 0.14;
    if (
      noiseBuffer &&
      noiseBuffer.sampleRate === audio.sampleRate &&
      noiseBuffer.duration >= seconds
    ) {
      return noiseBuffer;
    }
    const size = Math.floor(audio.sampleRate * seconds);
    const buffer = audio.createBuffer(1, size, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buffer;
    return buffer;
  };

  const playAfBeep = (activeKey: RigKey) => {
    if (!enabled) return;
    ensure();
    const audio = ctx;
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    const base = activeKey === "xm5" ? 2760 : activeKey === "xt30" ? 2580 : 2140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.setValueAtTime(base + 290, now + 0.042);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.088);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  };

  const playShutterClick = (activeKey: RigKey) => {
    if (!enabled) return;
    ensure();
    const audio = ctx;
    if (!audio) return;
    const now = audio.currentTime;
    const isFuji = activeKey === "xt30" || activeKey === "xm5";

    const osc = audio.createOscillator();
    const oscGain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isFuji ? 225 : 158, now);
    osc.frequency.exponentialRampToValueAtTime(
      isFuji ? 68 : 40,
      now + (isFuji ? 0.042 : 0.068),
    );
    oscGain.gain.setValueAtTime(isFuji ? 0.14 : 0.23, now);
    oscGain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + (isFuji ? 0.05 : 0.078),
    );
    osc.connect(oscGain);
    oscGain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.08);

    const buffer = getNoise(audio);
    const makeSnap = (
      offset: number,
      freq: number,
      peak: number,
      dur: number,
    ) => {
      const src = audio.createBufferSource();
      src.buffer = buffer;
      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq;
      filter.Q.value = isFuji ? 2.5 : 1.55;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      src.start(now + offset);
      src.stop(now + offset + dur + 0.01);
    };
    if (isFuji) {
      makeSnap(0.0, 3650, 0.2, 0.02);
      makeSnap(0.028, 2850, 0.15, 0.026);
    } else {
      makeSnap(0.0, 2600, 0.24, 0.032);
      makeSnap(0.038, 1900, 0.18, 0.048);
    }
  };

  return {
    setEnabled: (on) => {
      enabled = on;
      if (on) ensure();
    },
    isEnabled: () => enabled,
    playAfBeep,
    playShutterClick,
    dispose: () => {
      const audio = ctx;
      ctx = null;
      noiseBuffer = null;
      if (audio) void audio.close().catch(() => {});
    },
  };
}
