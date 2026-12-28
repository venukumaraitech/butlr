import type { EnvironmentId } from "@butlr/contracts/baseSchemas";
import { useServerConfigEnvironmentIds } from "~/state/entities";

export function useSupportsMultiplePullRequests(environmentId: EnvironmentId | null): boolean {
  const configuredEnvironmentIds = useServerConfigEnvironmentIds();
  return environmentId !== null && configuredEnvironmentIds.has(environmentId);
}
