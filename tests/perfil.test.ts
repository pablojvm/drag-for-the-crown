import { describe, it, expect } from "vitest";
import { perfil as PF } from "../src/core";
import { readFileSync } from "node:fs";
import { ARMARIO } from "../src/core/armario";
import { QATTRS } from "../src/core/reinas";
import { newRoom } from "../src/mp/model";
import { applyOp, cleanDrag } from "../src/mp/ops";
import { coreEngine } from "../src/mp/engine-core";

const H = (v: number) => Object.fromEntries(QATTRS.map((k) => [k, v])) as any;

describe("perfiles: tu drag", () => {
  it("el reparto inicial son 30 puntos, de 1 a 5 cada una", () => {
    const h = PF.repartoBase();
    expect(PF.repartoValido(h).ok).toBe(true);
    expect(PF.repartoValido({ ...h, canto: 6, baile: 0 } as any).ok).toBe(false);
    expect(PF.repartoValido(H(3)).ok).toBe(true); // justo 30
    expect(PF.repartoValido({ ...H(3), canto: 4 }).ok).toBe(false); // 31 
  });
  it("sube jugando: lo del reto si queda arriba, el lipsync si lo gana, y con tope 10", () => {
    const r = PF.crecer(H(2), { etiqueta: "WIN", attrsReto: ["comedia", "carisma"] });
    expect(r.subidas.sort()).toEqual(["carisma", "comedia"]);
    expect(PF.crecer(H(2), { etiqueta: "SAFE", attrsReto: ["comedia"] }).subidas).toEqual([]);
    expect(PF.crecer(H(2), { lipsyncGanado: true }).h.lipsync).toBe(3);
    expect(PF.crecer(H(10), { etiqueta: "WIN", attrsReto: ["moda"] }).subidas).toEqual([]);
  });
  it("el nombre tiene que ser original (no vale el de una reina de verdad)", () => {
    expect(PF.nombreDragValido("Paca Garla").ok).toBe(true);
    expect(PF.nombreDragValido("Carmen Farala").ok).toBe(false);
    expect(PF.usuarioValido("pablojvm")).toBe(true);
    expect(PF.usuarioValido("Pa")).toBe(false);
  });
  it("el usuario es el mismo nombre de drag, escrito para buscarlo", () => {
    expect(PF.usuarioDe("  Paca   Gárla ")).toBe("paca_garla");
    expect(PF.usuarioValido(PF.usuarioDe("Señora Ñ"))).toBe(true);
    expect(PF.usuarioValido(PF.usuarioDe("¡Oh!"))).toBe(false);
  });
  it("siempre va vestida: lo que no ha elegido sale de su modelo", () => {
    expect(PF.ropaDe({ modelo: 1, ropa: { peluca: "platino", piel: "99" } })).toEqual({ look: "lentejuela-roja", peluca: "platino", zapatos: "", acc: "", piel: 5 });
    expect(PF.ropaDe({}).look).toBe("sirena-azul");
  });
  it("las prendas de serie existen y tienen su recorte", () => {
    const D = JSON.parse(readFileSync("public/images/muneca/datos.json", "utf8"));
    PF.MODELOS.forEach((m) => { expect(D.pelo[m.peluca]).toBeTruthy(); expect(D.look[m.look]).toBeTruthy(); });
    ARMARIO.look.forEach((x) => expect(D.look[x.id], x.id).toBeTruthy());
    ARMARIO.peluca.forEach((x) => expect(D.pelo[x.id], x.id).toBeTruthy());
  });
  it("el track record resumido conserva resultados y colores", () => {
    const c = (t: string, k: string) => ({ t, c: k });
    const m = PF.resumeTrack({ epNames: ["Talento", "Snatch", "Ball"], rows: [{ key: "me", name: "Paca", place: "1º", ppe: "4.50", cells: [c("WIN", "t-win"), c("WIN", "t-win t-blocked"), c("GANADORA", "t-win")] }, { key: "inti", name: "Inti", place: "8º", ppe: "0.00", out: true, cells: [c("", "t-none"), c("ELIM", "t-elim"), c("", "t-gone")] }] });
    expect(m.r[0].t).toBe("WIN|WIN*|GANADORA");
    expect(PF.celdasTrack(m.r[0]).map((x) => x.c)).toEqual(["t-win", "t-win t-blocked", "t-win"]);
    expect(PF.celdasTrack(m.r[1]).map((x) => x.c)).toEqual(["t-none", "t-elim", "t-gone"]);
  });
  it("premio de rival: por retos ganados y corona, con tope", () => {
    expect(PF.premioRival(["SAFE", "WIN"])).toBe(PF.PREMIO_WIN);
    expect(PF.premioRival(["WIN", "WINNER"])).toBe(PF.PREMIO_WIN + PF.PREMIO_CORONA);
    expect(PF.premioRival(Array(30).fill("WIN"))).toBeLessThanOrEqual(5000);
  });
  it("en el juego empieza algo por debajo de las reinas y llega a su nivel", () => {
    const sum = (a: Record<string, number>) => Object.values(a).reduce((x, y) => x + y, 0);
    expect(sum(PF.atributosJuego(H(3)))).toBeLessThan(67); // la media de las reinas
    expect(sum(PF.atributosJuego(H(10)))).toBe(100);
  });
});

