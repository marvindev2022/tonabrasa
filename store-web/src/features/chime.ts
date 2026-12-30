const NOTES = [880, 1320, 880, 1320, 880, 1320];
const NOTE_SECONDS = 0.18;

let context: AudioContext | null = null;

export const unlockSound = () => {
  context ??= new AudioContext();
  return context.resume();
};

export const playChime = () => {
  if (!context) return;
  void context.resume();
  const start = context.currentTime;
  NOTES.forEach((frequency, index) => {
    const at = start + index * NOTE_SECONDS;
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.4, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + NOTE_SECONDS);
    oscillator.connect(gain).connect(context!.destination);
    oscillator.start(at);
    oscillator.stop(at + NOTE_SECONDS);
  });
};
