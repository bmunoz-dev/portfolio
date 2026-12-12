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
          background: "#11010c",
          padding: 72,
          fontFamily: "Anton",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, color: "#9676a8", letterSpacing: 4 }}>
          {spec.collection}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 180, lineHeight: 1, textTransform: "uppercase" }}>
          <div style={{ color: "#f1ebf5" }}>BACK</div>
          {/* satori has no text-stroke support, so the site's outlined END. becomes solid --acc-vivid here */}
          <div style={{ color: "#8c06db" }}>END.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34, color: "#ab92ba", letterSpacing: 3 }}>
          <span style={{ color: "#f1ebf5" }}>{displayName.toUpperCase()}</span>
          <span>{spec.role}</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Anton", data: Uint8Array.from(anton).buffer, style: "normal", weight: 400 }] },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(Uint8Array.from(png), { headers: { "Content-Type": "image/png" } });
}
