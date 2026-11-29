import type { ButlrVoiceMode } from "@butlr/contracts/settings";
import { Volume2Icon } from "lucide-react";
import { T, useGT } from "gt-react";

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
import { canSpeak, speakLine } from "./speak";

/** Butlr says hello, by name when it knows one. */
function useVoicePreview() {
  const gt = useGT();
  const name = useOwnerName(usePrimaryEnvironmentId());
  return () =>
    void speakLine(
      name
        ? gt("Hi {name}. I'll let you know when your agents need you.", { name })
        : gt("Hi. I'll let you know when your agents need you."),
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
      <Button size="sm" variant="outline" onClick={preview}>
        <Volume2Icon aria-hidden />
        <T>Preview</T>
      </Button>
    </div>
  );
}
