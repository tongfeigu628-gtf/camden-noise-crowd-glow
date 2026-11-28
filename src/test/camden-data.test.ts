import { describe, expect, it } from "vitest";
import { noiseLabel, places, rankedPlaces } from "@/lib/camden-data";

describe("Camden sample data", () => {
  it("preserves the supplied noise measurements", () => {
    expect(places.map((place) => place.noise)).toEqual([82, 80, 76.9, 74.8, 74.5, 73.8, 73.3, 72.6, 69.8, 68.9, 66.9, 61.4, 58.2, 61.7, 55, 52, 50, 48, 42]);
  });
  it("labels 80 and above as Very loud", () => { expect(noiseLabel(80)).toBe("Very loud"); expect(noiseLabel(82)).toBe("Very loud"); });
  it("labels 70 to below 80 as Loud", () => { expect(noiseLabel(70)).toBe("Loud"); expect(noiseLabel(79.9)).toBe("Loud"); });
  it("labels 60 to below 70 as Moderate", () => { expect(noiseLabel(60)).toBe("Moderate"); expect(noiseLabel(69.9)).toBe("Moderate"); });
  it("labels below 60 as Quiet", () => { expect(noiseLabel(59.9)).toBe("Quiet"); });
  it("ranks markets and the High Street highest for crowds and the canal lowest", () => {
    const crowdRanking = rankedPlaces("crowds");
    expect(crowdRanking.slice(0, 4).map((place) => place.id)).toEqual(["lock", "high-street", "stables", "buck"]);
    expect(crowdRanking.at(-1)?.id).toBe("library");
    expect(rankedPlaces("noise")[0]?.id).toBe("ballroom");
  });
});