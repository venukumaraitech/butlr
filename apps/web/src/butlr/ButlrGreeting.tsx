import { useGT } from "gt-react";
import { useState } from "react";

import { ButlrWordmark } from "~/components/ButlrWordmark";

type DayPart = "morning" | "afternoon" | "evening";

function dayPartForHour(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

/** The butler's time-of-day greeting above the new-thread heading. */
export function ButlrGreeting() {
  const gt = useGT();
  // Fixed at mount: a greeting that flips while someone is typing would be distracting.
  const [dayPart] = useState(() => dayPartForHour(new Date().getHours()));
  const text =
    dayPart === "morning"
      ? gt("Good morning")
      : dayPart === "afternoon"
        ? gt("Good afternoon")
        : gt("Good evening");
  return (
    <p
      data-butlr-greeting=""
      className="mb-3 inline-flex items-center gap-2 text-sm font-medium tracking-normal text-primary"
    >
      <ButlrWordmark tone="brand" aria-hidden className="h-3 w-auto" />
      {text}
    </p>
  );
}
