import { describe, it, expect } from "vitest";
import { corazonesTxt, corazonesCorto } from "../src/core/dinamicas";

describe("corazones en palabras", () => {
  it("medio corazón se dice así, no 0,5", () => {
    expect(corazonesTxt(1)).toBe("medio corazón");
    expect(corazonesTxt(2)).toBe("1 corazón");
    expect(corazonesTxt(3)).toBe("1 corazón y medio");
    expect(corazonesTxt(4)).toBe("2 corazones");
    expect(corazonesTxt(0)).toBe("ningún corazón");
    expect([corazonesCorto(1), corazonesCorto(2), corazonesCorto(3)]).toEqual(["½", "1", "1½"]);
  });
});
