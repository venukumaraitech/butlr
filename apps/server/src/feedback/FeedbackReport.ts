import { AgentFeedbackKind, AgentFeedbackTrace } from "@butlr/contracts/agentFeedback";
import { resolveT3McpToolId } from "@butlr/shared/t3McpToolPresentation";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";

// Code points, as the scrubber caps them, so a valid input stays a valid report after redaction.
const FeedbackText = Schema.String.check(Schema.isMaxCodePoints(300));

/** Turns the outline of a requested report covers at least. */
export const FEEDBACK_TRACE_TURNS = 5;

const reportFields = {
  kind: AgentFeedbackKind,
  subject: Schema.String.annotate({
    description: "Butlr tool name, `butlr` command, or `general`.",
  }),
  expected: FeedbackText,
  actual: FeedbackText,
  workaround: FeedbackText.annotate({ description: "What you did instead, or empty." }),
  // Annotate before the default: an annotation after it never reaches the JSON schema.
  userRequested: Schema.Boolean.annotate({ description: "The user asked for this report." }).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(false)),
  ),
};

export const FeedbackInput = Schema.Struct({
  ...reportFields,
  turns: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))
    .annotate({
      description: "How many recent turns, counting this one, the problem spans.",
    })
    .pipe(Schema.withDecodingDefaultKey(Effect.succeed(1))),
});

export const FeedbackTrace = AgentFeedbackTrace;
export type FeedbackTrace = AgentFeedbackTrace;

const storedFields = {
  id: Schema.String,
  threadId: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  source: Schema.Literals(["mcp", "cli"]),
  sent: Schema.Boolean,
};

export const FeedbackReport = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace),
});

export const automaticFeedbackNote = (sent: boolean) =>
  sent
    ? "Queued metadata for delivery, including kind and subject. The report text (expected, actual, workaround), threadId, id and createdAt stayed local. No conversation was sent."
    : "Saved locally. Nothing was sent.";

/** The local report and delivery status for automatic feedback. */
export const FeedbackSubmitResult = Schema.Struct({
  ...reportFields,
  ...storedFields,
  note: Schema.optionalKey(Schema.String),
  trace: Schema.NullOr(FeedbackTrace.mapFields(Struct.omit(["entries"]))),
});

export const FEEDBACK_AWAITING_APPROVAL_NOTE =
  "The user sees this report in a card and chooses there whether to send it and whether to include the conversation. Nothing is sent until they do, and you will not learn their choice. Do not wait for it or send it another way. Call again only if the user asks to change it; that shows a new card.";

/** What `butlr_feedback` answers for a requested report: shown to the user, not yet sent. */
export const FeedbackAwaitingApproval = Schema.Struct({
  status: Schema.Literal("awaiting_approval"),
  note: Schema.String,
});
export type FeedbackAwaitingApproval = typeof FeedbackAwaitingApproval.Type;

export const FEEDBACK_OFF_MESSAGE =
  "Agent feedback is off. Turn it on in Butlr under Settings > Maintenance, then try again.";

export class FeedbackOffError extends Schema.TaggedError<FeedbackOffError>()(
  "FeedbackOffError",
  {},
) {
  override get message() {
    return FEEDBACK_OFF_MESSAGE;
  }
}

export type FeedbackSource = "mcp" | "cli";

// Requested reports count when their card is shown, unprompted ones when stored.
export const MAX_REPORTS_PER_TURN = 3;
// Reports from no turn, such as `butlr feedback`, have no turn to count in.
export const MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR = 10;

// One machine sends a problem (a subject and the failed call it follows) once in this long, so a
// day's reports of a problem count machines. Repeats are kept here and not sent.
export const REPEAT_REPORT_WINDOW_HOURS = 24;

export class FeedbackLimitError extends Schema.TaggedError<FeedbackLimitError>()(
  "FeedbackLimitError",
  { scope: Schema.Literals(["turn", "hour", "cards"]) },
) {
  override get message() {
    switch (this.scope) {
      case "turn":
        return `This turn already sent ${MAX_REPORTS_PER_TURN} agent feedback reports; nothing was sent.`;
      case "cards":
        return `This turn already showed the user ${MAX_REPORTS_PER_TURN} agent feedback reports to approve; nothing was shown.`;
      case "hour":
        return `This machine already sent ${MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR} agent feedback reports outside a turn in the last hour; nothing was sent.`;
    }
  }
}

export class FeedbackNotRequestedError extends Schema.TaggedError<FeedbackNotRequestedError>()(
  "FeedbackNotRequestedError",
  { source: Schema.Literals(["mcp", "cli"]) },
) {
  override get message() {
    return this.source === "cli"
      ? "Agent feedback is set to When I ask: ask your agent in a thread to send it, so you can approve what is sent."
      : "Agent feedback is set to When I ask: send a report only when the user asks for one.";
  }
}

