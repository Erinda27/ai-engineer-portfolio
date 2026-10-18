import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = `${site.name}, ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Generated Open Graph card, so link previews work without a design asset. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "linear-gradient(135deg, #16171f 0%, #2a2560 100%)",
        color: "white",
      }}
    >
      <div style={{ fontSize: 32, color: "#a5a3ff" }}>{site.role}</div>
      <div style={{ fontSize: 80, fontWeight: 700, marginTop: 12 }}>{site.name}</div>
      <div style={{ fontSize: 36, marginTop: 24, color: "#d4d4e0", maxWidth: 1000 }}>{site.headline}</div>
    </div>,
    size,
  );
}
