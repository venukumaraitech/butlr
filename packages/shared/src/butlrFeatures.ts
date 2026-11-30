/**
 * Butlr ships neither upstream's hosted Butlr Connect nor the phone app; their code stays for
 * clean upstream syncs. Connect only appears when `VITE_CLERK_*` keys are built in, which
 * scripts/butlr-features.test.ts forbids in Butlr's workflows while `butlrConnect` is off.
 */
export const BUTLR_FEATURES = {
  butlrConnect: false,
  mobileApp: false,
} as const;
