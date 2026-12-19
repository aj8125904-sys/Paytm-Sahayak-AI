// Air-Gap Media Registry: keeps active camera streams and SpeechRecognition handles
// completely decoupled from AI/voice APIs so /secure-pin can unconditionally kill all
// recording hardware and TTS speech without importing any AI modules.

interface StoppableRecognition {
  stop?: () => void;
  abort?: () => void;
}

const activeStreams = new Set<MediaStream>();
const activeRecognitions = new Set<StoppableRecognition>();
const cleanupListeners = new Set<() => void>();

export function registerMediaStream(stream: MediaStream): void {
  activeStreams.add(stream);
}

export function unregisterMediaStream(stream: MediaStream): void {
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore already-stopped track errors
    }
  });
  activeStreams.delete(stream);
}

export function registerRecognition(instance: StoppableRecognition): void {
  activeRecognitions.add(instance);
}

export function unregisterRecognition(instance: StoppableRecognition): void {
  activeRecognitions.delete(instance);
}

export function onAirGapTearDown(fn: () => void): () => void {
  cleanupListeners.add(fn);
  return () => {
    cleanupListeners.delete(fn);
  };
}

export function stopAllActiveMediaStreams(): void {
  // 1. Stop browser speech synthesis immediately
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore unsupported synthesis
  }

  // 2. Abort any active SpeechRecognition instances
  for (const rec of activeRecognitions) {
    try {
      rec.abort?.();
      rec.stop?.();
    } catch {
      // Ignore
    }
  }
  activeRecognitions.clear();

  // 3. Stop every active camera/mic MediaStream track so the browser red dot turns OFF immediately
  for (const stream of activeStreams) {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore
      }
    });
  }
  activeStreams.clear();

  // 4. Notify mounted components to reset listening/camera UI flags
  for (const fn of cleanupListeners) {
    try {
      fn();
    } catch {
      // Ignore listener error
    }
  }
}
