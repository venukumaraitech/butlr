import { BUTLR_WS_METHODS } from "@butlr/contracts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcSubscriptionAtomFamily,
} from "@butlr/client-runtime/state/runtime";

import { connectionAtomRuntime } from "../connection/runtime";

export const butlrSpokenLine = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "butlr:spoken-line",
  tag: BUTLR_WS_METHODS.spokenLine,
});

export const butlrBoardLive = createEnvironmentRpcSubscriptionAtomFamily(connectionAtomRuntime, {
  label: "butlr:board:live",
  tag: BUTLR_WS_METHODS.boardSubscribe,
  idleTtlMs: 60_000,
});

export const butlrBoardUpdate = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "butlr:board:update",
  tag: BUTLR_WS_METHODS.boardUpdate,
});

export const butlrCreateButlrMd = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "butlr:create-butlr-md",
  tag: BUTLR_WS_METHODS.createButlrMd,
});
