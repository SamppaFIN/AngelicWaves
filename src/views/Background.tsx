import { useText } from "../lib/text";
import { BackgroundEn } from "./background/en";
import { BackgroundFi } from "./background/fi";

export function Background() {
  return useText().language === "fi" ? <BackgroundFi /> : <BackgroundEn />;
}
