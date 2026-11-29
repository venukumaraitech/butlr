// Account names that say nothing about the person, so the greeting leaves the name out.
const GENERIC_ACCOUNTS = new Set([
  "admin",
  "administrator",
  "root",
  "user",
  "owner",
  "pc",
  "ubuntu",
  "debian",
  "ec2-user",
  "runner",
  "vagrant",
  "guest",
  "default",
]);

/** A first name to greet from an OS account name ("venu.kumar" → "Venu"), or null. */
export function greetingName(accountName: string | null | undefined): string | null {
  const account = accountName?.trim() ?? "";
  if (!account || GENERIC_ACCOUNTS.has(account.toLowerCase())) return null;
  const first = account.split(/[\s._\-@\\]+/u).find((part) => /\p{L}/u.test(part));
  if (!first) return null;
  const letters = first.replace(/\d+$/u, "");
  if (letters.length < 2) return null;
  return letters.charAt(0).toLocaleUpperCase() + letters.slice(1);
}
