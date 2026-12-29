import { describe, it, expect } from "vitest";
import { cantidad } from "../src/core/monedas";

describe("monedas", () => {
  it("nombra cada moneda", () => {
    expect(cantidad(12000)).toBe("12.000 rudollars");
    expect(cantidad(1, "mp")).toBe("1 lipstick");
    expect(cantidad(30, "mp")).toBe("30 lipsticks");
  });
});
