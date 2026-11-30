import { useState } from "react";

/** Illustrative data only: shapes and labels match Butlr's own Usage page. */
const SERIES = [
  { key: "claude", name: "Claude Code", color: "var(--s1)" },
  { key: "codex", name: "Codex", color: "var(--s2)" },
  { key: "cursor", name: "Cursor", color: "var(--s3)" },
  { key: "nvidia", name: "NVIDIA", color: "var(--s4)" },
] as const;

type SeriesKey = (typeof SERIES)[number]["key"];

const DAYS: ReadonlyArray<{ day: string } & Record<SeriesKey, number>> = [
  { day: "Mon", claude: 1.9, codex: 0.9, cursor: 0.4, nvidia: 0.3 },
  { day: "Tue", claude: 2.4, codex: 1.2, cursor: 0.6, nvidia: 0.4 },
  { day: "Wed", claude: 1.6, codex: 1.4, cursor: 0.5, nvidia: 0.6 },
  { day: "Thu", claude: 2.8, codex: 1.1, cursor: 0.8, nvidia: 0.5 },
  { day: "Fri", claude: 3.1, codex: 1.6, cursor: 0.7, nvidia: 0.4 },
  { day: "Sat", claude: 0.8, codex: 0.4, cursor: 0.2, nvidia: 0.9 },
  { day: "Sun", claude: 0.6, codex: 0.3, cursor: 0.1, nvidia: 0.7 },
];
const MAX = 6;
const format = (value: number) => `${value.toFixed(1)}M`;

const MODELS = [
  ["Claude Opus", "Claude Code", "5.8M", "var(--s1)"],
  ["GPT Codex", "Codex", "3.1M", "var(--s2)"],
  ["Claude Sonnet", "Claude Code", "2.4M", "var(--s1)"],
  ["Kimi K2", "NVIDIA", "1.9M", "var(--s4)"],
] as const;

function MockFrame(props: {
  title: string;
  tabs?: ReadonlyArray<string>;
  children: React.ReactNode;
}) {
  return (
    <div className="mock">
      <div className="mock-bar">
        <span className="mock-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="mock-title">{props.title}</span>
        {props.tabs ? (
          <span className="mock-tabs">
            {props.tabs.map((tab, index) => (
              <b key={tab} className={index === 1 ? "on" : ""}>
                {tab}
              </b>
            ))}
          </span>
        ) : null}
      </div>
      <div className="mock-body">{props.children}</div>
    </div>
  );
}