describe("perfiles en el multijugador", () => {
  const info = { name: "Paca Garla", h: H(4), color: "#7b3fc4", modelo: 2, frase: "Hola" };
  const base = () => newRoom("ABCDE", { id: "A", name: "Ana", queen: null, joined: 1, alive: false }, "custom", "rapido");
  it("una drag entra en la sala personalizada y se puede elegir", () => {
    let s = applyOp(base(), "A", { t: "drag", id: "perfil-pablojvm", info, mia: true }, 1, {} as any);
    expect(s.drags?.["perfil-pablojvm"]?.name).toBe("Paca Garla");
    s = applyOp(s, "A", { t: "pick", queen: "perfil-pablojvm" }, 2, {} as any);
    expect(s.players[0].queen).toBe("perfil-pablojvm");
  });
  it("una drag de rival (o la de otra jugadora) no la coge nadie", () => {
    let s = { ...base(), players: [...base().players, { id: "B", name: "Bea", queen: null, joined: 2, alive: false }] };
    s = applyOp(s, "A", { t: "drag", id: "perfil-bea", info }, 1, {} as any);
    expect(applyOp(s, "B", { t: "pick", queen: "perfil-bea" }, 2, {} as any).players[1].queen).toBe(null);
    s = applyOp(s, "A", { t: "drag", id: "perfil-ana", info, mia: true }, 3, {} as any);
    expect(applyOp(s, "B", { t: "drag", id: "perfil-ana", info: { ...info, name: "Otra" }, mia: true }, 4, {} as any).drags?.["perfil-ana"]?.name).toBe("Paca Garla");
    expect(applyOp(s, "B", { t: "pick", queen: "perfil-ana" }, 5, {} as any).players[1].queen).toBe(null);
  });
  it("no se elige una drag que no está en la sala, ni fuera de la personalizada", () => {
    expect(applyOp(base(), "A", { t: "pick", queen: "perfil-nadie" }, 1, {} as any).players[0].queen).toBe(null);
    const real = newRoom("ABCDE", { id: "A", name: "Ana", queen: null, joined: 1, alive: false }, "es1", "rapido");
    expect(applyOp(real, "A", { t: "drag", id: "perfil-pablojvm", info }, 1, {} as any).drags).toBeUndefined();
  });
  it("limpia lo que llega (habilidades de 1 a 10, nada de etiquetas)", () => {
    const d = cleanDrag({ name: "<b>Pa</b>", h: { canto: 99, baile: -3 }, color: "rojo", modelo: 99, ropa: { look: "lk-pizza", acc: "<x>", otra: "a" } })!;
    expect(d.ropa).toEqual({ look: "lk-pizza" });
    expect(d.name).toBe("bPa/b");
    expect(d.h.canto).toBe(10);
    expect(d.h.baile).toBe(1);
    expect(d.color).toBe("#e0458f");
    expect(d.modelo).toBe(31);
    expect(cleanDrag({ name: "x", h: {} })).toBe(null);
  });
  it("el motor juega a la drag con sus habilidades y su nombre", () => {
    let flojas = 0, fuertes = 0;
    const e1 = coreEngine(() => ({ drags: { "perfil-a": { ...info, h: H(1) } } }), () => 0.5);
    const e2 = coreEngine(() => ({ drags: { "perfil-a": { ...info, h: H(10) } } }), () => 0.5);
    for (let i = 0; i < 5; i++) { flojas += e1.rivalScore("perfil-a", "snatch"); fuertes += e2.rivalScore("perfil-a", "snatch"); }
    expect(fuertes).toBeGreaterThan(flojas);
    expect(e1.queenName("perfil-a")).toBe("Paca Garla");
  });
});
