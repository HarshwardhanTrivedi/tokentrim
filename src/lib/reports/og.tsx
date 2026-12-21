import { ImageResponse } from "next/og";
import { SITE_NAME } from "../site";

export const OG_SIZE = { width: 1200, height: 630 };

const DEFAULT_CARD = { over: "Find out what", big: "your LLM bill", under: "should be" };

/** The share card. Big number first: it has to read at thumbnail size in a feed. */
export function ogCard({ over, big, under } = DEFAULT_CARD) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#064e3b",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, color: "#a7f3d0" }}>{SITE_NAME}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 44, color: "#d1fae5" }}>{over}</div>
          <div style={{ display: "flex", fontSize: big.length > 12 ? 112 : 168 }}>
            {big}
          </div>
          <div style={{ display: "flex", fontSize: 44, color: "#d1fae5" }}>{under}</div>
        </div>
        <div style={{ display: "flex", fontSize: 36 }}>What should your LLM bill be? Check it free.</div>
      </div>
    ),
    OG_SIZE,
  );
}
