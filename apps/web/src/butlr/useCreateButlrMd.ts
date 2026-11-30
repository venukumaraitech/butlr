import type { EnvironmentId } from "@butlr/contracts";
import { useGT } from "gt-react";

import { toastManager } from "~/components/ui/toast";
import { useAtomCommand } from "~/state/use-atom-command";
import { butlrCreateButlrMd } from "./state";

/** Creates a project's BUTLR.md from the starter template; an existing one is never touched. */
export function useCreateButlrMd() {
  const gt = useGT();
  const create = useAtomCommand(butlrCreateButlrMd, {
    label: "create BUTLR.md",
    reportFailure: false,
  });
  return async (environmentId: EnvironmentId, cwd: string) => {
    const result = await create({ environmentId, input: { cwd } });
    if (result._tag === "Failure") {
      toastManager.add({ type: "error", title: gt("Could not create BUTLR.md.") });
      return false;
    }
    toastManager.add(
      result.value.created
        ? {
            type: "success",
            title: gt("Added BUTLR.md"),
            description: gt("Your agents read it before every task. Make it yours."),
          }
        : {
            type: "info",
            title: gt("This project already has a BUTLR.md"),
            description: gt("Your agents already read it before every task."),
          },
    );
    return true;
  };
}
