import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import { BoardMock, PullRequestMock, UsageMock } from "./Mocks.tsx";

const BowTie = lazy(() => import("./BowTie.tsx"));

const REPO = "https://github.com/venukumaraitech/butlr";
const BASE = import.meta.env.BASE_URL;
const LINES = [
  "Hey Venu, the login fix is in and every test passes. Want me to open a pull request?",
  "Quick question: should I use Postgres or SQLite for this project?",
  "I need your OK to run the database migration. It's waiting for you.",
];

type OS = "windows" | "mac" | "linux";
const OS_NAMES: Record<OS, string> = { windows: "Windows", mac: "macOS", linux: "Linux" };

function detectOs(): OS | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = (nav.userAgentData?.platform || navigator.platform || "").toLowerCase();
  if (platform.includes("win")) return "windows";
  if (platform.includes("mac")) return "mac";
  if (platform.includes("linux")) return "linux";
  return null;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function useInView<T extends Element>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry!.isIntersecting), {
      threshold,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

/** Reveals children with a soft rise the first time they scroll into view. */
function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (inView) setShown(true);
  }, [inView]);
  return (
    <div ref={ref} className={`reveal ${shown ? "shown" : ""} ${className}`}>
      {children}
    </div>
  );
}

function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [text, setText] = useState("");
  const index = useRef(0);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const speak = () => {
    const line = LINES[index.current % LINES.length]!;
    index.current += 1;
    setText(line);
    if (!supported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(line);
    const voices = window.speechSynthesis
      .getVoices()
      .filter((voice) => voice.lang.startsWith("en"));
    utterance.voice =
      voices.find((voice) => /Ava|Samantha|Aria|Jenny|Google US English/u.test(voice.name)) ??
      voices[0] ??
      null;
    utterance.pitch = 1.1;
    utterance.rate = 0.98;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };
  return { speak, speaking, text };
}

const ICONS = {
  speaker: "M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  download: "M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  github:
    "M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21",
  threads: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  chart: "M3 3v18h18M7 15l4-4 3 3 6-6",
  board: "M4 3h4v14H4zM10 3h4v9h-4zM16 3h4v18h-4z",
  voice: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3",
  git: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  globe:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
  spark: "M13 2 3 14h9l-1 8 10-12h-9z",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5",
  plug: "M12 22v-5M9 8V2M15 8V2M18 8v5a6 6 0 0 1-12 0V8z",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  check: "M20 6 9 17l-5-5",
} as const;

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

