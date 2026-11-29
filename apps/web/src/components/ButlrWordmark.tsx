import { useId, type SVGProps } from "react";

import { BUTLR_BOWTIE } from "@butlr/shared/butlrBrand";

type ButlrWordmarkProps = SVGProps<SVGSVGElement> & {
  /** `mono` follows `currentColor` for icon rows; `brand` is the iridescent mark. */
  readonly tone?: "mono" | "brand";
};

const { brand } = BUTLR_BOWTIE;

/** Butlr's bow-tie mark. */
export function ButlrWordmark({ tone = "mono", ...props }: ButlrWordmarkProps) {
  const id = useId();
  if (tone === "brand") {
    return (
      <svg {...props} viewBox={BUTLR_BOWTIE.viewBox} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient
            id={`${id}w`}
            x1="6"
            y1="14"
            x2="58"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor={brand.wing[0]} />
            <stop offset="0.45" stopColor={brand.wing[1]} />
            <stop offset="1" stopColor={brand.wing[2]} />
          </linearGradient>
          <linearGradient
            id={`${id}k`}
            x1="32"
            y1="23"
            x2="32"
            y2="41"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor={brand.knot[0]} />
            <stop offset="1" stopColor={brand.knot[1]} />
          </linearGradient>
          <linearGradient
            id={`${id}s`}
            x1="0"
            y1="15"
            x2="0"
            y2="30"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor={brand.knot[0]} stopOpacity={brand.sheenOpacity} />
            <stop offset="1" stopColor={brand.knot[0]} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={BUTLR_BOWTIE.wings} fill={`url(#${id}w)`} />
        <path d={BUTLR_BOWTIE.folds} fill={brand.fold} fillOpacity={brand.foldOpacity} />
        <path d={BUTLR_BOWTIE.sheen} fill={`url(#${id}s)`} />
        <rect {...BUTLR_BOWTIE.knot} fill={`url(#${id}k)`} />
        <rect
          {...BUTLR_BOWTIE.knot}
          fill="none"
          stroke={brand.knotEdge}
          strokeOpacity={brand.knotEdgeOpacity}
          strokeWidth={0.6}
        />
      </svg>
    );
  }
  return (
    <svg {...props} viewBox={BUTLR_BOWTIE.viewBox} xmlns="http://www.w3.org/2000/svg">
      <mask id={`${id}m`}>
        {/* oxlint-disable-next-line shadcn/no-raw-colors -- mask luminance: white keeps, black cuts */}
        <rect x="0" y="0" width="64" height="64" fill="white" />
        {/* oxlint-disable-next-line shadcn/no-raw-colors -- mask luminance: white keeps, black cuts */}
        <rect {...BUTLR_BOWTIE.knotGap} fill="black" />
      </mask>
      <path d={BUTLR_BOWTIE.wings} fill="currentColor" mask={`url(#${id}m)`} />
      <rect {...BUTLR_BOWTIE.knot} fill="currentColor" />
    </svg>
  );
}
