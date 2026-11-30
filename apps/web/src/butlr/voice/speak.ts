import { msg } from "gt-react";

import { getClientSettings } from "~/hooks/useSettings";
import { m } from "~/i18n/messages";
import type { SpokenTemplates } from "./spokenLine";

const named = (name: string | null, withName: () => string, without: () => string) =>
  name ? withName() : without();

export const SPOKEN_TEMPLATES: SpokenTemplates = {
  done: [
    (summary, name) =>
      named(
        name,
        () => m(msg("Hey {name}, that's done. {summary}", { name, summary })),
        () => m(msg("That's done. {summary}", { summary })),
      ),
    (summary, name) =>
      named(
        name,
        () => m(msg("All set, {name}. {summary}", { name, summary })),
        () => m(msg("All set. {summary}", { summary })),
      ),
    (summary, name) =>
      named(
        name,
        () => m(msg("{name}, good news. {summary}", { name, summary })),
        () => m(msg("Good news. {summary}", { summary })),
      ),
  ],
  doneAsk: [
    (summary, question, name) =>
      named(
        name,
        () => m(msg("Hey {name}, {summary} {question}", { name, summary, question })),
        () => m(msg("{summary} {question}", { summary, question })),
      ),
    (summary, question, name) =>
      named(
        name,
        () => m(msg("Done, {name}. {summary} {question}", { name, summary, question })),
        () => m(msg("Done. {summary} {question}", { summary, question })),
      ),
  ],
  doneTitle: [
    (title, name) =>
      named(
        name,
        () => m(msg("Hey {name}, {title} is done.", { name, title })),
        () => m(msg("{title} is done.", { title })),
      ),
    (title, name) =>
      named(
        name,
        () => m(msg("All done with {title}, {name}.", { name, title })),
        () => m(msg("All done with {title}.", { title })),
      ),
  ],
  question: [
    (question, name) =>
      named(
        name,
        () => m(msg("{name}, quick question: {question}", { name, question })),
        () => m(msg("Quick question: {question}", { question })),
      ),
    (question, name) =>
      named(
        name,
        () => m(msg("Hey {name}, I need you for a sec. {question}", { name, question })),
        () => m(msg("I need you for a sec. {question}", { question })),
      ),
  ],
  questionTitle: [
    (title, name) =>
      named(
        name,
        () => m(msg("{name}, {title} needs your answer.", { name, title })),
        () => m(msg("{title} needs your answer.", { title })),
      ),
  ],
  approval: [
    (title, name) =>
      named(
        name,
        () => m(msg("{name}, I need your OK in {title}.", { name, title })),
        () => m(msg("I need your OK in {title}.", { title })),
      ),
    (title, name) =>
      named(
        name,
        () => m(msg("Hey {name}, can I go ahead in {title}?", { name, title })),
        () => m(msg("Can I go ahead in {title}?", { title })),
      ),
  ],
  failed: [
    (title, name) =>
      named(
        name,
        () => m(msg("Sorry {name}, something went wrong in {title}.", { name, title })),
        () => m(msg("Something went wrong in {title}.", { title })),
      ),
  ],
  limited: [() => m(msg("You've reached your usage limit."))],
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

/** Every voice this device offers, local language first, then English, then the rest. */
export function availableVoices(): ReadonlyArray<SpeechSynthesisVoice> {
  if (!canSpeak()) return [];
  const language = (navigator.language || "en").slice(0, 2);
  const rank = (voice: SpeechSynthesisVoice) =>
    voice.lang.startsWith(language) ? 0 : voice.lang.startsWith("en") ? 1 : 2;
  return [...window.speechSynthesis.getVoices()].toSorted(
    (left, right) => rank(left) - rank(right) || left.name.localeCompare(right.name),
  );
}

/** Calls `onChange` when the device's voice list loads or changes; returns the unsubscribe. */
export function watchVoices(onChange: () => void): () => void {
  if (!canSpeak()) return () => undefined;
  window.speechSynthesis.addEventListener("voiceschanged", onChange);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", onChange);
}

function pickVoice(preferred: string | null): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const chosen = preferred ? voices.find((voice) => voice.voiceURI === preferred) : undefined;
  if (chosen) return chosen;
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
export async function speakLine(
  text: string,
  options: { readonly chime?: boolean; readonly voice?: string | null } = {},
) {
  if (!canSpeak() || !text.trim()) return;
  window.speechSynthesis.cancel();
  if (options.chime !== false) await chime();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(options.voice ?? getClientSettings().butlrVoiceName ?? null);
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
