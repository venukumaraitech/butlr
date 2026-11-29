import { useGT } from "gt-react";

import { ButlrWordmark } from "~/components/ButlrWordmark";
import { usePrimaryEnvironmentId } from "~/state/environments";
import { useDayPart, useOwnerName } from "./personal";

/** The butler's time-of-day greeting above the new-thread heading, by name when it knows one. */
export function ButlrGreeting() {
  const gt = useGT();
  const dayPart = useDayPart();
  const name = useOwnerName(usePrimaryEnvironmentId());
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
