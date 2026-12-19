import { OG_SIZE, ogCard } from "@/lib/reports/og";

export const alt = "TokenTrim: find out what your LLM bill should be";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ over: "Find out what", big: "your LLM bill", under: "should be" });
}
