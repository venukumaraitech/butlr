import { useAtomValue } from "@effect/atom-react";
import { useGT } from "gt-react";
import { useState } from "react";

import { ButlrWordmark } from "~/components/ButlrWordmark";
import { usePrimaryEnvironmentId } from "~/state/environments";
import { serverEnvironment } from "~/state/server";
import { greetingName } from "./greetingName";

type DayPart = "morning" | "afternoon" | "evening";

function dayPartForHour(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

/** The butler's time-of-day greeting above the new-thread heading, by name when the computer knows it. */
export function ButlrGreeting() {
  const gt = useGT();
  // Fixed at mount: a greeting that flips while someone is typing would be distracting.
  const [dayPart] = useState(() => dayPartForHour(new Date().getHours()));
  const accountName = useAtomValue(
    serverEnvironment.configValueAtom(usePrimaryEnvironmentId()),
    (config) => config?.accountName,
  );
  const name = greetingName(accountName);
  const text =
    name === null
      ? dayPart === "morning"
        ? gt("Good morning")
        : dayPart === "afternoon"
          ? gt("Good afternoon")
          : gt("Good evening")
      : dayPart === "morning"
        ? gt("Good morning, {name}", { name })
        : dayPart === "afternoon"
          ? gt("Good afternoon, {name}", { name })
          : gt("Good evening, {name}", { name });
  return (
    <p
      data-butlr-greeting=""
      className="mb-4 inline-flex items-center gap-2.5 text-lg font-medium tracking-tight text-primary"
    >
      <ButlrWordmark aria-hidden className="h-4.5 w-auto" />
      {text}
    </p>
  );
}
