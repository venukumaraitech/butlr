import { useAtomValue } from "@effect/atom-react";
import { AuthProvidersManageScope, type EnvironmentId, ProviderInstanceId } from "@butlr/contracts";
import { NVIDIA_INSTANCE_ID } from "@butlr/shared/butlrNvidia";
import { CheckIcon, CpuIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { T, useGT, useMessages, Var } from "gt-react";
import { useState, type ReactNode } from "react";

import { Input } from "~/components/ui/input";
import { useTheme } from "~/hooks/useTheme";
import { cn } from "~/lib/utils";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { useEnvironmentScope } from "~/state/session";
import { useAtomCommand } from "~/state/use-atom-command";
import { useDayPart, useOwnerName } from "./personal";
import { VoiceModeControl } from "./voice/VoiceSettings";
import { greetingName } from "./greetingName";

const OPENCODE_INSTANCE_ID = ProviderInstanceId.make("opencode");
const RUNNING = new Set(["downloading", "extracting", "verifying"]);

/** The Welcome page heading, by name: "Good evening, Venu." */
export function WelcomeHeading({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const gt = useGT();
  const name = useOwnerName(environmentId);
  const dayPart = useDayPart();
  const greeting =
    name === null
      ? gt("Welcome to Butlr")
      : dayPart === "morning"
        ? gt("Good morning, {name}.", { name })
        : dayPart === "afternoon"
          ? gt("Good afternoon, {name}.", { name })
          : gt("Good evening, {name}.", { name });
  return (
    <div>
      <img
        src="/icon-192x192.png"
        alt=""
        width={56}
        height={56}
        className="size-14 drop-shadow-lg"
      />
      <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">{greeting}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        <T>I'm Butlr, your coding butler. Let's make me yours in a minute.</T>
      </p>
    </div>
  );
}

function PersonalCard({
  title,
  description,
  children,
}: {
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

function NameCard({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const gt = useGT();
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const saveSettings = useAtomCommand(serverEnvironment.updateSettings, {
    reportFailure: false,
  });
  const dayPart = useDayPart();
  const saved = config?.settings.ownerName ?? "";
  const suggested = greetingName(config?.accountName) ?? "";
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? (saved || suggested);
  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    if (next !== saved) void saveSettings({ environmentId, input: { patch: { ownerName: next } } });
    setDraft(null);
  };
  return (
    <PersonalCard
      title={<T>What should I call you?</T>}
      description={<T>I'll greet you by this name on every device you connect.</T>}
    >
      <Input
        aria-label={gt("Your name")}
        placeholder={gt("Your name")}
        value={value}
        maxLength={40}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <p className="text-xs text-muted-foreground">
        {!value.trim()
          ? gt("Leave it empty and I'll keep it formal.")
          : dayPart === "morning"
            ? gt("I'll say: “Good morning, {name}.”", { name: value.trim() })
            : dayPart === "afternoon"
              ? gt("I'll say: “Good afternoon, {name}.”", { name: value.trim() })
              : gt("I'll say: “Good evening, {name}.”", { name: value.trim() })}
      </p>
    </PersonalCard>
  );
}

function LookCard() {
  const gt = useGT();
  const { appearanceMode, setAppearanceMode } = useTheme();
  const options = [
    { mode: "light", label: gt("Light"), icon: SunIcon, swatch: "bg-white", ink: "bg-black" },
    { mode: "dark", label: gt("Dark"), icon: MoonIcon, swatch: "bg-black", ink: "bg-white" },
    {
      mode: "system",
      label: gt("Match my computer"),
      icon: MonitorIcon,
      swatch: "bg-[linear-gradient(135deg,#fff_50%,#000_50%)]",
      ink: "bg-neutral-500",
    },
  ] as const;
  return (
    <PersonalCard
      title={<T>Choose your look</T>}
      description={<T>Pure white or deep black. You can change it any time.</T>}
    >
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={gt("Appearance")}>
        {options.map((option) => {
          const selected = appearanceMode === option.mode;
          return (
            <button
              key={option.mode}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setAppearanceMode(option.mode)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl border p-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                selected ? "border-foreground" : "border-border hover:border-foreground/40",
              )}
            >
              <span
                className={cn(
                  "relative h-9 w-full overflow-hidden rounded-md border border-border",
                  option.swatch,
                )}
              >
                <span className={cn("absolute top-2 left-2 h-1.5 w-8 rounded-full", option.ink)} />
                <span
                  className={cn(
                    "absolute top-5 left-2 h-1.5 w-5 rounded-full opacity-60",
                    option.ink,
                  )}
                />
              </span>
              <span className="inline-flex items-center gap-1 text-foreground">
                <option.icon className="size-3" aria-hidden />
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    </PersonalCard>
  );
}

function DownloadRow({
  icon,
  title,
  detail,
  status,
}: {
  readonly icon: ReactNode;
  readonly title: ReactNode;
  readonly detail: ReactNode;
  readonly status: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground text-background">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <div className="shrink-0 text-right text-xs">{status}</div>
    </div>
  );
}

/** What Butlr is fetching for this person in the background, and why. */
function GettingReadyCard({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const gt = useGT();
  const canManage = useEnvironmentScope(environmentId, AuthProvidersManageScope);
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const hasNvidia = config?.settings.providerInstances[NVIDIA_INSTANCE_ID] !== undefined;
  const engine =
    useEnvironmentQuery(
      canManage
        ? serverEnvironment.providerInstallState({
            environmentId,
            input: { instanceId: hasNvidia ? NVIDIA_INSTANCE_ID : OPENCODE_INSTANCE_ID },
          })
        : null,
      useMessages(),
    ).data ?? null;
  const engineStatus =
    engine === null ? (
      <span className="text-muted-foreground">{gt("Checking…")}</span>
    ) : RUNNING.has(engine.phase) ? (
      <span className="text-muted-foreground">
        {engine.totalBytes === null
          ? gt("Downloading…")
          : gt("{percent}%", {
              percent: Math.min(99, Math.round((engine.downloadedBytes / engine.totalBytes) * 100)),
            })}
      </span>
    ) : engine.installedVersion !== null ? (
      <span className="inline-flex items-center gap-1 text-foreground">
        <CheckIcon className="size-3.5" aria-hidden />
        {gt("Ready")}
      </span>
    ) : engine.phase === "failed" ? (
      <span className="text-muted-foreground">{gt("Will retry")}</span>
    ) : (
      <span className="text-muted-foreground">{gt("Waiting")}</span>
    );
  return (
    <PersonalCard
      title={<T>Getting ready for you</T>}
      description={
        <T>I fetch these in the background while you set up, so nothing needs installing later.</T>
      }
    >
      <DownloadRow
        icon={<CpuIcon className="size-4" aria-hidden />}
        title={<T>Free AI engine</T>}
        detail={
          <T>
            Lets NVIDIA's free models work as soon as you paste your key. About{" "}
            <Var>{engine?.totalBytes ? Math.round(engine.totalBytes / 1_000_000) : 130}</Var> MB,
            once.
          </T>
        }
        status={engineStatus}
      />
    </PersonalCard>
  );
}

/** "Make it yours": name, look and background downloads, shown at the top of the Welcome page. */
export function WelcomePersonal({ environmentId }: { readonly environmentId: EnvironmentId }) {
  return (
    <section data-butlr-welcome-personal="" className="mt-8">
      <h2 className="mb-3 text-sm text-muted-foreground">
        <T>Make it yours</T>
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <NameCard environmentId={environmentId} />
        <LookCard />
        <div className="sm:col-span-2">
          <PersonalCard
            title={<T>Want me to speak?</T>}
            description={
              <T>
                A soft voice for the moments that matter: a question for you, an approval, or work
                that's done. Never code or chatter.
              </T>
            }
          >
            <VoiceModeControl />
          </PersonalCard>
        </div>
        <div className="sm:col-span-2">
          <GettingReadyCard environmentId={environmentId} />
        </div>
      </div>
    </section>
  );
}
