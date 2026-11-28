import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

export function ButlrWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 94.3941 / 56.96;
  return (
    <Svg
      accessibilityLabel="Butlr"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="15.5309 37 94.3941 56.96"
    >
      <ThemedPath
        d="M40 37H72C82 37 88 42.5 88 50.5C88 56 85.5 60 81 62C86.5 64 90 68.5 90 75.5C90 86.5 83 93 71 93H40ZM52 47V59H70C74 59 76 57 76 53C76 49 74 47 70 47ZM52 69V83H72C76 83 78 80 78 76C78 72 76 69 72 69Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
    </Svg>
  );
}
