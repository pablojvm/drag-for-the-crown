import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { columnasTrack, numEp } from "../src/mp/model";
import { codigoT, codigoHTML, CON_INSIGNIA, idDeNombre } from "../src/core/codigos";

const br = { groups: [["a", "b"], ["c", "d"], ["e", "f"]], start: 1, per: 3 };
const epNames = { 1: "Talent", 2: "Rusical", 3: "Girl Groups", 4: "Impro", 5: "Roast" };
describe("track record del All Stars por brackets en la sala", () => {
  it("al juntarse, tres capítulos por bracket y la quinta semana es el capítulo 11", () => {
    const s = { br: { ...br, done: true }, ep: 5, epNames };
    const C = columnasTrack(s);
    expect(C.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(C.slice(0, 9).map((c) => c.gi)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
    expect(C[4]).toMatchObject({ ep: 2, solo: ["c", "d"] });
    expect(C[10]).toEqual({ n: 11, ep: 5 });
    expect(numEp(s)).toBe(11);
  });
  it("mientras compiten por separado (y en las demás temporadas) no cambia nada", () => {
    expect(columnasTrack({ br, ep: 2, epNames: { 1: "x", 2: "y" } }).map((c) => c.n)).toEqual([1, 2]);
    expect(numEp({ ep: 7 })).toBe(7);
    expect(columnasTrack({ ep: 2, epNames: { 1: "x", 2: "y" } }).every((c) => c.gi === undefined)).toBe(true);
  });
});
describe("abreviaturas de las temporadas", () => {
  it("cada insignia tiene su imagen y las que faltan salen con letras", () => {
    CON_INSIGNIA.forEach((id) => expect(existsSync(`public/images/codigos/${id}.webp`), id).toBe(true));
    expect(codigoHTML("es3")).toContain('alt="T3"');
    expect(codigoHTML("esas1")).toContain('alt="AS1"');
    expect(codigoHTML("esas3")).toContain(">AS3<");
    expect([codigoT("esbr"), codigoT("escustom"), codigoT("esas2")]).toEqual(["ASB", "AS+", "AS2"]);
    expect(idDeNombre("Temporada 4")).toBe("es4");
    expect(idDeNombre("All Winners")).toBe("esaw");
  });
});