export function UsageMock() {
  const [active, setActive] = useState<number | null>(null);
  const totals = SERIES.map((series) => ({
    ...series,
    total: DAYS.reduce((sum, day) => sum + day[series.key], 0),
  }));
  const week = totals.reduce((sum, series) => sum + series.total, 0);
  const hovered = active === null ? null : DAYS[active]!;
  return (
    <MockFrame title="Usage / All providers" tabs={["Cost", "Tokens", "Limits"]}>
      <div className="usage-head">
        <div>
          <span className="muted">Tokens this week</span>
          <strong className="hero-number">{format(week)}</strong>
        </div>
        <div className="limits">
          <Limit label="Claude · 5-hour" value={62} color="var(--s1)" />
          <Limit label="Codex · weekly" value={38} color="var(--s2)" />
        </div>
      </div>
      <div className="legend">
        {SERIES.map((series) => (
          <span key={series.key}>
            <i style={{ background: series.color }} />
            {series.name}
          </span>
        ))}
      </div>
      <div className="chart" onMouseLeave={() => setActive(null)}>
        <div className="grid-lines" aria-hidden="true">
          {["6M", "4M", "2M", "0"].map((label) => (
            <span key={label}>
              <em>{label}</em>
            </span>
          ))}
        </div>
        <div className="bars" role="img" aria-label="Daily tokens by agent, illustrative">
          {DAYS.map((day, index) => {
            const total = SERIES.reduce((sum, series) => sum + day[series.key], 0);
            return (
              <button
                type="button"
                key={day.day}
                className={`bar-slot ${active === index ? "active" : ""}`}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                aria-label={`${day.day}: ${format(total)} tokens`}
              >
                <span className="bar" style={{ height: `${(total / MAX) * 100}%` }}>
                  {SERIES.map((series) => (
                    <i
                      key={series.key}
                      style={{
                        flexGrow: day[series.key],
                        background: series.color,
                      }}
                    />
                  )).reverse()}
                </span>
                <span className="bar-label">{day.day}</span>
              </button>
            );
          })}
        </div>
        {hovered ? (
          <div
            className="tooltip"
            style={{ left: `${((active! + 0.5) / DAYS.length) * 100}%` }}
            role="status"
          >
            <strong>{hovered.day}</strong>
            {SERIES.map((series) => (
              <span key={series.key}>
                <i style={{ background: series.color }} />
                {series.name}
                <b>{format(hovered[series.key])}</b>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <table className="model-table">
        <thead>
          <tr>
            <th>Model</th>
            <th>Agent</th>
            <th>Tokens</th>
          </tr>
        </thead>
        <tbody>
          {MODELS.map(([model, agent, tokens, color]) => (
            <tr key={model}>
              <td>
                <i style={{ background: color }} />
                {model}
              </td>
              <td className="muted">{agent}</td>
              <td>{tokens}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mock-note">Illustrative data</p>
    </MockFrame>
  );
}

function Limit(props: { label: string; value: number; color: string }) {
  return (
    <div className="limit">
      <span>
        {props.label}
        <b>{props.value}%</b>
      </span>
      <span className="meter">
        <i style={{ width: `${props.value}%`, background: props.color }} />
      </span>
    </div>
  );
}

type Card = {
  title: string;
  notes?: string;
  agent?: boolean;
  state?: "Working" | "Needs you" | "Settled";
};

const BOARD: ReadonlyArray<{ name: string; cards: ReadonlyArray<Card> }> = [
  {
    name: "Ideas",
    cards: [
      { title: "Dark mode for the settings page" },
      { title: "Cache API responses", notes: "Found while profiling the dashboard", agent: true },
    ],
  },
  {
    name: "To do",
    cards: [
      { title: "Add tests for the billing webhook" },
      { title: "Upgrade the date library", agent: true },
    ],
  },
  {
    name: "Doing",
    cards: [
      { title: "Fix the login redirect loop", state: "Working" },
      { title: "Speed up the search index", state: "Working" },
    ],
  },
  {
    name: "Review",
    cards: [{ title: "Upgrade React to 19.2", notes: "Ready for your review", state: "Needs you" }],
  },
  {
    name: "Done",
    cards: [{ title: "Ship voice summaries", state: "Settled" }],
  },
];

export function BoardMock() {
  return (
    <MockFrame title="Board / my-app">
      <div className="board">
        {BOARD.map((column) => (
          <div className="column" key={column.name}>
            <header>
              {column.name}
              <span>{column.cards.length}</span>
            </header>
            {column.cards.map((card) => (
              <article key={card.title} className="card">
                <p>{card.title}</p>
                {card.notes ? <small>{card.notes}</small> : null}
                {card.agent || card.state ? (
                  <div className="card-tags">
                    {card.agent ? <span className="tag agent">Agent</span> : null}
                    {card.state ? (
                      <span className={`tag ${card.state === "Needs you" ? "warn" : ""}`}>
                        {card.state === "Working" ? <i className="pulse" /> : null}
                        {card.state}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </article>
            ))}
            <span className="add-card">+ Add a card</span>
          </div>
        ))}
      </div>
    </MockFrame>
  );
}

const PULLS = [
  ["Fix the login redirect loop", "#214", "passing", "Ready to merge"],
  ["Upgrade React to 19.2", "#212", "running", "Checks running"],
  ["Add billing webhook tests", "#209", "failing", "1 check failed"],
] as const;

export function PullRequestMock() {
  return (
    <MockFrame title="Pull requests">
      <div className="pulls">
        {PULLS.map(([title, number, state, label]) => (
          <div className="pull" key={number}>
            <span className={`pull-state ${state}`} aria-hidden="true" />
            <div>
              <strong>{title}</strong>
              <span className="muted">
                {number} · linked to its thread · {label}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="diff">
        <div className="diff-head">
          <span>src/auth/session.ts</span>
          <span>
            <b className="add-count">+6</b> <b className="del-count">−2</b>
          </span>
        </div>
        <pre>
          <code>
            <span className="ctx">{"  export async function redirectAfterLogin(user) {"}</span>
            <span className="del">{"-   return redirect(session.returnTo);"}</span>
            <span className="add">{"+   const target = safeReturnTo(session.returnTo);"}</span>
            <span className="add">{"+   if (target === currentPath()) return home();"}</span>
            <span className="add">{"+   return redirect(target);"}</span>
            <span className="ctx">{"  }"}</span>
          </code>
        </pre>
      </div>
    </MockFrame>
  );
}
