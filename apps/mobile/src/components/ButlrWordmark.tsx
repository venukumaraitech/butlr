import { useId } from "react";
import type { ColorValue } from "react-native";
import Svg, { Defs, Mask, Path, Rect } from "react-native-svg";
import { withUniwind } from "uniwind";

import { BUTLR_BOWTIE } from "@butlr/shared/butlrBrand";

const ThemedPath = withUniwind(Path);
const ThemedRect = withUniwind(Rect);

const [, , VIEW_WIDTH, VIEW_HEIGHT] = BUTLR_BOWTIE.viewBox.split(" ").map(Number) as [
  number,
  number,
  number,
  number,
];

/** Butlr's bow-tie mark. `mono` follows the given color; `gold` is the brand mark. */
export function ButlrWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
  readonly tone?: "mono" | "gold";
}) {
  const maskId = useId().replaceAll(":", "");
  const size = { height: props.height, width: (props.height * VIEW_WIDTH) / VIEW_HEIGHT };
  if (props.tone === "gold") {
    return (
      <Svg accessibilityLabel="Butlr" viewBox={BUTLR_BOWTIE.viewBox} {...size}>
        <Path d={BUTLR_BOWTIE.wings} fill={BUTLR_BOWTIE.gold.wing} />
        <Path d={BUTLR_BOWTIE.folds} fill={BUTLR_BOWTIE.gold.fold} />
        <Rect {...BUTLR_BOWTIE.knot} fill={BUTLR_BOWTIE.gold.knot} />
        <Path
          d={BUTLR_BOWTIE.creases}
          stroke={BUTLR_BOWTIE.gold.crease}
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    );
  }
  const tint = props.colorClassName
    ? { colorClassName: props.colorClassName }
    : { color: props.color };
  return (
    <Svg accessibilityLabel="Butlr" viewBox={BUTLR_BOWTIE.viewBox} {...size}>
      <Defs>
        <Mask id={maskId}>
          <Rect x="0" y="0" width="64" height="64" fill="white" />
          <Rect {...BUTLR_BOWTIE.knotGap} fill="black" />
        </Mask>
      </Defs>
      <ThemedPath d={BUTLR_BOWTIE.wings} fill="currentColor" mask={`url(#${maskId})`} {...tint} />
      <ThemedRect {...BUTLR_BOWTIE.knot} fill="currentColor" {...tint} />
    </Svg>
  );
}
