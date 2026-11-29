import { msg } from "gt-react";

import { m } from "~/i18n/messages";
import type { SpokenTemplates } from "./spokenLine";

export const SPOKEN_TEMPLATES: SpokenTemplates = {
  done: (summary) => m(msg("Done. {summary}", { summary })),
  doneTitle: (title) => m(msg("All done with {title}.", { title })),
  question: (question, name) =>
    name
      ? m(msg("{name}, quick question: {question}", { name, question }))
      : m(msg("Quick question: {question}", { question })),
  questionTitle: (title, name) =>
    name
      ? m(msg("{name}, {title} needs your answer.", { name, title }))
      : m(msg("{title} needs your answer.", { title })),
  approval: (title, name) =>
    name
      ? m(msg("{name}, I need your OK in {title}.", { name, title }))
      : m(msg("I need your OK in {title}.", { title })),
  failed: (title) => m(msg("Something went wrong in {title}.", { title })),
  limited: () => m(msg("You've reached your usage limit.")),
};

// Soft, friendly system voices, best first; the first one this device has is used.
const PREFERRED_VOICES = [
  /Ava|Samantha|Allison|Susan/u,
  /Aria|Jenny|Michelle|Sonia|Libby/u,
  /Google (US|UK) English/u,
  /Zira|Hazel/u,
];

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const language = (navigator.language || "en").slice(0, 2);
  const local = voices.filter((voice) => voice.lang.startsWith(language));
  const pool = local.length > 0 ? local : voices.filter((voice) => voice.lang.startsWith("en"));
  for (const pattern of PREFERRED_VOICES) {
    const match = pool.find((voice) => pattern.test(voice.name));
    if (match) return match;
  }
  return pool[0] ?? null;
}

let audioContext: AudioContext | null = null;

/** A short, soft two-note chime before Butlr speaks, so the voice never startles. */
function chime(): Promise<void> {
  try {
    audioContext ??= new AudioContext();
    const context = audioContext;
    const start = context.currentTime + 0.01;
    for (const [index, frequency] of [880, 1320].entries()) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      const at = start + index * 0.11;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.07, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.3);
    }
    return new Promise((resolve) => setTimeout(resolve, 420));
  } catch {
    return Promise.resolve();
  }
}

/** Says one short line in Butlr's voice. A newer line replaces one still being spoken. */
export async function speakLine(text: string, options: { readonly chime?: boolean } = {}) {
  if (!canSpeak() || !text.trim()) return;
  window.speechSynthesis.cancel();
  if (options.chime !== false) await chime();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }
  // A touch brighter and calmer than the default reads as friendly rather than robotic.
  utterance.pitch = 1.12;
  utterance.rate = 0.98;
  utterance.volume = 0.9;
  window.speechSynthesis.speak(utterance);
}

/** Whether a moment should be spoken now, given the person's choice and the window's focus. */
export function shouldSpeak(mode: "off" | "away" | "always" | undefined): boolean {
  if ((mode !== "away" && mode !== "always") || !canSpeak()) return false;
  if (mode === "always") return true;
  return document.visibilityState !== "visible" || !document.hasFocus();
}
