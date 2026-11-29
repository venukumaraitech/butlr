import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@butlr/contracts";
import { useState } from "react";

import { serverEnvironment } from "~/state/server";
import { greetingName } from "./greetingName";

export type DayPart = "morning" | "afternoon" | "evening";

function dayPartForHour(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

/** Fixed at mount: a greeting that flips while someone is typing would be distracting. */
export function useDayPart(): DayPart {
  const [dayPart] = useState(() => dayPartForHour(new Date().getHours()));
  return dayPart;
}

/** The name Butlr greets its owner by: the one they chose, else the OS account's first name. */
export function useOwnerName(environmentId: EnvironmentId | null): string | null {
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const chosen = config?.settings.ownerName?.trim();
  return chosen ? chosen : greetingName(config?.accountName);
}
