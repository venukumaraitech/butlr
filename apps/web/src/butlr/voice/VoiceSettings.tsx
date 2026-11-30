import type { ButlrVoiceMode } from "@butlr/contracts/settings";
import { Volume2Icon } from "lucide-react";
import { T, useGT } from "gt-react";
import { useSyncExternalStore } from "react";

import { usePrimaryEnvironmentId } from "~/state/environments";
import { Button } from "~/components/ui/button";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useClientSettings, updateClientSettings } from "~/hooks/useSettings";
import { useOwnerName } from "../personal";
import { availableVoices, canSpeak, speakLine, watchVoices } from "./speak";

/** Butlr says hello, by name when it knows one. */
function useVoicePreview() {
  const gt = useGT();
  const name = useOwnerName(usePrimaryEnvironmentId());
  return (voice?: string | null) =>
    void speakLine(
      name
        ? gt("Hi {name}. I'll let you know when your agents need you.", { name })
        : gt("Hi. I'll let you know when your agents need you."),
      voice === undefined ? {} : { voice },
    );
}

const AUTO_VOICE = "auto";
const voiceListKey = () =>
  availableVoices()
    .map((voice) => voice.voiceURI)
    .join("\n");

/** The device's voices; browsers load them late, so this follows `voiceschanged`. */
function useDeviceVoices() {
  useSyncExternalStore(watchVoices, voiceListKey, () => "");
  return availableVoices();
}

function VoicePicker(props: { readonly onPreview: (voice: string | null) => void }) {
  const gt = useGT();
  const selected = useClientSettings((settings) => settings.butlrVoiceName);
  const voices = useDeviceVoices();
  const current = voices.find((voice) => voice.voiceURI === selected);
  const value = current ? current.voiceURI : AUTO_VOICE;
  if (voices.length === 0) return null;
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (typeof next !== "string") return;
        const voice = next === AUTO_VOICE ? null : next;
        void updateClientSettings({ butlrVoiceName: voice });
        props.onPreview(voice);
      }}
    >
      <SelectTrigger size="sm" className="w-full sm:w-64" aria-label={gt("Voice")}>
        <SelectValue>{current ? current.name : gt("Butlr's pick")}</SelectValue>
      </SelectTrigger>
      <SelectPopup align="end" alignItemWithTrigger={false} className="max-h-80">
        <SelectItem hideIndicator value={AUTO_VOICE}>
          {gt("Butlr's pick")}
        </SelectItem>
        {voices.map((voice) => (
          <SelectItem key={voice.voiceURI} hideIndicator value={voice.voiceURI}>
            {voice.name}
            <span className="ms-2 text-muted-foreground text-xs">{voice.lang}</span>
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );
}

function useVoiceModeLabels(): Record<ButlrVoiceMode, string> {
  const gt = useGT();
  return {
    off: gt("Off"),
    away: gt("When Butlr is in the background"),
    always: gt("Always"),
  };
}

/** The voice control shared by Settings and the Welcome page. */
export function VoiceModeControl() {
  const gt = useGT();
  const mode = useClientSettings((settings) => settings.butlrVoice);
  const labels = useVoiceModeLabels();
  const preview = useVoicePreview();
  if (!canSpeak()) {
    return (
      <p className="text-xs text-muted-foreground">
        <T>This browser cannot speak. The desktop app can.</T>
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={mode}
        onValueChange={(value) => {
          if (value !== "off" && value !== "away" && value !== "always") return;
          void updateClientSettings({ butlrVoice: value });
          if (value !== "off") preview();
        }}
      >
        <SelectTrigger size="sm" className="w-full sm:w-64" aria-label={gt("Butlr's voice")}>
          <SelectValue>{labels[mode]}</SelectValue>
        </SelectTrigger>
        <SelectPopup align="end" alignItemWithTrigger={false}>
          {(Object.keys(labels) as Array<ButlrVoiceMode>).map((value) => (
            <SelectItem key={value} hideIndicator value={value}>
              {labels[value]}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
      {mode !== "off" ? <VoicePicker onPreview={preview} /> : null}
      <Button size="sm" variant="outline" onClick={() => preview()}>
        <Volume2Icon aria-hidden />
        <T>Preview</T>
      </Button>
    </div>
  );
}
