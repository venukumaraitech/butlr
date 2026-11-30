import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

const BowTie = lazy(() => import("./BowTie.tsx"));

const REPO = "https://github.com/venukumaraitech/butlr";
const BASE = import.meta.env.BASE_URL;
const LINES = [
  "Good evening. Your login fix is done, and every test passes. Want me to open a pull request?",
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
  const [ref, inView] = useInView<HTMLDivElement>(0.2);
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

function Hero({ os }: { os: OS | null }) {
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>(0.05);
  const { speak, speaking, text } = useSpeech();
  return (
    <header className="hero" ref={ref}>
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-copy">
        <a className="pill" href="#free-ai">
          Free AI with NVIDIA, no subscription <b>New</b>
        </a>
        <h1>
          What if your IDE
          <span className="soft">could talk?</span>
        </h1>
        <p className="lede">
          Meet Butlr: a free, open-source home for Claude Code, Codex, Cursor and free NVIDIA
          models. It knows your name, keeps every agent in one calm place, and speaks up only when
          you are needed.
        </p>
        <div className="actions">
          <button type="button" className="button" onClick={speak}>
            <SpeakerIcon />
            {speaking ? "Butlr is talking…" : "Hear Butlr"}
          </button>
          <a className="button secondary" href="#download">
            {os ? `Download for ${OS_NAMES[os]}` : "Download Butlr"}
          </a>
        </div>
      </div>
      <div className="stage">
        <Suspense fallback={<img className="stage-fallback" src={`${BASE}logo.svg`} alt="" />}>
          <BowTie speaking={speaking} active={inView && !reduced} />
        </Suspense>
        <div className={`speech ${text ? "visible" : ""}`} aria-live="polite">
          {text || "Press Hear Butlr."}
        </div>
      </div>
    </header>
  );
}

function SpeakerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function Showcase() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  return (
    <section className="showcase-section">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">Meet Butlr</p>
          <h2>Every agent. One calm desk.</h2>
        </Reveal>
        <Reveal className="showcase">
          <div className="theme-switch" role="group" aria-label="Preview theme">
            {(["light", "dark"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
              >
                {value === "light" ? "Pure white" : "Deep black"}
              </button>
            ))}
          </div>
          <div className={`window ${theme}`}>
            <div className="window-bar">
              <i />
              <i />
              <i />
              <span>Butlr</span>
            </div>
            <img
              src={`${BASE}img/app-${theme}.webp`}
              srcSet={`${BASE}img/app-${theme}-1x.webp 1360w, ${BASE}img/app-${theme}.webp 2720w`}
              sizes="(max-width: 1152px) 100vw, 1120px"
              width={2720}
              height={1640}
              alt="Butlr greeting its owner by name above a new thread"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const STORY = [
  {
    id: "personal",
    eyebrow: "It knows you",
    title: "Good evening, Venu.",
    body: "Butlr asks what to call you, then greets you by name on every device. Pick pure white or deep black, and choose whether it should speak.",
    image: "feature-personal",
    alt: "Butlr's Make it yours setup: name, look, voice and background downloads",
  },
  {
    id: "voice",
    eyebrow: "It talks, briefly",
    title: "It speaks when it matters.",
    body: "A question for you, an approval, or work that is done: Butlr says one short line, in a soft voice. Never code, never chatter.",
    image: "feature-voice",
    alt: "Butlr's voice setting next to notifications",
  },
  {
    id: "free-ai",
    eyebrow: "Free to start",
    title: "Free AI, no subscription.",
    body: "Paste your own free NVIDIA key and start coding with Nemotron, Kimi, GLM and more. Butlr fetches everything it needs in the background.",
    image: "feature-nvidia",
    alt: "The Free AI with NVIDIA card in Butlr",
  },
  {
    id: "agents",
    eyebrow: "Every agent",
    title: "Claude, Codex, Cursor and more.",
    body: "Use the subscriptions you already have. Switch models mid-thread, set the effort, or hand a task to another agent.",
    image: "feature-picker",
    alt: "Butlr's model picker with Claude models and effort levels",
  },
];

function Story() {
  return (
    <section id="features">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">Made for you</p>
          <h2>A butler for your code, not another dashboard.</h2>
        </Reveal>
        <div className="story">
          {STORY.map((item, index) => (
            <Reveal key={item.id} className={`story-row ${index % 2 ? "flip" : ""}`}>
              <div className="story-copy" id={item.id}>
                <p className="eyebrow">{item.eyebrow}</p>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
              <div className="story-shot">
                <img src={`${BASE}img/${item.image}.webp`} alt={item.alt} loading="lazy" />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Privacy() {
  return (
    <section className="band">
      <Reveal className="wrap">
        <p className="eyebrow">Private by design</p>
        <h2>Your code stays yours.</h2>
        <p className="section-lede">
          No analytics, no account, no middleman. Butlr talks to the agents on your machine, and
          they talk to the AI provider you chose.
        </p>
        <div className="stats">
          <div>
            <strong>0</strong>
            <span>trackers or analytics</span>
          </div>
          <div>
            <strong>MIT</strong>
            <span>open source, free forever</span>
          </div>
          <div>
            <strong>Auto</strong>
            <span>free updates from GitHub</span>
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
    <section id="download">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">Download</p>
          <h2>Free for every desktop.</h2>
        </Reveal>
        <Reveal className="downloads">
          {DOWNLOADS.map((item) => (
            <a
              key={item.suffix}
              href={links[item.suffix] ?? `${REPO}/releases/latest`}
              className={item.os && item.os === os ? "detected" : ""}
            >
              <strong>{item.name}</strong>
              <span>{item.detail}</span>
              <em>{item.cta} →</em>
            </a>
          ))}
        </Reveal>
        <p className="note">
          {version ? `Latest version ${version}. ` : ""}Downloads come from the project's GitHub
          releases.
        </p>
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
    "Does Butlr see my code or prompts?",
    "No. Butlr runs on your computer and talks to your agent directly. It collects no analytics.",
  ],
  [
    "Is it an alternative to Claude Desktop, the Codex app or Cursor?",
    "Butlr is one app where you run all of those agents side by side, with the same threads, diffs and Git tools.",
  ],
  [
    "Is there a phone app?",
    "Not yet. Butlr is a desktop app, and you can open it in a browser on another computer over your network or Tailscale.",
  ],
  [
    "Why does Windows or macOS warn me when I open it?",
    "Builds are not code-signed yet. On Windows choose More info, then Run anyway. On macOS, right-click the app and choose Open.",
  ],
] as const;

function Faq() {
  return (
    <section id="faq">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">Questions</p>
          <h2>Good to know.</h2>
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

const CREDITS = [
  ["Created, designed and built by", "Venukumar Mutyala"],
  ["Starring", "Your coding agents"],
  ["Voice", "Your computer, briefly"],
  ["Built on", "T3 Code (MIT)"],
  ["Typeface", "Geist"],
  ["3D", "three.js and React Three Fiber"],
  ["Free AI by", "NVIDIA"],
] as const;

function Credits() {
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView<HTMLElement>(0.35);
  const [rolling, setRolling] = useState(false);
  useEffect(() => {
    if (inView) setRolling(true);
  }, [inView]);
  return (
    <section className="credits" ref={ref} aria-labelledby="credits-title">
      <div className={`credits-roll ${rolling && !reduced ? "rolling" : ""}`}>
        <img src={`${BASE}logo.svg`} alt="" width={84} height={84} />
        <h2 id="credits-title">Butlr</h2>
        <p className="credits-tag">A Venukumar Mutyala production</p>
        <dl>
          {CREDITS.map(([role, name]) => (
            <div key={role}>
              <dt>{role}</dt>
              <dd>{name}</dd>
            </div>
          ))}
        </dl>
        <p className="credits-follow">Follow the maker</p>
        <div className="socials">
          <a href="https://www.linkedin.com/in/venukumarmd" target="_blank" rel="noreferrer">
            LinkedIn <span>venukumarmd</span>
          </a>
          <a href="https://www.instagram.com/itsvenukumar" target="_blank" rel="noreferrer">
            Instagram <span>@itsvenukumar</span>
          </a>
          <a href={REPO} target="_blank" rel="noreferrer">
            GitHub <span>venukumaraitech/butlr</span>
          </a>
        </div>
        <p className="credits-end">Thank you for watching.</p>
      </div>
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
            <a href="#features">Features</a>
            <a href="#free-ai">Free AI</a>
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
        <Showcase />
        <Story />
        <Privacy />
        <Downloads os={os} />
        <Faq />
        <Credits />
      </main>
      <footer>
        <div className="wrap">
          <div>
            <a href={`${BASE}privacy/`}>Privacy</a>
            <a href={`${BASE}terms/`}>Terms</a>
            <a href={`${BASE}security/`}>Security</a>
            <a href={REPO}>GitHub</a>
          </div>
          <div>© Venukumar Mutyala · Butlr is an unofficial fork of T3 Code (MIT)</div>
        </div>
      </footer>
    </>
  );
}