function Hero({ os }: { os: OS | null }) {
  return (
    <header className="hero">
      <div className="aurora" aria-hidden="true" />
      <div className="wrap hero-inner">
        <a className="pill" href="#board">
          <b>New in 0.7</b> Project boards, BUTLR.md and a voice that tells you what it did →
        </a>
        <p className="kicker">What if your IDE could talk?</p>
        <h1>
          Every AI coding agent.
          <br />
          <span className="gradient">One app that talks back.</span>
        </h1>
        <p className="lede">
          Run Claude Code, Codex, Cursor and free NVIDIA models side by side. Plan on a board, track
          every token, review and ship, and hear a short spoken summary the moment work is done.
          Free and open source.
        </p>
        <div className="actions">
          <a className="button primary" href="#download">
            <Icon name="download" />
            {os ? `Download for ${OS_NAMES[os]}` : "Download Butlr"}
          </a>
          <a className="button ghost" href={REPO}>
            <Icon name="github" />
            Star on GitHub
          </a>
        </div>
        <p className="fine">Free forever · MIT licensed · Windows, macOS and Linux · No account</p>
        <div className="hero-shot">
          <div className="window dark">
            <div className="window-bar">
              <i />
              <i />
              <i />
              <span>Butlr</span>
            </div>
            <img
              src={`${BASE}img/app-dark.webp`}
              srcSet={`${BASE}img/app-dark-1x.webp 1360w, ${BASE}img/app-dark.webp 2720w`}
              sizes="(max-width: 1152px) 100vw, 1120px"
              width={2720}
              height={1640}
              alt="Butlr greeting its owner by name above a new thread"
            />
          </div>
          <div className="float float-voice">
            <span className="dot violet" />
            <div>
              <strong>Butlr</strong>
              <p>Hey Venu, the login fix is in. Want me to open a pull request?</p>
            </div>
          </div>
          <div className="float float-usage">
            <span className="float-label">Tokens this week</span>
            <strong>12.4M</strong>
            <span className="float-meter">
              <i style={{ width: "46%", background: "var(--s1)" }} />
              <i style={{ width: "28%", background: "var(--s2)" }} />
              <i style={{ width: "16%", background: "var(--s3)" }} />
              <i style={{ width: "10%", background: "var(--s4)" }} />
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

const AGENTS = [
  { name: "Claude Code", by: "Anthropic", color: "#d97757" },
  { name: "Codex", by: "OpenAI", color: "#10a37f" },
  { name: "Cursor", by: "Anysphere", color: "#5b6cff" },
  { name: "NVIDIA NIM", by: "Free models", color: "#76b900" },
  { name: "OpenCode", by: "SST", color: "#f59e0b" },
  { name: "Grok", by: "xAI", color: "#6b7280" },
  { name: "Antigravity", by: "Google", color: "#4285f4" },
  { name: "Kiro", by: "AWS", color: "#8b5cf6" },
  { name: "Pi", by: "Coding agent", color: "#ec4899" },
  { name: "Muse Code", by: "Coding agent", color: "#14b8a6" },
  { name: "fx", by: "Coding agent", color: "#ef4444" },
  { name: "Any ACP agent", by: "Agent Client Protocol", color: "#0ea5e9" },
] as const;

const MODELS = [
  "Claude Opus",
  "Claude Sonnet",
  "GPT Codex",
  "Gemini",
  "Grok",
  "Kimi K2",
  "GLM",
  "Nemotron",
  "Qwen Coder",
  "DeepSeek",
  "Llama",
  "Mistral",
];

function Agents() {
  return (
    <section className="agents" id="agents">
      <div className="wrap">
        <Reveal className="center">
          <p className="eyebrow">The whole ecosystem</p>
          <h2>Every agent you already use. One app.</h2>
          <p className="section-lede">
            Bring the subscriptions you have, or start free with NVIDIA. Butlr runs each agent's own
            CLI on your machine, so you keep their full power.
          </p>
        </Reveal>
        <Reveal className="agent-grid">
          {AGENTS.map((agent) => (
            <div className="agent" key={agent.name}>
              <span className="agent-mark" style={{ background: agent.color }}>
                {agent.name.replace(/^Any /u, "").slice(0, 1)}
              </span>
              <div>
                <strong>{agent.name}</strong>
                <span>{agent.by}</span>
              </div>
            </div>
          ))}
        </Reveal>
        <Reveal className="models">
          <span>Models you can pick</span>
          {MODELS.map((model) => (
            <em key={model}>{model}</em>
          ))}
          <span className="models-more">and whatever each agent supports next</span>
        </Reveal>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    icon: "threads",
    color: "violet",
    title: "Threads for every agent",
    body: "Run several agents at once, switch models mid-thread, fork, and hand work from one agent to another.",
    wide: true,
  },
  {
    icon: "chart",
    color: "blue",
    title: "Usage and tokens",
    body: "Cost, tokens and plan limits for every agent and model, by day.",
  },
  {
    icon: "board",
    color: "orange",
    title: "Project boards",
    body: "A Kanban board per project. Cards move with their threads.",
  },
  {
    icon: "voice",
    color: "pink",
    title: "A voice, briefly",
    body: "One short spoken line when work is done or you are needed.",
  },
  {
    icon: "git",
    color: "green",
    title: "Diffs, Git and pull requests",
    body: "Review every change, commit, open and merge pull requests, and read CI without leaving the thread.",
    wide: true,
  },
  {
    icon: "clock",
    color: "amber",
    title: "Scheduled tasks",
    body: "Nightly triage, weekly reports: agents run on a schedule.",
  },
  {
    icon: "globe",
    color: "teal",
    title: "Built-in browser",
    body: "Preview your app and let agents click through it.",
  },
  {
    icon: "file",
    color: "violet",
    title: "BUTLR.md",
    body: "House rules every agent reads first, whatever the provider.",
  },
  {
    icon: "plug",
    color: "blue",
    title: "Agents can use Butlr",
    body: "MCP tools let agents add cards to your board, start threads, schedule tasks and link pull requests.",
    wide: true,
  },
] as const;

function Features() {
  return (
    <section id="features" className="features">
      <div className="wrap">
        <Reveal className="center">
          <p className="eyebrow">Everything included</p>
          <h2>A complete studio for AI coding.</h2>
          <p className="section-lede">
            Not another chat window. Butlr is where you plan the work, run the agents, review the
            result and ship it.
          </p>
        </Reveal>
        <div className="bento">
          {FEATURES.map((feature) => (
            <Reveal
              key={feature.title}
              className={`tile ${"wide" in feature && feature.wide ? "wide" : ""}`}
            >
              <span className={`tile-icon ${feature.color}`}>
                <Icon name={feature.icon} />
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Deep(props: {
  id: string;
  eyebrow: string;
  color: string;
  title: string;
  body: string;
  points: ReadonlyArray<string>;
  flip?: boolean;
  tint?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={props.id} className={`deep ${props.tint ? "tint" : ""}`}>
      <div className={`wrap deep-row ${props.flip ? "flip" : ""}`}>
        <Reveal className="deep-copy">
          <p className={`eyebrow ${props.color}`}>{props.eyebrow}</p>
          <h2>{props.title}</h2>
          <p className="section-lede">{props.body}</p>
          <ul className="points">
            {props.points.map((point) => (
              <li key={point}>
                <Icon name="check" />
                {point}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal className="deep-visual">{props.children}</Reveal>
      </div>
    </section>
  );
}

function Voice() {
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>(0.05);
  const { speak, speaking, text } = useSpeech();
  return (
    <section className="voice" id="voice">
      <div className="aurora soft" aria-hidden="true" />
      <div className="wrap voice-row" ref={ref}>
        <div className="voice-copy">
          <p className="eyebrow pink">It talks, briefly</p>
          <h2>Look away. Butlr will tell you.</h2>
          <p className="section-lede">
            When an agent finishes or needs you, Butlr says one short, personal line: what was done,
            and the natural next step. Never code, never chatter. Pick any voice your computer has.
          </p>
          <button type="button" className="button primary" onClick={speak}>
            <Icon name="speaker" />
            {speaking ? "Butlr is talking…" : "Hear Butlr"}
          </button>
          <div className={`speech ${text ? "visible" : ""}`} aria-live="polite">
            {text || "Press Hear Butlr to hear a sample."}
          </div>
        </div>
        <div className="voice-stage">
          <Suspense fallback={<img className="stage-fallback" src={`${BASE}logo.svg`} alt="" />}>
            <BowTie speaking={speaking} active={inView && !reduced} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

function FreeAi() {
  return (
    <section id="free-ai" className="deep">
      <div className="wrap deep-row">
        <Reveal className="deep-copy">
          <p className="eyebrow green">Free to start</p>
          <h2>No subscription? Code free with NVIDIA.</h2>
          <p className="section-lede">
            Paste your own free NVIDIA key and start with Nemotron, Kimi, GLM, Qwen and more. Butlr
            downloads the engine in the background; there is nothing else to install.
          </p>
          <ul className="points">
            <li>
              <Icon name="check" />
              Your key stays on your computer
            </li>
            <li>
              <Icon name="check" />
              Rate limited by NVIDIA per account, not billed
            </li>
            <li>
              <Icon name="check" />
              Switch to Claude or Codex any time, in the same thread
            </li>
          </ul>
        </Reveal>
        <Reveal className="deep-visual stack">
          <img
            className="shot"
            src={`${BASE}img/feature-nvidia.webp`}
            alt="The Free AI with NVIDIA card in Butlr"
            loading="lazy"
          />
          <img
            className="shot offset"
            src={`${BASE}img/feature-picker.webp`}
            alt="Butlr's model picker with models and effort levels"
            loading="lazy"
          />
        </Reveal>
      </div>
    </section>
  );
}

const STEPS = [
  ["Install", "Download Butlr for Windows, macOS or Linux. Updates arrive on their own."],
  [
    "Connect your agents",
    "Sign in to the agents you already use, or paste a free NVIDIA key. Butlr finds them.",
  ],
  [
    "Plan, run, ship",
    "Put work on the board, start threads, review diffs and merge. Butlr tells you when it's done.",
  ],
] as const;

function Steps() {
  return (
    <section className="steps-section">
      <div className="wrap">
        <Reveal className="center">
          <p className="eyebrow">How it works</p>
          <h2>Up and running in three minutes.</h2>
        </Reveal>
        <Reveal className="steps">
          {STEPS.map(([title, body], index) => (
            <div className="step" key={title}>
              <span className="step-number">{index + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Open() {
  return (
    <section className="open">
      <div className="aurora soft" aria-hidden="true" />
      <Reveal className="wrap center">
        <p className="eyebrow light">Open and private</p>
        <h2>Your code never touches our servers.</h2>
        <p className="section-lede">
          There are no Butlr servers. No analytics, no account, no middleman: Butlr talks to the
          agents on your machine, and they talk to the provider you chose.
        </p>
        <div className="stats">
          <div>
            <strong>12+</strong>
            <span>agents and protocols</span>
          </div>
          <div>
            <strong>0</strong>
            <span>trackers or analytics</span>
          </div>
          <div>
            <strong>MIT</strong>
            <span>open source, free forever</span>
          </div>
          <div>
            <strong>10</strong>
            <span>languages</span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

const DOWNLOADS = [
  {
    os: "windows",
    name: "Windows",
    detail: "Windows 10 and 11, 64-bit",
    suffix: "-x64.exe",
    cta: "Download .exe",
  },
  { os: "mac", name: "macOS", detail: "Apple Silicon", suffix: "-arm64.dmg", cta: "Download .dmg" },
  {
    os: "linux",
    name: "Linux",
    detail: "AppImage, any distribution",
    suffix: ".AppImage",
    cta: "Download",
  },
  {
    os: null,
    name: "Debian and Ubuntu",
    detail: ".deb package",
    suffix: "-amd64.deb",
    cta: "Download .deb",
  },
] as const;

function Downloads({ os }: { os: OS | null }) {
  const [links, setLinks] = useState<Record<string, string>>({});
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    fetch("https://api.github.com/repos/venukumaraitech/butlr/releases/latest")
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          release: {
            tag_name: string;
            assets: Array<{ name: string; browser_download_url: string }>;
          } | null,
        ) => {
          if (!release) return;
          setVersion(release.tag_name);
          setLinks(
            Object.fromEntries(
              DOWNLOADS.flatMap(({ suffix }) => {
                const asset = release.assets.find((item) => item.name.endsWith(suffix));
                return asset ? [[suffix, asset.browser_download_url]] : [];
              }),
            ),
          );
        },
      )
      .catch(() => {});
  }, []);
  return (
    <section id="download" className="download-section">
      <div className="wrap">
        <Reveal className="center">
          <p className="eyebrow">Download</p>
          <h2>Free for every desktop.</h2>
          <p className="section-lede">
            {version ? `Latest version ${version}. ` : ""}Releases come straight from GitHub, and
            Butlr keeps itself up to date.
          </p>
        </Reveal>
        <Reveal className="downloads">
          {DOWNLOADS.map((item) => (
            <a
              key={item.suffix}
              href={links[item.suffix] ?? `${REPO}/releases/latest`}
              className={item.os && item.os === os ? "detected" : ""}
            >
              {item.os && item.os === os ? <span className="badge">Your system</span> : null}
              <strong>{item.name}</strong>
              <span>{item.detail}</span>
              <em>{item.cta} →</em>
            </a>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

const FAQ = [
  [
    "Is Butlr really free?",
    "Yes. Butlr is free and MIT licensed. Paid agents such as Claude Code use your own subscription; Free AI with NVIDIA uses your own free NVIDIA key, which NVIDIA rate limits per account.",
  ],
  [
    "Which agents and models does it support?",
    "Claude Code, Codex, Cursor, OpenCode, Grok, Antigravity, Kiro, Pi, Muse Code, fx, any Agent Client Protocol agent, and free NVIDIA models such as Nemotron, Kimi and GLM. You pick the model and effort per thread.",
  ],
  [
    "How does the usage dashboard know my tokens?",
    "With your permission, Butlr reads each agent's own session history on your computer and adds up cost, tokens and plan limits by day, model and project. Nothing leaves your machine.",
  ],
  [
    "Does Butlr see my code or prompts?",
    "No. Butlr runs on your computer and talks to your agent directly. It collects no analytics.",
  ],
  [
    "Is it an alternative to Claude Desktop, the Codex app or Cursor?",
    "Butlr is one app where you run all of those agents side by side, with the same threads, boards, diffs and Git tools.",
  ],
  [
    "Why does Windows or macOS warn me when I open it?",
    "Builds are not code-signed yet. On Windows choose More info, then Run anyway. On macOS, right-click the app and choose Open.",
  ],
] as const;

function Faq() {
  return (
    <section id="faq" className="faq-section">
      <div className="wrap faq-row">
        <Reveal>
          <p className="eyebrow">Questions</p>
          <h2>Good to know.</h2>
          <p className="section-lede">
            Something else? Ask on{" "}
            <a href={`${REPO}/discussions`} className="text-link">
              GitHub Discussions
            </a>
            .
          </p>
        </Reveal>
        <div className="faq">
          {FAQ.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Maker() {
  return (
    <section className="maker">
      <Reveal className="wrap">
        <div className="maker-card">
          <div className="maker-copy">
            <p className="eyebrow">Made by</p>
            <h2>Venukumar Mutyala</h2>
            <p>
              Butlr is designed and built by Venukumar Mutyala, on the open-source T3 Code
              foundation. Follow along for what's next.
            </p>
          </div>
          <div className="maker-links">
            <a href="https://www.linkedin.com/in/venukumarmd" target="_blank" rel="noreferrer">
              <strong>LinkedIn</strong>
              <span>venukumarmd</span>
            </a>
            <a href="https://www.instagram.com/itsvenukumar" target="_blank" rel="noreferrer">
              <strong>Instagram</strong>
              <span>@itsvenukumar</span>
            </a>
            <a href={REPO} target="_blank" rel="noreferrer">
              <strong>GitHub</strong>
              <span>venukumaraitech/butlr</span>
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default function App() {
  const [os] = useState(detectOs);
  return (
    <>
      <nav className="top">
        <div className="wrap">
          <a className="brand" href={BASE}>
            <img src={`${BASE}logo.svg`} alt="" />
            Butlr
          </a>
          <div className="links">
            <a href="#agents">Agents</a>
            <a href="#features">Features</a>
            <a href="#usage">Usage</a>
            <a href="#board">Board</a>
            <a href="#faq">FAQ</a>
            <a href={REPO}>GitHub</a>
            <a className="nav-cta" href="#download">
              Download
            </a>
          </div>
        </div>
      </nav>
      <main>
        <Hero os={os} />
        <Agents />
        <Features />
        <Deep
          id="usage"
          eyebrow="Usage dashboard"
          color="blue"
          title="Know exactly where your tokens go."
          body="Cost, tokens and plan limits across every agent, model and project, by day. Spot the expensive thread before the bill does."
          points={[
            "Cost, tokens and limits in one place",
            "Break down by agent, model and project",
            "Read from your own machine, with your permission",
          ]}
          tint
        >
          <UsageMock />
        </Deep>
        <section id="board" className="board-section">
          <div className="wrap">
            <Reveal className="center">
              <p className="eyebrow orange">Project boards</p>
              <h2>Plan the work. Watch it move.</h2>
              <p className="section-lede">
                Every project gets its own Kanban board for your to-dos and your agents'. Start a
                thread from a card, and the card moves on its own as the agent works.
              </p>
            </Reveal>
            <Reveal className="board-stage">
              <BoardMock />
            </Reveal>
            <Reveal className="board-points">
              <div>
                <strong>Drag and drop</strong>
                <span>Ideas, To do, Doing, Review and Done, per project.</span>
              </div>
              <div>
                <strong>Cards follow threads</strong>
                <span>Working, needs you, settled: the board updates itself.</span>
              </div>
              <div>
                <strong>Agents pitch in</strong>
                <span>They add follow-up cards as they find them.</span>
              </div>
              <div>
                <strong>BUTLR.md</strong>
                <span>House rules every agent reads before it starts.</span>
              </div>
            </Reveal>
          </div>
        </section>
        <Deep
          id="git"
          eyebrow="Review and ship"
          color="green"
          title="From diff to merged, in one window."
          body="Read every change an agent made, comment, commit and open a pull request. Butlr links pull requests to their threads and shows checks as they run."
          points={[
            "Side-by-side diffs with per-file review",
            "Pull requests, checks and reviews at a glance",
            "Worktrees keep parallel agents out of each other's way",
          ]}
          tint
        >
          <PullRequestMock />
        </Deep>
        <Voice />
        <FreeAi />
        <Steps />
        <Open />
        <Downloads os={os} />
        <Faq />
        <Maker />
      </main>
      <footer>
        <div className="wrap footer-row">
          <a className="brand" href={BASE}>
            <img src={`${BASE}logo.svg`} alt="" />
            Butlr
          </a>
          <div className="footer-links">
            <a href={`${BASE}privacy/`}>Privacy</a>
            <a href={`${BASE}terms/`}>Terms</a>
            <a href={`${BASE}security/`}>Security</a>
            <a href={`${REPO}/releases`}>Releases</a>
            <a href={REPO}>GitHub</a>
          </div>
          <p>© 2026 Venukumar Mutyala · An unofficial fork of T3 Code (MIT)</p>
        </div>
      </footer>
    </>
  );
}
