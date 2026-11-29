import type { SVGProps } from "react";

import { BUTLR_BOWTIE } from "@butlr/shared/butlrBrand";

/** Butlr's bow-tie mark, drawn in `currentColor`. */
export function ButlrWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox={BUTLR_BOWTIE.viewBox} xmlns="http://www.w3.org/2000/svg">
      <path d={BUTLR_BOWTIE.wings} fill="currentColor" />
      <path d={BUTLR_BOWTIE.knot} fill="currentColor" />
    </svg>
  );
}
