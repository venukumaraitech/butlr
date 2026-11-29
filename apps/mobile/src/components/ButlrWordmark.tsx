import { useId } from "react";
import type { ColorValue } from "react-native";
import Svg, { Defs, LinearGradient, Mask, Path, Rect, Stop } from "react-native-svg";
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
const { brand } = BUTLR_BOWTIE;

/** Butlr's bow-tie mark. `mono` follows the given color; `brand` is the iridescent mark. */
export function ButlrWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
  readonly tone?: "mono" | "brand";
}) {
  const id = useId().replaceAll(":", "");
  const size = { height: props.height, width: (props.height * VIEW_WIDTH) / VIEW_HEIGHT };
  if (props.tone === "brand") {
    return (
      <Svg accessibilityLabel="Butlr" viewBox={BUTLR_BOWTIE.viewBox} {...size}>
        <Defs>
          <LinearGradient
            id={`${id}w`}
            x1="6"
            y1="14"
            x2="58"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={brand.wing[0]} />
            <Stop offset="0.45" stopColor={brand.wing[1]} />
            <Stop offset="1" stopColor={brand.wing[2]} />
          </LinearGradient>
          <LinearGradient
            id={`${id}k`}
            x1="32"
            y1="23"
            x2="32"
            y2="41"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={brand.knot[0]} />
            <Stop offset="1" stopColor={brand.knot[1]} />
          </LinearGradient>
          <LinearGradient
            id={`${id}s`}
            x1="0"
            y1="15"
            x2="0"
            y2="30"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={brand.knot[0]} stopOpacity={brand.sheenOpacity} />
            <Stop offset="1" stopColor={brand.knot[0]} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={BUTLR_BOWTIE.wings} fill={`url(#${id}w)`} />
        <Path d={BUTLR_BOWTIE.folds} fill={brand.fold} fillOpacity={brand.foldOpacity} />
        <Path d={BUTLR_BOWTIE.sheen} fill={`url(#${id}s)`} />
        <Rect {...BUTLR_BOWTIE.knot} fill={`url(#${id}k)`} />
        <Rect
          {...BUTLR_BOWTIE.knot}
          fill="none"
          stroke={brand.knotEdge}
          strokeOpacity={brand.knotEdgeOpacity}
          strokeWidth={0.6}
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
        <Mask id={`${id}m`}>
          <Rect x="0" y="0" width="64" height="64" fill="white" />
          <Rect {...BUTLR_BOWTIE.knotGap} fill="black" />
        </Mask>
      </Defs>
      <ThemedPath d={BUTLR_BOWTIE.wings} fill="currentColor" mask={`url(#${id}m)`} {...tint} />
      <ThemedRect {...BUTLR_BOWTIE.knot} fill="currentColor" {...tint} />
    </Svg>
  );
}
