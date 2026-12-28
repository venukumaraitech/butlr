import type { SVGProps } from "react";

import { BUTLR_WORDMARK_PATH } from "./t3WordmarkPath";

export function ButlrWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="15.5309 37 94.3941 56.96" xmlns="http://www.w3.org/2000/svg">
      <path d={BUTLR_WORDMARK_PATH} fill="currentColor" />
    </svg>
  );
}
