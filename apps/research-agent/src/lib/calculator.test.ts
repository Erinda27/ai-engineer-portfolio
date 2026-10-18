import { describe, expect, it } from "vitest";
import { CalcError, evaluate } from "./calculator";

describe("evaluate", () => {
  it.each([
    ["1 + 2 * 3", 7],
    ["(1 + 2) * 3", 9],
    ["2 ^ 3 ^ 2", 512],
    ["-2 ^ 2", 4],
    ["10 % 4", 2],
    ["sqrt(16) + abs(-3)", 7],
    ["max(1, 5, 3) - min(4, 2)", 3],
    ["round(pi * 100) / 100", 3.14],
    ["1.5e3 / 3", 500],
    ["(1250 * 1.08) / 12", 112.5],
    ["6 × 7", 42],
  ])("%s = %d", (expr, expected) => {
    expect(evaluate(expr)).toBeCloseTo(expected as number, 10);
  });

  it.each([
    ["", /empty/],
    ["1 / 0", /Division by zero/],
    ["2 +", /end of expression/],
    ["(1 + 2", /Expected "\)"/],
    ["process.exit()", /Invalid number|Unexpected|Unknown/],
    ["constructor", /Unknown name/],
    ["alert(1)", /Unknown function/],
    ["toString(1)", /Unknown function/],
    ["1 2", /after end/],
    ["10 ^ 400", /finite/],
  ])("rejects %j", (expr, msg) => {
    expect(() => evaluate(expr as string)).toThrow(CalcError);
    expect(() => evaluate(expr as string)).toThrow(msg);
  });

  it("limits nesting and length", () => {
    expect(() => evaluate("(".repeat(150) + "1" + ")".repeat(150))).toThrow(/too long|nested/);
    expect(() => evaluate("1+".repeat(200) + "1")).toThrow(/too long/);
  });
});
