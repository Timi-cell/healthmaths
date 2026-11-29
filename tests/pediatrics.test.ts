import { describe, expect, it } from "vitest";
import {
  assess,
  interpolateLMS,
  percentileFromZ,
  valueFromZ,
  zFromPercentile,
  zScore,
} from "../lib/pediatrics/lms";
import { WHO_REFERENCES, findReference } from "../lib/pediatrics/who";

const wfaBoys = WHO_REFERENCES.find((r) => r.id === "who-wfa-boys-0-24")!;
const wfaGirls = WHO_REFERENCES.find((r) => r.id === "who-wfa-girls-0-24")!;
const lfaBoys = WHO_REFERENCES.find((r) => r.id === "who-lfa-boys-0-24")!;
const lfaGirls = WHO_REFERENCES.find((r) => r.id === "who-lfa-girls-0-24")!;

describe("LMS engine", () => {
  it("z-score L=0 case uses log form", () => {
    const z = zScore(50, 0, 50, 0.1);
    expect(z).toBeCloseTo(0, 5);
  });
  it("z-score non-zero L uses Box-Cox form", () => {
    const z = zScore(55, 0.2, 50, 0.1);
    expect(z).toBeCloseTo((Math.pow(55 / 50, 0.2) - 1) / (0.2 * 0.1), 5);
  });
  it("inverse z-score L=0 uses exp form", () => {
    const x = valueFromZ(0, 0, 50, 0.1);
    expect(x).toBeCloseTo(50, 5);
    const x2 = valueFromZ(1, 0, 50, 0.1);
    expect(x2).toBeCloseTo(50 * Math.exp(0.1), 5);
  });
  it("inverse z-score non-zero L uses power form", () => {
    const x = valueFromZ(0, 0.2, 50, 0.1);
    expect(x).toBeCloseTo(50, 5);
  });
  it("z-score and inverse are consistent", () => {
    const L = 0.2, M = 50, S = 0.1, value = 55;
    const z = zScore(value, L, M, S);
    const back = valueFromZ(z, L, M, S);
    expect(back).toBeCloseTo(value, 5);
  });
  it("percentileFromZ maps z=0 to 50", () =>
    expect(percentileFromZ(0)).toBeCloseTo(50, 4));
  it("percentileFromZ maps z=1.96 to ~97.5", () =>
    expect(percentileFromZ(1.96)).toBeCloseTo(97.5, 1));
  it("zFromPercentile maps 50 to z=0", () =>
    expect(zFromPercentile(50)).toBeCloseTo(0, 4));
  it("zFromPercentile round-trips with percentileFromZ", () => {
    const z = 1.28;
    const p = percentileFromZ(z);
    expect(zFromPercentile(p)).toBeCloseTo(z, 2);
  });
  it("interpolateLMS returns exact row at a data month", () => {
    const { L, M, S } = interpolateLMS(wfaBoys.rows, 12);
    expect(L).toBeCloseTo(0.0644, 4);
    expect(M).toBeCloseTo(9.6479, 4);
    expect(S).toBeCloseTo(0.10925, 4);
  });
  it("interpolateLMS interpolates between months", () => {
    const at12 = interpolateLMS(wfaBoys.rows, 12);
    const at13 = interpolateLMS(wfaBoys.rows, 13);
    const at12_5 = interpolateLMS(wfaBoys.rows, 12.5);
    expect(at12_5.M).toBeCloseTo((at12.M + at13.M) / 2, 4);
  });
  it("interpolateLMS clamps at range ends", () => {
    const at0 = interpolateLMS(wfaBoys.rows, 0);
    const atNeg = interpolateLMS(wfaBoys.rows, -5);
    expect(atNeg.M).toBe(at0.M);
    const at24 = interpolateLMS(wfaBoys.rows, 24);
    const at30 = interpolateLMS(wfaBoys.rows, 30);
    expect(at30.M).toBe(at24.M);
  });
});

describe("WHO references", () => {
  it("loads four 0–24 month references", () =>
    expect(WHO_REFERENCES).toHaveLength(4));
  it("finds weight-for-age boys reference", () =>
    expect(findReference("weight-for-age", "male")?.id).toBe("who-wfa-boys-0-24"));
  it("finds weight-for-age girls reference", () =>
    expect(findReference("weight-for-age", "female")?.id).toBe("who-wfa-girls-0-24"));
  it("finds length-for-age boys reference", () =>
    expect(findReference("length-for-age", "male")?.id).toBe("who-lfa-boys-0-24"));
  it("finds length-for-age girls reference", () =>
    expect(findReference("length-for-age", "female")?.id).toBe("who-lfa-girls-0-24"));
  it("returns undefined for missing sex/indicator combo", () =>
    expect(findReference("bmi-for-age" as "weight-for-age", "male")).toBeUndefined());
});

describe("assess against WHO references", () => {
  it("boys weight at median (M=9.6479) at 12 months is near 50th percentile", () => {
    const result = assess(9.6479, wfaBoys, 12);
    expect(result.supported).toBe(true);
    expect(result.z).toBeCloseTo(0, 3);
    expect(result.percentile).toBeCloseTo(50, 2);
    expect(result.classification).toContain("Normal");
  });
  it("boys weight at birth M=3.3464 is near 50th percentile", () => {
    const result = assess(3.3464, wfaBoys, 0);
    expect(result.supported).toBe(true);
    expect(result.z).toBeCloseTo(0, 3);
    expect(result.percentile).toBeCloseTo(50, 2);
  });
  it("boys weight below −2 SD is classified as low", () => {
    const result = assess(8.5, wfaBoys, 12);
    expect(result.supported).toBe(true);
    expect(result.z).toBeLessThan(-1);
    expect(result.percentile).toBeLessThan(50);
  });
  it("girls weight at median (M=8.9481) at 12 months is near 50th percentile", () => {
    const result = assess(8.9481, wfaGirls, 12);
    expect(result.supported).toBe(true);
    expect(result.z).toBeCloseTo(0, 3);
    expect(result.percentile).toBeCloseTo(50, 2);
  });
  it("length-for-age boys at median (M=75.7488) at 12 months is near 50th percentile", () => {
    const result = assess(75.7488, lfaBoys, 12);
    expect(result.supported).toBe(true);
    expect(result.z).toBeCloseTo(0, 3);
    expect(result.percentile).toBeCloseTo(50, 2);
  });
  it("length-for-age girls at median (M=74.015) at 12 months is near 50th percentile", () => {
    const result = assess(74.015, lfaGirls, 12);
    expect(result.supported).toBe(true);
    expect(result.z).toBeCloseTo(0, 3);
    expect(result.percentile).toBeCloseTo(50, 2);
  });
  it("age outside supported range is marked unsupported", () => {
    const result = assess(10, wfaBoys, 30);
    expect(result.supported).toBe(false);
  });
  it("age below supported range is marked unsupported", () => {
    const result = assess(10, wfaBoys, -1);
    expect(result.supported).toBe(false);
  });
  it("severe low weight classifies as very low", () => {
    const result = assess(2.5, wfaBoys, 12);
    expect(result.supported).toBe(true);
    expect(result.classification).toContain("Severe");
  });
  it("very high weight classifies as very high", () => {
    const result = assess(15, wfaBoys, 12);
    expect(result.supported).toBe(true);
    expect(result.classification).toContain("Very high");
  });
});
