import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import { defineConfig } from "blume";

const DOCS_ROOT = NodePath.resolve(import.meta.dirname, "../../docs/user");

// The sidebar follows the "Documentation index" section of README.md.
function sidebarFromReadme() {
  const readme = NodeFS.readFileSync(NodePath.join(DOCS_ROOT, "README.md"), "utf8");
  const groups: { label: string; items: string[] }[] = [];
  let inIndex = false;
  for (const rawLine of readme.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^##\s+Documentation index$/i.test(line)) {
      inIndex = true;
      continue;
    }
    if (!inIndex) continue;
    if (/^##\s/.test(line)) break;
    const heading = /^###\s+(.+)$/.exec(line);
    if (heading?.[1]) {
      groups.push({ label: heading[1], items: [] });
      continue;
    }
    const slug = /^-\s+\[[^\]]+\]\(\.\/([^)#]+)\.md/.exec(line)?.[1];
    if (slug) groups.at(-1)?.items.push(`/${slug}`);
  }
  return ["/", ...groups];
}

export default defineConfig({
  title: "Butlr Docs",
  description:
    "How to install, use, and run Butlr, the open-source control plane for coding agents.",
  logo: { image: "/logo.svg", text: "Code", href: "https://butlr.example.com" },
  github: { owner: "venukumaraitech", repo: "butlr", dir: "apps/docs" },
  theme: { mode: "dark", toggle: false },
  content: { root: DOCS_ROOT },
  navigation: {
    sidebar: sidebarFromReadme(),
    actions: [{ href: "https://butlr.example.com/download", label: "Download" }],
    // The footer lists GitHub as a text link, like butlr.example.com.
    repo: false,
  },
  // Mirrors the butlr.example.com footer in apps/marketing/src/layouts/Layout.astro.
  footer: {
    copyright: `© ${new Date().getFullYear()} Butlr · MIT licensed`,
    links: [
      { label: "GitHub", href: "https://github.com/venukumaraitech/butlr" },
      { label: "Discord", href: "https://github.com/venukumaraitech/butlr/discussions" },
      { label: "Download", href: "https://butlr.example.com/download" },
      {
        label: "iOS app",
        href: "https://butlr.example.com/download/ios",
      },
      {
        label: "Android app",
        href: "https://butlr.example.com/download/android",
      },
      { label: "Terms", href: "https://butlr.example.com/terms-of-service" },
      { label: "Privacy", href: "https://butlr.example.com/privacy-policy" },
      { label: "Security", href: "https://butlr.example.com/security-policy" },
    ],
  },
  ai: { openInChat: false },
  feedback: false,
  // apps/marketing serves the site-wide robots.txt.
  seo: { robots: false },
  // Served from apps/marketing's output at butlr.example.com/docs.
  deployment: { site: "https://butlr.example.com", base: "/docs" },
});
