import { useId, type SVGProps } from "react";

import { BUTLR_BOWTIE } from "@butlr/shared/butlrBrand";

type ButlrWordmarkProps = SVGProps<SVGSVGElement> & {
  /** `mono` follows `currentColor` for icon rows; `gold` is the brand mark. */
  readonly tone?: "mono" | "gold";
};

/** Butlr's bow-tie mark. */
export function ButlrWordmark({ tone = "mono", ...props }: ButlrWordmarkProps) {
  const maskId = useId();
  if (tone === "gold") {
    return (
      <svg {...props} viewBox={BUTLR_BOWTIE.viewBox} xmlns="http://www.w3.org/2000/svg">
        <path d={BUTLR_BOWTIE.wings} fill={BUTLR_BOWTIE.gold.wing} />
        <path d={BUTLR_BOWTIE.folds} fill={BUTLR_BOWTIE.gold.fold} />
        <rect {...BUTLR_BOWTIE.knot} fill={BUTLR_BOWTIE.gold.knot} />
        <path
          d={BUTLR_BOWTIE.creases}
          stroke={BUTLR_BOWTIE.gold.crease}
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  return (
    <svg {...props} viewBox={BUTLR_BOWTIE.viewBox} xmlns="http://www.w3.org/2000/svg">
      <mask id={maskId}>
        {/* oxlint-disable-next-line shadcn/no-raw-colors -- mask luminance: white keeps, black cuts */}
        <rect x="0" y="0" width="64" height="64" fill="white" />
        {/* oxlint-disable-next-line shadcn/no-raw-colors -- mask luminance: white keeps, black cuts */}
        <rect {...BUTLR_BOWTIE.knotGap} fill="black" />
      </mask>
      <path d={BUTLR_BOWTIE.wings} fill="currentColor" mask={`url(#${maskId})`} />
      <rect {...BUTLR_BOWTIE.knot} fill="currentColor" />
    </svg>
  );
}
