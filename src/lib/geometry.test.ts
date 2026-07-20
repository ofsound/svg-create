import { describe, expect, it } from "vitest";
import { radialPoints, smoothPath, snap } from "./geometry";

describe("geometry", () => {
  it("snaps and preserves free coordinates", () => {
    expect(snap(37, 24, true)).toBe(48);
    expect(snap(37, 24, false)).toBe(37);
  });

  it("builds smooth paths and star point sets", () => {
    expect(smoothPath([{ x: 0, y: 0 }, { x: 10, y: 20 }, { x: 30, y: 10 }], .5)).toContain(" Q ");
    expect(radialPoints(5, 100, 100, .5).split(" ")).toHaveLength(10);
  });
});
