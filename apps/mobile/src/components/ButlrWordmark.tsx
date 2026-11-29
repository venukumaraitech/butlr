import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

import { BUTLR_BOWTIE } from "@butlr/shared/butlrBrand";

const ThemedPath = withUniwind(Path);

const [, , VIEW_WIDTH, VIEW_HEIGHT] = BUTLR_BOWTIE.viewBox.split(" ").map(Number) as [
  number,
  number,
  number,
  number,
];

/** Butlr's bow-tie mark in the given color, or the foreground color when none is given. */
export function ButlrWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const size = { height: props.height, width: (props.height * VIEW_WIDTH) / VIEW_HEIGHT };
  const tint =
    props.color !== undefined
      ? { color: props.color }
      : { colorClassName: props.colorClassName ?? "accent-foreground" };
  return (
    <Svg accessibilityLabel="Butlr" viewBox={BUTLR_BOWTIE.viewBox} {...size}>
      <ThemedPath d={BUTLR_BOWTIE.wings} fill="currentColor" {...tint} />
      <ThemedPath d={BUTLR_BOWTIE.knot} fill="currentColor" {...tint} />
    </Svg>
  );
}
