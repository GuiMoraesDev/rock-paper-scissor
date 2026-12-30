import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import sprites from "./sprites.json";

const ART_DIR = join(process.cwd(), "public/art");
const HIDDEN_STYLES = ["medieval", "dragon", "robot"] as const;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

describe("sprites", () => {
  it.each(
    Object.entries(sprites),
  )("keeps every %s frame inside its sheet", (style, frames) => {
    const png = readFileSync(join(ART_DIR, style, "sprites.png"));
    const sheetWidth = png.readUInt32BE(PNG_WIDTH_OFFSET);
    const sheetHeight = png.readUInt32BE(PNG_HEIGHT_OFFSET);

    for (const [x, y, width, height] of Object.values(frames)) {
      expect(x + width).toBeLessThanOrEqual(sheetWidth);
      expect(y + height).toBeLessThanOrEqual(sheetHeight);
    }
  });

  it.each(HIDDEN_STYLES)("draws every character frame in %s", (style) => {
    const characterFrames = Object.keys(sprites.classic).filter((name) =>
      /^(card-)?(rock|paper|scissors)/.test(name),
    );

    expect(Object.keys(sprites[style])).toEqual(
      expect.arrayContaining(characterFrames),
    );
  });

  it.each(HIDDEN_STYLES)("paints every classic land in %s", (style) => {
    const listLands = (name: string) =>
      readdirSync(join(ART_DIR, name)).filter((file) => file.includes("land-"));

    expect(listLands(style)).toEqual(listLands("classic"));
  });
});