export class FeedbackStorageError extends Schema.TaggedError<FeedbackStorageError>()(
  "FeedbackStorageError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return "Could not save agent feedback.";
  }
}

/** The MCP client label `butlr feedback` signs in with, so its reports count as `cli`. */
export const FEEDBACK_CLI_CLIENT_LABEL = "butlr feedback cli";

/** Listed `butlr` command paths a report may name. */
const BUTLR_CLI_COMMANDS: ReadonlyArray<string> = [
  "butlr",
  "butlr help",
  "butlr serve",
  "butlr app",
  "butlr pair",
  "butlr auth",
  "butlr auth connect-device",
  "butlr auth connect-device approve",
  "butlr auth connect-device list",
  "butlr auth connect-device revoke",
  "butlr auth pairing",
  "butlr auth pairing create",
  "butlr auth pairing list",
  "butlr auth pairing revoke",
  "butlr auth session",
  "butlr auth session issue",
  "butlr auth session list",
  "butlr auth session revoke",
  "butlr environment",
  "butlr environment name",
  "butlr environment link",
  "butlr environment list",
  "butlr environment unlink",
  "butlr mcp",
  "butlr mcp url",
  "butlr browser",
  "butlr browser open",
  "butlr browser setup",
  "butlr project",
  "butlr project add",
  "butlr project remove",
  "butlr project rename",
  "butlr thread",
  "butlr thread list",
  "butlr thread start",
  "butlr thread send",
  "butlr thread show",
  "butlr thread configure",
  "butlr thread settle",
  "butlr thread unsettle",
  "butlr usage",
  "butlr usage limits",
  "butlr usage tokens",
  "butlr usage cost",
  "butlr feedback",
  "butlr feedback list",
  "butlr workflow",
  "butlr workflow start",
  "butlr workflow list",
  "butlr workflow show",
  "butlr workflow resume",
  "butlr workflow cancel",
  "butlr workflow signal",
  "butlr workflow withdraw",
  "butlr workflow questions",
  "butlr workflow hooks",
  "butlr workflow store",
  "butlr workflow store list",
  "butlr workflow store set",
  "butlr workflow store delete",
  "butlr up",
  "butlr status",
  "butlr service",
  "butlr service install",
  "butlr service restart",
  "butlr service uninstall",
  "butlr service status",
  "butlr service protect",
  "butlr update",
  "butlr install",
  "butlr uninstall",
  "butlr theme",
  "butlr theme set",
  "butlr theme clear",
  "butlr theme show",
  "butlr trace",
  "butlr trace summary",
  "butlr doctor",
  "butlr policy",
  "butlr policy show",
  "butlr policy check",
  "butlr policy templates",
  "butlr policy settings",
  "butlr policy sign",
  "butlr triage",
  "butlr connect",
  "butlr connect link",
  "butlr connect login",
  "butlr connect logout",
  "butlr connect publish",
  "butlr connect request",
  "butlr connect request status",
  "butlr connect request cancel",
  "butlr connect status",
  "butlr connect unlink",
];

export type FeedbackInput = typeof FeedbackInput.Type;
export type FeedbackReport = typeof FeedbackReport.Type;

// The shared resolver knows the presented tools; the prefix covers the rest, such as these.
// Codex also registers `butlr-direct` for Butlr it keeps out of Code Mode.
const BUTLR_PREFIX = /^(?:mcp[-_]{1,2})?butlr(?:[-_]direct)?(?:_{1,2}|[.:/])/iu;

/** The bare name of a registered Butlr tool however a provider prefixed it, else undefined. */
export const resolveT3ToolName = (name: string, toolNames: ReadonlyArray<string>) => {
  const tool = resolveT3McpToolId(name) ?? name.replace(BUTLR_PREFIX, "");
  if (toolNames.includes(tool)) return tool;
  // OpenCode 2 prefixes tools with `butlr-<thread>_`, underscores and all: the longest name wins.
  if (!/^butlr-/iu.test(name)) return undefined;
  return toolNames
    .filter((candidate) => name.endsWith(`_${candidate}`))
    .toSorted((a, b) => b.length - a.length)[0];
};

/**
 * The stored subject: a Butlr tool, a `butlr` command, or `general` for anything else. An agent names
 * what it had trouble with, such as a bundled CLI; refusing that loses the report, and storing it
 * would send its free text.
 */
export const resolveFeedbackSubject = (value: string, toolNames: ReadonlyArray<string>) => {
  const subject = value.trim();
  if (BUTLR_CLI_COMMANDS.includes(subject)) return subject;
  return resolveT3ToolName(subject, toolNames) ?? "general";
};
