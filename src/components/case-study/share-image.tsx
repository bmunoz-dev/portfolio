import { readFile } from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import sharp from "sharp";
import { getProfile } from "@/content/read";
import type { Locale } from "@/i18n/config";

const size = { width: 1200, height: 630 };

export async function shareImage(lang: Locale) {
  const { displayName, spec } = getProfile(lang);
  // Local TTF (satori can't read woff2); no runtime network fetch.
  const anton = await readFile(path.join(process.cwd(), "src/assets/fonts/Anton-Regular.ttf"));

  const svg = await satori(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0a0c",
          padding: 72,
          fontFamily: "Anton",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, color: "#6e6e76", letterSpacing: 4 }}>
          {spec.collection}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 180, lineHeight: 1, textTransform: "uppercase" }}>
          <div style={{ color: "#ededf0" }}>BACK</div>
          {/* satori has no text-stroke support, so the outlined END. of the site becomes solid accent here */}
          <div style={{ color: "#2f54ff" }}>END.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34, color: "#9a9aa0", letterSpacing: 3 }}>
          <span style={{ color: "#ededf0" }}>{displayName.toUpperCase()}</span>
          <span>{spec.role}</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Anton", data: Uint8Array.from(anton).buffer, style: "normal", weight: 400 }] },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(Uint8Array.from(png), { headers: { "Content-Type": "image/png" } });
}
