import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

const BowTie = lazy(() => import("./BowTie.tsx"));

const REPO = "https://github.com/venukumaraitech/butlr";
const BASE = import.meta.env.BASE_URL;
const img = (name: string) => `${BASE}img/${name}.webp`;
const logo = (name: string) => `${BASE}logos/${name}.svg`;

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

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.12);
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

const LINES = [
  "Hey Venu, the login fix is in and every test passes. Want me to open a pull request?",
  "Quick question: should I use Postgres or SQLite for this project?",
  "I need your OK to run the database migration. It's waiting for you.",
];

function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [text, setText] = useState("");
  const index = useRef(0);
  const speak = () => {
    const line = LINES[index.current % LINES.length]!;
    index.current += 1;
    setText(line);
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(line);
    const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    utterance.voice =
      voices.find((v) => /Ava|Samantha|Aria|Jenny|Google US English/u.test(v.name)) ??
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

/** A phrase set on the lime marker. */
function Mark({ children }: { children: ReactNode }) {
  return <span className="mark">{children}</span>;
}

function SectionHead(props: { index: string; label: string; title: ReactNode; aside?: string }) {
  return (
    <Reveal className="section-head">
      <div>
        <p className="kicker">
          {props.index} · {props.label}
        </p>
        <h2>{props.title}</h2>
      </div>
      {props.aside ? <p className="aside">{props.aside}</p> : null}
    </Reveal>
  );
}

function Hero({ os }: { os: OS | null }) {
  return (
    <header className="hero wrap">
      <a className="new-pill" href="#board">
        <b>NEW</b> Project boards and a voice that tells you what it did
      </a>
      <h1>
        Every coding agent.
        <br />
        One app that <Mark>talks back.</Mark>
      </h1>
      <p className="lede">
        Butlr runs Claude Code, Codex, Cursor and free NVIDIA models side by side. Plan on a board,
        track every token, review and ship, and hear a short spoken summary when work is done.
      </p>
      <div className="actions">
        <a className="btn lime" href="#download">
          {os ? `Download for ${OS_NAMES[os]}` : "Download Butlr"} →
        </a>
        <a className="btn outline" href={REPO}>
          Star on GitHub
        </a>
      </div>
      <Reveal className="hero-window">
        <div className="window-head">
          <span className="live" />
          <strong>Butlr</strong>
          <span className="mono muted">12 AGENTS · FREE AND OPEN SOURCE</span>
        </div>
        <img
          src={img("app-light")}
          srcSet={`${img("app-light-1x")} 1360w, ${img("app-light")} 2720w`}
          sizes="(max-width: 1232px) 100vw, 1200px"
          width={2720}
          height={1640}
          alt="Butlr greeting its owner by name, ready for a new thread"
        />
      </Reveal>
    </header>
  );
}

const AGENTS = [
  {
    logo: "claude",
    name: "Claude Code",
    by: "Anthropic",
    tags: ["Opus", "Sonnet", "Skills"],
    access: "Your Claude plan",
  },
  {
    logo: "codex",
    name: "Codex",
    by: "OpenAI",
    tags: ["GPT Codex", "Images", "Multi-account"],
    access: "Your ChatGPT plan",
  },
  {
    logo: "cursor",
    name: "Cursor",
    by: "Anysphere",
    tags: ["Cursor SDK", "MCP", "Plugins"],
    access: "Your Cursor plan",
  },
  {
    logo: "opencode",
    name: "Free AI with NVIDIA",
    by: "Runs on OpenCode",
    tags: ["Nemotron", "Kimi", "GLM", "Qwen"],
    access: "A free NVIDIA key",
  },
  {
    logo: "grok",
    name: "Grok Build",
    by: "xAI",
    tags: ["Grok CLI", "Permissions"],
    access: "Your xAI key",
  },
  {
    logo: "antigravity",
    name: "Antigravity",
    by: "Google",
    tags: ["Gemini", "Vertex", "Skills"],
    access: "Google sign-in",
  },
  {
    logo: "opencode",
    name: "OpenCode",
    by: "SST",
    tags: ["Any model", "Local servers"],
    access: "Your keys",
  },
  {
    logo: "kiro",
    name: "Kiro",
    by: "AWS",
    tags: ["Custom agents"],
    access: "Your Kiro plan",
  },
  {
    logo: "pi",
    name: "Pi",
    by: "Coding agent",
    tags: ["Extensions", "Speed tiers"],
    access: "Your keys",
  },
  { logo: "muse", name: "Muse Code", by: "Meta", tags: ["Muse CLI"], access: "Your Meta key" },
  { logo: "fx", name: "fx", by: "Coding agent", tags: ["Backends", "Effort"], access: "Your keys" },
  {
    logo: "acp",
    name: "Any ACP agent",
    by: "Agent Client Protocol",
    tags: ["Registry", "Local commands"],
    access: "Bring your own",
  },
] as const;

const STRIP = [
  "claude",
  "codex",
  "cursor",
  "antigravity",
  "grok",
  "kiro",
  "opencode",
  "muse",
  "pi",
  "fx",
  "acp",
];

function Strip() {
  return (
    <section className="strip wrap">
      <p className="mono muted">WORKS WITH THE AGENTS YOU ALREADY PAY FOR</p>
      <div className="strip-logos">
        {STRIP.map((name) => (
          <img key={name} src={logo(name)} alt={name} width={34} height={34} />
        ))}
      </div>
    </section>
  );
}

function Agents() {
  return (
    <section id="agents" className="wrap block">
      <SectionHead
        index="01"
        label="THE AGENTS"
        title={
          <>
            Twelve agents. <Mark>One</Mark> window.
          </>
        }
        aside="Butlr runs each agent's own CLI on your machine, so you keep its full power, your subscription and your settings."
      />
      <div className="agent-grid">
        {AGENTS.map((agent) => (
          <Reveal key={agent.name} className="card agent">
            <div className="agent-top">
              <img src={logo(agent.logo)} alt="" width={44} height={44} />
              <span className="status mono">
                <i />
                READY
              </span>
            </div>
            <h3>{agent.name}</h3>
            <p className="muted">{agent.by}</p>
            <div className="chips">
              {agent.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <p className="foot mono">USES → {agent.access.toUpperCase()}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const STEPS = [
  {
    step: "STEP 1",
    title: "Put it on the board",
    body: "Write the task the way you'd message a teammate, or let an agent add it.",
    image: "step-board",
    alt: "Butlr's project board with cards in Ideas, Doing, Review and Done",
  },
  {
    step: "STEP 2",
    title: "Pick any agent",
    body: "Claude, Codex, Cursor or free NVIDIA models, with the effort you want.",
    image: "feature-picker",
    alt: "Butlr's model picker with Claude models and effort levels",
  },
  {
    step: "STEP 3",
    title: "Review, ship, repeat",
    body: "Butlr tells you when it's done and what it cost. Commit and open a pull request in one click.",
    image: "step-usage",
    alt: "Butlr's usage dashboard with real cost by model",
  },
] as const;

function Steps() {
  return (
    <section id="how" className="wrap block">
      <SectionHead
        index="02"
        label="HOW IT WORKS"
        title={
          <>
            Drop a task. <Mark>Watch</Mark> it ship.
          </>
        }
        aside="No prompt engineering, no new tools to learn. Butlr keeps every agent in one calm place."
      />
      <div className="steps">
        {STEPS.map((item) => (
          <Reveal key={item.step} className="card step">
            <p className="mono muted">{item.step}</p>
            <h3>{item.title}</h3>
            <p className="muted">{item.body}</p>
            <div className="step-shot">
              <img src={img(item.image)} alt={item.alt} loading="lazy" />
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="wrap">
      <Reveal className="stats">
        <div>
          <strong>12</strong>
          <span>agents and protocols in one app</span>
        </div>
        <div>
          <strong>$0</strong>
          <span>for Butlr, forever. MIT licensed</span>
        </div>
        <div>
          <strong>0</strong>
          <span>trackers, accounts or Butlr servers</span>
        </div>
      </Reveal>
    </section>
  );
}

function Feature(props: {
  id: string;
  label: string;
  title: string;
  body: string;
  chips: ReadonlyArray<string>;
  image: string;
  alt: string;
  wide?: boolean;
  children?: ReactNode;
}) {
  return (
    <Reveal className={`card feature ${props.wide ? "wide" : ""}`}>
      <div className="feature-copy" id={props.id}>
        <p className="mono muted">{props.label}</p>
        <h3>{props.title}</h3>
        <p className="muted">{props.body}</p>
        <div className="chips">
          {props.chips.map((chip) => (
            <span key={chip}>{chip}</span>
          ))}
        </div>
        {props.children}
      </div>
      <div className="feature-shot">
        <img src={img(props.image)} alt={props.alt} loading="lazy" />
      </div>
    </Reveal>
  );
}

const ALL = [
  ["Threads", "Pin, snooze, settle, archive and side chats"],
  ["Composer", "Queue or steer, attachments, /goal, stash and rewind"],
  ["Permission modes", "Supervised, auto-accept edits, auto or full access"],
  ["Diffs", "Turn diffs, branch comparisons and inline review comments"],
  ["Pull requests", "Open, review, merge and watch checks without leaving"],
  ["Issues", "GitHub, GitLab, Linear and Jira issues in the thread"],
  ["Worktrees", "Parallel agents never step on each other"],
  ["Multi-repo projects", "Several repositories, one project"],
  ["Subagents", "Delegate work in parallel, across agents"],
  ["Handoffs", "Switch agents mid-thread and keep the context"],
  ["Scheduled tasks", "Agents run on a schedule or a webhook"],
  ["Workflows", "Durable multi-stage TypeScript workflows"],
  ["Terminal", "Built-in terminals with your own shell"],
  ["Built-in browser", "Preview, pick elements and let agents click"],
  ["Devices", "iOS Simulator and Android Emulator previews"],
  ["SnapShots", "Capture any window, with its text, as context"],
  ["Visual replies", "Inline charts, diagrams and MCP apps"],
  ["Dictation", "Speak your prompt, on-device"],
  ["Remote access", "Your network or Tailscale, from any browser"],
  ["Secrets", "1Password references, never pasted in chat"],
  ["MCP tools", "Agents add cards, start threads and link PRs"],
  ["butlr CLI", "Script threads and run Butlr in the background"],
  ["Auto-updates", "Free updates straight from GitHub"],
  ["Managed policy", "Machine-wide settings for teams"],
] as const;

function AllFeatures() {
  return (
    <Reveal className="card all">
      <p className="mono muted">AND EVERYTHING ELSE</p>
      <div className="all-grid">
        {ALL.map(([title, body]) => (
          <div key={title}>
            <strong>{title}</strong>
            <span>{body}</span>
          </div>
        ))}
      </div>
    </Reveal>
  );
}

function Features() {
  const { speak, speaking, text } = useSpeech();
  return (
    <section id="features" className="wrap block">
      <SectionHead
        index="03"
        label="FEATURES"
        title={
          <>
            Everything an AI coding <Mark>studio</Mark> needs.
          </>
        }
        aside="Every screen on this page is the real app, not a mockup."
      />
      <div className="features">
        <Feature
          id="usage"
          label="USAGE"
          title="Know exactly where your tokens go."
          body="Cost, tokens and plan limits for every agent and model, by day and project. Read from your own machine, with your permission."
          chips={["Cost", "Tokens", "Plan limits", "Custom pricing"]}
          image="real-usage-tokens"
          alt="Butlr's usage dashboard: tokens processed, daily chart and breakdown by model"
          wide
        />
        <Feature
          id="board"
          label="PROJECT BOARDS"
          title="A Kanban board for every project."
          body="Drag and drop your to-dos and your agents'. Start a thread from a card, and the card moves on its own as the agent works."
          chips={["Drag and drop", "Agents add cards", "BUTLR.md"]}
          image="real-board"
          alt="Butlr's project board with five columns"
          wide
        />
        <Feature
          id="voice"
          label="VOICE"
          title="Look away. Butlr will tell you."
          body="When work is done or an agent needs you, Butlr says one short, personal line with the next step. Pick any voice your computer has."
          chips={["Spoken summaries", "Any system voice", "Dictation"]}
          image="feature-voice"
          alt="Butlr's voice setting"
        >
          <button type="button" className="btn dark small" onClick={speak}>
            {speaking ? "Butlr is talking…" : "▶ Hear Butlr"}
          </button>
          {text ? <p className="speech">“{text}”</p> : null}
        </Feature>
        <Feature
          id="palette"
          label="KEYBOARD FIRST"
          title="Everything is one keystroke away."
          body="The command palette finds any thread, project or action. Every shortcut is yours to change."
          chips={["Command palette", "Custom keybindings", "Keyboard focus"]}
          image="real-palette"
          alt="Butlr's command palette"
        />
        <Feature
          id="free-ai"
          label="FREE AI"
          title="No subscription? Start free."
          body="Paste your own free NVIDIA key and code with Nemotron, Kimi, GLM and Qwen. Butlr downloads everything it needs in the background."
          chips={["Free key", "Rate limited, not billed", "Switch any time"]}
          image="feature-nvidia"
          alt="The Free AI with NVIDIA card in Butlr"
        />
        <Feature
          id="personal"
          label="PERSONAL"
          title="It knows your name."
          body="Butlr greets you by name, in pure white or deep black, in ten languages, and remembers how you like to work."
          chips={["Your name", "Themes", "10 languages"]}
          image="feature-personal"
          alt="Butlr's personal setup: name, look, voice and downloads"
        />
      </div>
      <AllFeatures />
    </section>
  );
}

const INTEGRATIONS = [
  ["github", "GitHub"],
  ["gitlab", "GitLab"],
  ["bitbucket", "Bitbucket"],
  ["azure-devops", "Azure DevOps"],
  ["forgejo", "Forgejo"],
  ["linear", "Linear"],
  ["jira", "Jira"],
  ["onepassword", "1Password"],
  ["vscode", "VS Code"],
  ["zed", "Zed"],
  ["git", "Git"],
  ["acp", "ACP Registry"],
] as const;

function Integrations() {
  return (
    <section id="integrations" className="wrap block">
      <SectionHead
        index="04"
        label="PLUGS IN"
        title={
          <>
            Works where you <Mark>already</Mark> work.
          </>
        }
        aside="Pull requests, issues, secrets and editors: Butlr reads and writes in the tools you open every morning."
      />
      <Reveal className="integrations">
        {INTEGRATIONS.map(([file, name]) => (
          <div className="card integration" key={name}>
            <img src={logo(file)} alt="" width={36} height={36} />
            <strong>{name}</strong>
          </div>
        ))}
      </Reveal>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="wrap block">
      <SectionHead
        index="05"
        label="PRICING"
        title={
          <>
            Cheaper than <Mark>one</Mark> coffee.
          </>
        }
        aside="Butlr itself is free. You only pay the agents you already use, or nothing at all with NVIDIA."
      />
      <div className="pricing">
        <Reveal className="card price">
          <p className="mono muted">BUTLR</p>
          <strong className="amount">
            $0<span> / forever</span>
          </strong>
          <p className="muted">The whole app, every feature.</p>
          <ul>
            <li>Every agent and integration</li>
            <li>Boards, usage, voice and diffs</li>
            <li>Open source, MIT licensed</li>
          </ul>
          <a className="btn outline full" href="#download">
            Download
          </a>
        </Reveal>
        <Reveal className="card price dark">
          <p className="mono">FREE AI</p>
          <strong className="amount">
            $0<span> / month</span>
          </strong>
          <p>No subscription at all.</p>
          <ul>
            <li>Your own free NVIDIA key</li>
            <li>Nemotron, Kimi, GLM, Qwen and more</li>
            <li>Rate limited by NVIDIA, never billed</li>
          </ul>
          <a className="btn lime full" href="#download">
            Start free →
          </a>
        </Reveal>
        <Reveal className="card price">
          <p className="mono muted">YOUR AGENTS</p>
          <strong className="amount">Yours</strong>
          <p className="muted">Bring the plans you already have.</p>
          <ul>
            <li>Claude, ChatGPT, Cursor and more</li>
            <li>Several accounts per agent</li>
            <li>Usage and limits tracked for you</li>
          </ul>
          <a className="btn outline full" href="#agents">
            See the agents
          </a>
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
    "Which agents does it support?",
    "Claude Code, Codex, Cursor, Grok Build, Antigravity, OpenCode, Kiro, Pi, Muse Code, fx, any Agent Client Protocol agent, and free NVIDIA models.",
  ],
  [
    "Does Butlr see my code or prompts?",
    "No. There are no Butlr servers. Butlr runs on your computer and talks to your agents directly, and it collects no analytics.",
  ],
  [
    "How does the usage dashboard know my tokens?",
    "With your permission, Butlr reads each agent's own session history on your computer and adds up cost, tokens and limits. Nothing leaves your machine.",
  ],
  [
    "Can I use it from another computer?",
    "Yes. Open Butlr in a browser over your local network or Tailscale.",
  ],
  [
    "Why does Windows or macOS warn me when I open it?",
    "Builds are not code-signed yet. On Windows choose More info, then Run anyway. On macOS, right-click the app and choose Open.",
  ],
] as const;

function Faq() {
  return (
    <section id="faq" className="wrap block">
      <SectionHead
        index="06"
        label="QUESTIONS"
        title={
          <>
            Good to <Mark>know.</Mark>
          </>
        }
      />
      <div className="faq">
        {FAQ.map(([question, answer], index) => (
          <details key={question} open={index === 0}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

const DOWNLOADS = [
  { os: "windows", name: "Windows", detail: "10 and 11, 64-bit", suffix: "-x64.exe" },
  { os: "mac", name: "macOS", detail: "Apple Silicon", suffix: "-arm64.dmg" },
  { os: "linux", name: "Linux", detail: "AppImage", suffix: ".AppImage" },
  { os: null, name: "Debian / Ubuntu", detail: ".deb package", suffix: "-amd64.deb" },
] as const;

function useReleaseLinks() {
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
  return { links, version };
}

function Cta({ os }: { os: OS | null }) {
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>(0.05);
  const { links, version } = useReleaseLinks();
  return (
    <section id="download" className="wrap">
      <div className="cta" ref={ref}>
        <div className="cta-tie">
          <span className="bubble">At your service.</span>
          <Suspense fallback={<img src={`${BASE}logo.svg`} alt="" width={120} height={120} />}>
            <BowTie speaking={false} active={inView && !reduced} />
          </Suspense>
        </div>
        <h2>Put your agents to work.</h2>
        <p>
          Free for Windows, macOS and Linux{version ? `. Latest ${version}` : ""}. Butlr keeps
          itself up to date.
        </p>
        <div className="downloads">
          {DOWNLOADS.map((item) => (
            <a
              key={item.suffix}
              className={item.os === os ? "detected" : ""}
              href={links[item.suffix] ?? `${REPO}/releases/latest`}
            >
              <strong>{item.name}</strong>
              <span>{item.detail}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [os] = useState(detectOs);
  return (
    <>
      <nav className="top">
        <div className="wrap nav-row">
          <a className="brand" href={BASE}>
            <img src={`${BASE}logo.svg`} alt="" width={28} height={28} />
            Butlr
          </a>
          <div className="nav-links">
            <a href="#agents">Agents</a>
            <a href="#features">Features</a>
            <a href="#integrations">Integrations</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="nav-actions">
            <a className="btn outline small" href={REPO}>
              GitHub
            </a>
            <a className="btn dark small" href="#download">
              Download
            </a>
          </div>
        </div>
      </nav>
      <main>
        <Hero os={os} />
        <Strip />
        <Agents />
        <Steps />
        <Stats />
        <Features />
        <Integrations />
        <Pricing />
        <Faq />
        <Cta os={os} />
      </main>
      <footer className="wrap footer">
        <span>© 2026 Venukumar Mutyala</span>
        <span>
          <a href={`${BASE}privacy/`}>Privacy</a> · <a href={`${BASE}terms/`}>Terms</a> ·{" "}
          <a href={`${BASE}security/`}>Security</a> · <a href={`${REPO}/releases`}>Releases</a>
        </span>
        <span>
          <a href="https://www.linkedin.com/in/venukumarmd" target="_blank" rel="noreferrer">
            LinkedIn
          </a>{" "}
          ·{" "}
          <a href="https://www.instagram.com/itsvenukumar" target="_blank" rel="noreferrer">
            Instagram
          </a>{" "}
          · <a href={REPO}>GitHub</a>
        </span>
        <span>An unofficial fork of T3 Code (MIT)</span>
      </footer>
    </>
  );
}
