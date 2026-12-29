import { describe, it, expect } from "vitest";
import { INVITADAS, tocaInvitada, efectoInvitada, criticasInvitada, resumenInvitada, invitadaPorId } from "../src/core/invitadas";
import { makeRng } from "../src/core/rng";
import { existsSync } from "node:fs";

const TIPOS = ["snatch", "diseno", "roast", "rusical", "actuacion", "equipos", "impro", "publicidad", "talkshow", "branding"];
describe("juezas invitadas (#52)", () => {
  it("vienen entre 1 y 4 veces, sin repetir, nunca en el estreno ni dos semanas seguidas", () => {
    let total = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = makeRng(seed * 131), usadas: { ep: number; id: string }[] = [], T = TIPOS.slice().sort(() => rnd() - 0.5);
      T.slice(0, 9).forEach((tipo, i) => { const id = tocaInvitada({ ep: i + 1, tipo, pasarela: tipo !== "diseno", usadas, rnd }); if (id) usadas.push({ ep: i + 1, id }); });
      total += usadas.length;
      expect(usadas.length).toBeLessThanOrEqual(4);
      expect(new Set(usadas.map((u) => u.id)).size).toBe(usadas.length);
      usadas.forEach((u, i) => { expect(u.ep).toBeGreaterThan(1); if (i) expect(u.ep - usadas[i - 1].ep).toBeGreaterThan(1); });
    }
    expect(total / 300).toBeGreaterThan(2.5);
  });
  it("no viene en la Lalaparuza, y Greta solo si hay pasarela", () => {
    for (let i = 1; i < 200; i++) {
      expect(tocaInvitada({ ep: 3, tipo: "lalaparuza", pasarela: false, usadas: [], rnd: makeRng(i) })).toBeNull();
      expect(tocaInvitada({ ep: 3, tipo: "diseno", pasarela: false, usadas: [], rnd: makeRng(i) })).not.toBe("greta");
    }
  });
  it("mueve la nota como mucho 4 puntos, también yendo a por todas", () => {
    for (let n = 0; n <= 100; n++) for (const f of [0.5, 1, 1.5]) expect(Math.abs(efectoInvitada(n, f))).toBeLessThanOrEqual(4);
    expect(efectoInvitada(95)).toBe(4); expect(efectoInvitada(62)).toBe(0); expect(efectoInvitada(20)).toBe(-4);
    expect(efectoInvitada(78, 1.5)).toBeGreaterThan(efectoInvitada(78)); expect(efectoInvitada(46, 1.5)).toBeLessThan(efectoInvitada(46));
  });
  it("cada una dice su frase con el nombre puesto, sin repetirse entre las del mismo nivel, y tiene retrato", () => {
    INVITADAS.forEach((inv) => {
      [...inv.top, ...inv.mid, ...inv.low].forEach((t) => { expect(t).toContain("{n}"); expect(t).not.toContain("—"); });
      const L = ["a", "b", "c"].map((key) => ({ key, nombre: key.toUpperCase(), ef: 3 })), C = criticasInvitada(inv, L, 5);
      expect(new Set(Object.values(C).map((t) => t.replace(/\b[ABC]\b/g, ""))).size).toBe(3);
      Object.values(C).forEach((t) => expect(t).not.toContain("{n}"));
      // Una semana entera de notas medias (seis reinas) tampoco repite frase
      const M = ["a", "b", "c", "d", "e", "f"].map((key) => ({ key, nombre: "Pepa", ef: 0 }));
      expect(new Set(Object.values(criticasInvitada(inv, M, 9))).size).toBe(6);
      expect(existsSync(`public/images/invitadas/${inv.id}.svg`)).toBe(true);
      expect(invitadaPorId(inv.id)).toBe(inv);
    });
    expect(resumenInvitada([{ nombre: "Pepa", ef: 3 }, { nombre: "Juana", ef: -2 }, { nombre: "Lola", ef: 0 }])).toBe("+3 Pepa, -2 Juana");
  });
});
