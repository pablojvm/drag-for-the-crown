import { describe, it, expect } from "vitest";
import { newRoom, startSeason, advance, scoreWeek, type Engine, type RoomState } from "../src/mp/model";
import { applyOp } from "../src/mp/ops";
import { makeRng } from "../src/core";

const engine = (seed = 1): Engine => {
  const r = makeRng(seed);
  return {
    retos: () => [{ tipo: "snatch", titulo: "Snatch Game", desc: "", noRunway: false }],
    categorias: () => [{ n: "Pasión en Rojo", d: "" }],
    rivalScore: () => 40 + Math.floor(r() * 40),
    simLS: (a, b) => (r() < 0.5 ? a : b),
    critique: (_t, level, name) => [["Supremme", `Hablamos con ${name}`], ["Supremme", `Reto ${level}`], ["Ana Locking", "Look"]],
    queenName: (id) => id.toUpperCase(),
    rnd: r,
    repesca: () => ({ tipo: "repescaStand", titulo: "Segunda Oportunidrag", desc: "", noRunway: true }),
  };
};
const cast = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"];
const enReto = (e: Engine): RoomState => {
  let s = newRoom("ABCDE", { id: "A", name: "Ana", queen: "q1", joined: 1, alive: true }, "es1", "rapido");
  s = advance(startSeason(s, cast, 0, e), 0, e);
  return advance(s, 0, e);
};

describe("jueces en el multijugador", () => {
  it("las críticas de una jugadora llevan a quién contestar y el jurado lo recuerda", () => {
    const e = engine();
    let s = enReto(e);
    s = { ...s, subs: { A: { reto: 10, walk: 10, final: 10 } } } as RoomState;
    const r = scoreWeek(s, e);
    const mine = (r.crit || []).find((c) => c.key === "p:A");
    expect(mine?.rep).toBeTruthy();
    expect(r.jueces?.["p:A"]?.mem.host?.[0]?.ep).toBe(s.ep);
  });
  it("cada jugadora contesta una vez por semana y cambia la simpatía del juez", () => {
    const e = engine(2);
    let s = enReto(e);
    s = { ...scoreWeek({ ...s, subs: { A: { reto: 10, walk: 10, final: 10 } } } as RoomState, e), phase: "resultados" } as RoomState;
    const c = (s.crit || []).find((x) => x.key === "p:A")!;
    const t = applyOp(s, "A", { t: "replica", r: "agradecer" }, 10, e);
    expect(t.replicas?.["p:A"]?.j).toBe(c.rep);
    expect(typeof t.jueces?.["p:A"]?.sim[c.rep!]).toBe("number");
    expect(applyOp(t, "A", { t: "replica", r: "chispa" }, 10, e)).toBe(t);
    expect(applyOp({ ...s, phase: "untucked" } as RoomState, "A", { t: "replica", r: "agradecer" }, 10, e).replicas).toBeUndefined();
    expect(applyOp(s, "A", { t: "replica", r: "insultar" }, 10, e)).toBe(s);
  });
  it("con IA, la anfitriona trae lo que escriben los jueces (una vez) y la reacción a cada réplica", () => {
    const e = engine(3);
    let s = enReto(e);
    s = { ...s, players: [...s.players, { id: "B", name: "Bea", queen: "q2", joined: 2, alive: true }] } as RoomState;
    s = { ...scoreWeek({ ...s, subs: { A: { reto: 10, walk: 10, final: 10 } } } as RoomState, e), phase: "resultados" } as RoomState;
    const items = [{ key: "p:A", lines: [["Supremme", "Hoy no, cariño."], ["Ana Locking", "Sin acabados."], ["Hacker", "x"]] as [string, string][], mem: [{ j: "judge", t: "Sin acabados.", consejo: "Cuida los acabados" }] }];
    expect(applyOp(s, "B", { t: "juecesia", ep: s.ep, items }, 10, e)).toBe(s); // solo la anfitriona
    const t = applyOp(s, "A", { t: "juecesia", ep: s.ep, items }, 10, e);
    const mine = t.crit!.find((c) => c.key === "p:A")!;
    expect(mine.lines.slice(1)).toEqual([["Supremme", "Hoy no, cariño."], ["Ana Locking", "Sin acabados."]]);
    expect(t.jueces!["p:A"].mem.judge!.slice(-1)[0].consejo).toBe("Cuida los acabados");
    expect(t.critIA).toBe(s.ep);
    expect(applyOp(t, "A", { t: "juecesia", ep: s.ep, items }, 10, e)).toBe(t);
    const u = applyOp(t, "A", { t: "replica", r: "agradecer" }, 10, e);
    const w = applyOp(u, "A", { t: "repia", key: "p:A", text: "Bien dicho, reina." }, 10, e);
    expect(w.replicas!["p:A"].t).toBe("Bien dicho, reina.");
    expect(applyOp(w, "A", { t: "repia", key: "p:A", text: "Otra" }, 10, e)).toBe(w);
  });
});
