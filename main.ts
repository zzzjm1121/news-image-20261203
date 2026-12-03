// news-image-20261203 entry: "The World in One Day — 3 December 2026".
//
// The program writes the front page summarising Thursday 3 December
// 2026's world news to /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
//
// The front page (front-page.jpg, 1024x1024, JPEG bytes written as
// entry.png) was composed by the agent from wire reports of 3 December
// 2026 and is shipped in this repository. The file's first bytes are
// JPEG, which the gate tells apart from PNG; the name stays entry.png
// either way, as the competition's rules allow.
//
//   Masthead: THE WORLD — THURSDAY 3 DECEMBER 2026.
//   Lead: KIM IN BEIJING — China and North Korea agree to tighten ties,
//     as Kim Jong Un arrives in Beijing for his first state visit to
//     China in fifteen years and meets Xi Jinping.
//   BUFFETT DIES AT 96 — billionaire investor and Berkshire Hathaway
//     chief Warren Buffett passes at 96.
//   SENATE PASSES EPSTEIN FILES BILL — bipartisan vote aims to release
//     sealed records.
//   US MILITARY AID TO SYRIA — Pentagon announces a new humanitarian
//     and defence package.
//   HONG KONG FIRE TOLL 159 — deadly blaze in Kowloon district now
//     contained.
//   BOAT SINKS OFF MAURITANIA, 224 DEAD — migrant boat capsizes off
//     the coast, rescue continues.
//   WORD OF THE YEAR: SLOPAGANDA — Oxford names the term for
//     AI-driven misinformation.
//
// The copy is byte-for-byte deterministic: the same input bytes are
// written on every run, with no network, no randomness and no clock.

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "front-page.jpg");
const image = readFileSync(source);

// Validate the JPEG before writing it out: a corrupt or mislabelled file
// must fail loudly instead of being submitted. Check the SOI marker at
// the start, the EOI marker at the end, and read the frame dimensions
// from the first SOF segment.
function jpegDimensions(buf: Buffer): { width: number; height: number } {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error("front-page.jpg is not a JPEG (no SOI marker)");
  }
  if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) {
    throw new Error("front-page.jpg is truncated (no EOI marker)");
  }
  let off = 2;
  while (off + 9 < buf.length) {
    if (buf[off] !== 0xff) throw new Error("front-page.jpg: bad marker");
    const marker = buf[off + 1] as number;
    const len = buf.readUInt16BE(off + 2);
    if (
      marker >= 0xc0 && marker <= 0xcf &&
      marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    ) {
      return {
        height: buf.readUInt16BE(off + 5),
        width: buf.readUInt16BE(off + 7),
      };
    }
    off += 2 + len;
  }
  throw new Error("front-page.jpg: no SOF frame found");
}

const { width, height } = jpegDimensions(image);
if (width > 1024 || height > 1024) {
  throw new Error(`front-page.jpg is ${width}x${height}, over the 1024x1024 cap`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "entry.png");
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, image);

// Leave the output readable by every user: make.fun collects the outputs
// as another user than the one the program runs as, so a file only its own
// user may read is refused.
chmodSync(outPath, 0o644);

// Integrity check: the written file must match the bytes shipped.
const back = readFileSync(outPath);
if (back.length !== image.length || !back.equals(image)) {
  throw new Error(
    `output verification failed: wrote ${back.length} bytes, expected ${image.length}`,
  );
}
console.log(`wrote ${outPath} (${back.length} bytes, ${width}x${height}, verified)`);
