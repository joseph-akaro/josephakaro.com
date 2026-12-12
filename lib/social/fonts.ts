type Font = { name: string; data: ArrayBuffer; weight: 400 | 500 | 600; style: "normal" | "italic" };

// The site's own typefaces, fetched from Google Fonts as TTF (the format the image renderer reads).
const families = [
  { name: "Urbanist", query: "Urbanist:wght@400", weight: 400, style: "normal" },
  { name: "Urbanist", query: "Urbanist:wght@500", weight: 500, style: "normal" },
  { name: "Urbanist", query: "Urbanist:wght@600", weight: 600, style: "normal" },
  { name: "Instrument Serif", query: "Instrument+Serif:ital@1", weight: 400, style: "italic" },
] as const;

let cache: Promise<Font[]> | null = null;

async function load(query: string) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${query}`)).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
  if (!url) throw new Error(`No TTF for ${query}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Font ${query}: ${res.status}`);
  return res.arrayBuffer();
}

/** Loads once per server instance. If Google Fonts is unreachable the images still render, in the default font. */
export function brandFonts(): Promise<Font[]> {
  cache ??= Promise.all(families.map(async (f) => ({ ...f, data: await load(f.query) }))).catch((e) => {
    console.error("Social image fonts failed:", (e as Error).message);
    cache = null;
    return [];
  });
  return cache;
}
