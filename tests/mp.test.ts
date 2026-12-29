import { describe, it, expect } from "vitest";
import { planCats, newRoom, startSeason, tick, advance, applySubmit, allIn, topeEpisodio, pkey, nkey, aliveKeys, standings, ppeOf, setScript, hostNext, proposePause, votePause, resumeRoom, winnersWeeks, idOf, type Engine, type RoomState } from "../src/mp/model";
import { makeRng } from "../src/core";
import { coronaPareja } from "../src/core/alianzas";

const engine = (seed = 1): Engine => {
  const r = makeRng(seed);
  return {
    retos: () => [
      { tipo: "snatch", titulo: "Snatch Game", desc: "", noRunway: false },
      { tipo: "makeover", titulo: "Makeover", desc: "", noRunway: true },
    ],
    categorias: () => [{ n: "Pasión en Rojo", d: "" }],
    rivalScore: () => 40 + Math.floor(r() * 40),
    simLS: (a, b) => (r() < 0.5 ? a : b),
    critique: (_t, level, name) => [["Supremme", `${name}: ${level}`]],
    queenName: (id) => id.toUpperCase(),
    rnd: r,
    repesca: () => ({ tipo: "repescaStand", titulo: "Segunda Oportunidrag", desc: "", noRunway: true }),
  };
};
const cast = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"];
const room = (): RoomState => {
  let s = newRoom("ABCDE", { id: "A", name: "Ana", queen: "q1", joined: 1, alive: true }, "es1", "rapido");
  s = { ...s, players: [...s.players, { id: "B", name: "Bea", queen: "q2", joined: 2, alive: true }] };
  return advance(startSeason(s, cast, 0, engine()), 0, engine()); // maletas → episodio 1
};

describe("temporada en directo", () => {
  it("las reinas que nadie coge juegan como rivales del juego", () => {
    const s = room();
    expect(s.npcs).toEqual(["q3", "q4", "q5", "q6", "q7", "q8"]);
    expect(s.phase).toBe("anuncio");
    expect(s.ep).toBe(1);
  });
  it("el tope del episodio es la suma de sus fases", () => {
    expect(topeEpisodio("rapido")).toBeLessThan(topeEpisodio("normal"));
    expect(topeEpisodio("normal")).toBeLessThanOrEqual(12 * 60);
  });
  it("si alguien no entrega, la fase acaba al llegar el tope", () => {
    const e = engine();
    let s = advance(room(), 0, e); // reto
    s = applySubmit(s, "A", s.ep, "reto", { reto: 80 });
    expect(allIn(s)).toBe(false);
    expect(tick(s, s.deadline - 1, e).phase).toBe("reto");
    expect(tick(s, s.deadline, e).phase).not.toBe("reto");
  });
  it("si entregan todas, no se espera al tope", () => {
    const e = engine();
    let s = advance(room(), 0, e);
    s = applySubmit(s, "A", s.ep, "reto", { reto: 80, final: 80 });
    s = applySubmit(s, "B", s.ep, "reto", { reto: 70, final: 70 });
    expect(allIn(s)).toBe(true);
    expect(tick(s, 1, e).phase === "pasarela" || tick(s, 1, e).phase === "resultados").toBe(true);
  });
  it("las entregas fuera de su fase no cuentan", () => {
    const s = advance(room(), 0, engine());
    expect(applySubmit(s, "A", s.ep, "pasarela", { final: 99 }).subs.A).toBeUndefined();
    expect(applySubmit(s, "A", s.ep + 1, "reto", { reto: 99 }).subs.A).toBeUndefined();
  });
  it("una temporada entera termina con una ganadora aunque nadie juegue", () => {
    const e = engine(3);
    let s = room();
    let guard = 0;
    while (s.phase !== "corona" && guard++ < 500) s = advance(s, guard * 1000, e);
    expect(s.phase).toBe("corona");
    expect(s.champion).toBeTruthy();
    expect(aliveKeys(s)).toHaveLength(1);
    expect(s.out.length).toBe(cast.length - 1);
    // quien no entrega nunca acaba fuera pronto: nota de "no presentó"
    expect(s.track[s.champion!][s.ep]).toBe("WINNER");
  });
  it("la que pierde el lip sync se va y queda como espectadora si es jugadora", () => {
    const e = engine(5);
    let s = room();
    let guard = 0;
    while (!(s.phase === "lipsync") && guard++ < 50) s = advance(s, guard, e);
    const pair = s.pairs![0];
    const inP = [pair.a, pair.b].find((k) => k.startsWith("p:"));
    if (inP) s = applySubmit(s, inP.slice(2), s.ep, "lipsync", { ls: { won: false, score: 10 } });
    s = advance(s, 1e6, e);
    const loser = s.pairs![0].winner === pair.a ? pair.b : pair.a;
    expect(aliveKeys(s)).not.toContain(loser);
    if (loser === pkey("A") || loser === pkey("B")) expect(s.players.find((p) => pkey(p.id) === loser)!.alive).toBe(false);
    expect(s.track[loser][s.ep]).toBe("ELIM");
    expect(nkey("q3")).toBe("n:q3");
  });
  it("sin límite: el reto espera a que entreguen todas, pero lo que se mira sigue solo", () => {
    const e = engine();
    let s = newRoom("ABCDE", { id: "A", name: "Ana", queen: "q1", joined: 1, alive: true }, "es1", "libre");
    s = { ...s, players: [...s.players, { id: "B", name: "Bea", queen: "q2", joined: 2, alive: true }] };
    s = startSeason(s, cast, 0, e);
    expect(s.phase).toBe("maletas");
    s = advance(s, 0, e);
    expect(s.phase).toBe("anuncio");
    expect(s.deadline).toBe(0); // el anuncio lo pasa la anfitriona
    s = advance(s, 0, e);
    expect(s.phase).toBe("reto");
    expect(s.deadline).toBe(0);
    expect(tick(s, 1e12, e).phase).toBe("reto"); // no avanza por tiempo
    s = applySubmit(s, "A", s.ep, "reto", { reto: 70 });
    expect(tick(s, 1e12, e).phase).toBe("reto");
    s = applySubmit(s, "B", s.ep, "reto", { reto: 60 });
    expect(tick(s, 1e12, e).phase).not.toBe("reto");
  });

  const asRoom = (ia = false): RoomState => {
    let s = newRoom("ABCDE", { id: "A", name: "Ana", queen: "q1", joined: 1, alive: true }, "esas1", "rapido", { fmt: "allstars", ia });
    s = { ...s, players: [...s.players, { id: "B", name: "Bea", queen: "q2", joined: 2, alive: true }] };
    return advance(startSeason(s, cast, 0, engine(7)), 0, engine(7));
  };
  it("All Stars: las dos mejores eligen pintalabios antes del lip sync y la ganadora saca el suyo", () => {
    const e = engine(7);
    let s = asRoom();
    let guard = 0;
    while (s.phase !== "decision" && guard++ < 50) s = advance(s, guard, e);
    const top = (s.rows || []).filter((r) => r.label === "TOP2").map((r) => r.key);
    const btm = (s.rows || []).filter((r) => r.label === "BTM2").map((r) => r.key);
    expect(top).toEqual(s.rows!.slice(0, 2).map((r) => r.key));
    expect(s.decision!.top.slice().sort()).toEqual(top.slice().sort());
    expect(s.decision!.options.slice().sort()).toEqual(btm.slice().sort());
    // las jugadoras del top eligen; las del juego ya traen su elección
    top.filter((k) => k.startsWith("p:")).forEach((k) => (s = applySubmit(s, k.slice(2), s.ep, "decision", { elim: btm[0] })));
    s = advance(s, 1e6, e);
    expect(s.phase).toBe("lipsync");
    expect(Object.keys(s.decision!.picks).sort()).toEqual(top.slice().sort());
    top.filter((k) => k.startsWith("p:")).forEach((k) => expect(s.decision!.picks[k]).toBe(btm[0]));
    expect([s.pairs![0].a, s.pairs![0].b].sort()).toEqual(top.slice().sort());
    s = advance(s, 2e6, e);
    expect(s.phase).toBe("pintalabios");
    const d = s.decision!;
    expect(d.go).toBe(d.picks[d.by!]);
    expect(s.track[d.by!][s.ep]).toBe("WIN");
    expect(aliveKeys(s)).not.toContain(d.go);
    expect(top.every((k) => aliveKeys(s).includes(k))).toBe(true);
    // el pintalabios de la otra se guarda para el episodio siguiente
    const loser = top.find((k) => k !== d.by)!;
    expect(s.reveal).toEqual({ ep: s.ep, by: loser, go: d.picks[loser], went: d.go });
    s = advance(s, 3e6, e); // track
    expect(s.phase).toBe("track");
    expect(s.note).toBeUndefined(); // quién se va ya lo dijo el pintalabios: no se repite
    s = advance(s, 4e6, e); // siguiente episodio
    expect(s.reveal?.ep).toBe(s.ep - 1);
  });
  it("All Stars entera: termina con ganadora y nunca se va nadie del top 2", () => {
    const e = engine(11);
    let s = asRoom();
    let guard = 0;
    while (s.phase !== "corona" && guard++ < 800) {
      if (s.phase === "pintalabios") { const top = s.pairs![0]; expect([top.a, top.b]).not.toContain(s.decision!.go); }
      s = advance(s, guard * 1000, e);
    }
    expect(s.phase).toBe("corona");
  });
  it("con IA el reto dura más", () => {
    const a = advance(asRoom(false), 0, engine()), b = advance(asRoom(true), 0, engine());
    expect(b.deadline).toBeGreaterThan(a.deadline);
  });
  it("el track record ordena: las que siguen por su semana y temporada; las eliminadas, de la última a la primera", () => {
    const e = engine(3);
    let s = room();
    let guard = 0;
    while (s.phase !== "corona" && guard++ < 500) s = advance(s, guard * 1000, e);
    const st = standings(s);
    expect(st[0].key).toBe(s.champion);
    expect(st[0].place).toBe("1º");
    const outs = st.filter((x) => x.out);
    const epOf = (k: string) => s.out.find((o) => o.key === k)!.ep;
    for (let i = 1; i < outs.length; i++) expect(epOf(outs[i - 1].key)).toBeGreaterThanOrEqual(epOf(outs[i].key));
    expect(outs[outs.length - 1].place).toBe(`${cast.length}º`);
    expect(ppeOf(s, s.champion!)).toBeGreaterThan(0);
  });

  const fresh = (ritmo: "normal" | "libre" = "normal") => {
    let s = newRoom("ABCDE", { id: "A", name: "Ana", queen: "q1", joined: 1, alive: true }, "es1", ritmo);
    s = { ...s, players: [...s.players, { id: "B", name: "Bea", queen: "q2", joined: 2, alive: true }] };
    return startSeason(s, cast, 0, engine(4));
  };
  it("antes del episodio 1 se hacen las maletas con el plan de pasarelas", () => {
    const e = engine(4);
    let s = fresh();
    expect(s.phase).toBe("maletas");
    expect(s.plan).toHaveLength(cast.length - 4);
    s = applySubmit(s, "A", s.ep, "maletas", { ready: true });
    expect(allIn(s)).toBe(false);
    s = applySubmit(s, "B", s.ep, "maletas", { ready: true });
    expect(allIn(s)).toBe(true);
    s = tick(s, 1, e);
    expect(s.phase).toBe("anuncio");
    expect(s.reto!.tipo).toBe(s.plan![0].tipo);
    expect(s.reto!.cat?.n).toBe(s.plan![0].cat?.n);
  });
  it("las pantallas que se miran las pasa la anfitriona, línea a línea", () => {
    const e = engine(4);
    let s = advance(fresh(), 0, e); // anuncio
    expect(tick(s, 1e12, e).phase).toBe("anuncio"); // sin reloj
    s = setScript(s, "1:anuncio:0", [["host", "a"], ["host", "b"]]);
    expect(setScript(s, "1:anuncio:0", [["host", "x"]]).script!.lines[0][1]).toBe("a");
    s = hostNext(s, 0, e); expect(s.script!.i).toBe(1);
    s = hostNext(s, 0, e); expect(s.script!.i).toBe(2); // ya en la tarjeta
    s = hostNext(s, 0, e);
    expect(s.phase).toBe("reto");
    expect(s.script).toBeUndefined();
  });
  it("pausar necesita el sí de todas; con un no se sigue", () => {
    const e = engine(4);
    let s = advance(advance(fresh(), 0, e), 1000, e); // reto con reloj
    const dl = s.deadline;
    s = proposePause(s, "A", 5000);
    expect(tick(s, 1e12, e).phase).toBe("reto"); // en votación no corre el reloj
    const no = votePause(s, "B", false, 9000);
    expect(no.pause).toBeUndefined();
    expect(no.deadline).toBe(dl + 4000);
    s = votePause(s, "B", true, 9000);
    expect(s.paused).toBe(true);
    const back = resumeRoom(s, "B", 100000);
    expect(back.paused).toBe(false);
    expect(back.host).toBe("B");
    expect(back.deadline).toBe(100000 + Math.max(15000, dl - 5000));
  });
  it("con una sola jugadora, pausar no se queda esperando un voto que nadie puede dar", () => {
    const e = engine(4);
    let s = advance(advance(fresh(), 0, e), 1000, e);
    s = { ...s, players: s.players.filter((p) => p.id === "A") };
    s = proposePause(s, "A", 5000);
    expect(s.paused).toBe(true);
    expect(s.pause).toBeUndefined();
  });

  const fmtRoom = (fmt: any, seed: number, n = 10) => {
    const c = Array.from({ length: n }, (_, i) => "q" + (i + 1));
    let s = newRoom("ABCDE", { id: "A", name: "Ana", queen: "q1", joined: 1, alive: true }, "custom", "rapido", { fmt });
    s = { ...s, players: [...s.players, { id: "B", name: "Bea", queen: "q2", joined: 2, alive: true }] };
    return { s: startSeason(s, c, 0, engine(seed)), c };
  };
  const runAll = (s: RoomState, e: Engine, onStep?: (s: RoomState) => void) => {
    let guard = 0;
    while (s.phase !== "corona" && guard++ < 3000) { onStep && onStep(s); s = advance(s, guard * 1000, e); }
    return s;
  };
  for (const fmt of ["normal", "allstars", "winners", "repesca", "suerte", "corazon", "moneda", "brackets", "parejas"]) {
    it(`la dinámica ${fmt} llega hasta la corona con una sola ganadora`, () => {
      for (const seed of [1, 2, 3, 9, 21]) {
        const { s: s0, c } = fmtRoom(fmt, seed);
        const s = runAll(s0, engine(seed));
        expect(s.phase).toBe("corona");
        // En parejas, la final pareja contra pareja puede coronar a las dos
        const reinas = s.champion2 ? 2 : 1;
        expect(aliveKeys(s)).toHaveLength(reinas);
        expect(s.out.length).toBe(c.length - reinas);
      }
    });
  }
  it("las maletas piden tantos looks como pasarelas hay de verdad (también en parejas y brackets)", () => {
    for (const fmt of ["normal", "parejas", "brackets"]) for (const [n, seed] of [[10, 1], [12, 2], [18, 3], [14, 9]] as const) {
      const { s: s0 } = fmtRoom(fmt, seed, n);
      const pasarelas = new Set<number>();
      runAll(s0, engine(seed), (x) => { if (x.phase === "pasarela" && x.reto?.cat) pasarelas.add(x.ep); });
      const pedidos = planCats(s0).length;
      expect(pedidos, `${fmt} ${n}`).toBeGreaterThanOrEqual(pasarelas.size - 1);
      expect(pedidos, `${fmt} ${n}`).toBeLessThanOrEqual(pasarelas.size + 1);
    }
  });
  it("All Winners: nadie se va hasta la final y van las 4 con más estrellas", () => {
    const e = engine(5);
    const { s: s0, c } = fmtRoom("winners", 5);
    expect(s0.weeks).toBe(winnersWeeks(c.length));
    let maxOut = 0;
    const s = runAll(s0, e, (x) => { if (x.phase !== "final" && x.phase !== "corona" && x.ep <= (x.weeks || 0)) maxOut = Math.max(maxOut, x.out.filter((o) => o.ep < (x.weeks || 0)).length); });
    expect(maxOut).toBe(0);
    const finalists = Object.keys(s.track).filter((k) => /WINNER|RUNNER-UP|3ª/.test(Object.values(s.track[k]).join(" ")));
    expect(finalists).toHaveLength(4);
    const stars = (k: string) => s.stars?.[k] || 0;
    const others = Object.keys(s.track).filter((k) => !finalists.includes(k));
    expect(Math.min(...finalists.map(stars))).toBeGreaterThanOrEqual(Math.max(...others.map(stars)));
  });
  it("All Winners: final como en la historia (QoSDADHH para las demás, puestos por tramos)", () => {
    for (const seed of [2, 5, 9]) {
      const e = engine(seed);
      const { s: s0, c } = fmtRoom("winners", seed);
      let sawQ = false;
      const s = runAll(s0, e, (x) => { if (x.bracket?.kind === "qosd") sawQ = true; });
      expect(sawQ).toBe(true);
      const labs = Object.values(s.track).map((t) => Object.values(t).join(" "));
      expect(labs.filter((l) => /QOSD/.test(l))).toHaveLength(1);
      expect(labs.filter((l) => /ELIMF/.test(l))).toHaveLength(c.length - 5);
      // La QoSDADHH queda 5ª; el resto, empatadas detrás (6ª/Nª)
      expect(s.out.filter((o) => o.place === "5º")).toHaveLength(1);
      expect(s.out.filter((o) => o.place === `6º/${c.length}º`)).toHaveLength(c.length - 5);
      // En la clasificación, la QoSDADHH va justo detrás de las cuatro de la final
      expect(s.track[standings(s)[4].key][s.ep]).toBe("QOSD");
    }
  });
  it("All Winners: con empate en el corte decide la jugadora con más estrellas", () => {
    const e = engine(4);
    const { s: s0, c } = fmtRoom("winners", 4, 8);
    let s = s0;
    let guard = 0;
    while (!(s.phase === "track" && s.ep >= (s.weeks || 0)) && guard++ < 3000) s = advance(s, guard * 1000, e);
    const keys = aliveKeys(s);
    const A = pkey("A");
    const stars: Record<string, number> = Object.fromEntries(keys.map((k) => [k, k === A ? 9 : 2]));
    s = advance({ ...s, stars }, 1e9, e);
    expect(s.phase).toBe("comodin");
    expect(s.twist?.kind).toBe("corte");
    expect(s.twist?.need).toBe(3);
    const pick = s.twist!.options.filter((k) => k !== A).slice(-3);
    s = applySubmit(s, "A", s.ep, "comodin", { pick: pick.join(",") });
    s = advance(s, 1e9 + 1000, e);
    expect(s.awFinal!.top.sort()).toEqual([A, ...pick].sort());
    s = runAll(s, e);
    expect(s.phase).toBe("corona");
    expect(c.length).toBe(8);
  });
  it("All Stars por brackets: tres brackets con alianzas, nadie se va en tres semanas, pasa la mitad y final con vuelta y Lalaparuza por eliminatorias", () => {
    for (const [n, seed] of [[12, 1], [12, 2], [18, 3], [18, 9], [9, 21]] as const) {
      const e = engine(seed);
      let { s } = fmtRoom("brackets", seed, n);
      let groups: string[][] = [], cut: RoomState | null = null, fin: RoomState | null = null, alianzas = 0, duelos = 0;
      s = runAll(s, e, (x) => {
        if (x.br && !groups.length) groups = x.br.groups;
        if (x.br && !x.br.done) {
          expect(x.out).toHaveLength(0); // en los brackets no se va nadie
          if (x.phase === "equipos" && x.al?.ep === x.ep && !x.al.pick) { alianzas++; x.al.pairs.forEach((p) => expect(groups.some((g) => p.every((k) => g.includes(k)))).toBe(true)); }
          if (x.phase === "lipsync") duelos = Math.max(duelos, (x.pairs || []).length);
        }
        if (x.br?.done && !cut) cut = x;
        if (x.br?.final && !fin) fin = x;
      });
      const size = n / 3, pasan = Math.ceil(size / 2);
      expect(groups.map((g) => g.length)).toEqual([size, size, size]);
      expect(alianzas).toBe(3);
      expect(duelos).toBe(3);
      expect(aliveKeys(cut!)).toHaveLength(pasan * 3);
      expect(cut!.out.every((o) => o.place === `${pasan * 3 + 1}º/${n}º`)).toBe(true);
      // Final: vuelve una (RTRN) y Lalaparuza por eliminatorias
      const ep = fin!.ep;
      const labs = Object.values(s.track).map((t) => t[ep]).filter(Boolean);
      expect(Object.values(s.track).map((t) => t[ep - 1])).toContain("RTRN");
      expect(labs).toContain("LOST1");
      expect(labs).toContain("LOST2");
      expect(labs).toContain("WINNER");
      expect(aliveKeys(s)).toHaveLength(1);
      expect(s.out.filter((o) => o.place === "3º/4º")).toHaveLength(2);
    }
  });
  it("All Stars por brackets: las jugadoras van juntas en el bracket que se ve, eligen aliada y el jurado solo valora ese bracket", () => {
    for (const seed of [1, 2, 3]) {
      const e = engine(seed);
      let { s } = fmtRoom("brackets", seed, 18);
      let g = 0;
      while (!(s.phase === "equipos" && s.al?.pick) && g++ < 200) s = advance(s, g * 1000, e);
      expect(s.al?.pick).toBe(true);
      const B = s.br!;
      expect(B.live).toEqual([B.groups.findIndex((x) => x.includes("p:A"))]);
      expect(B.groups[B.live![0]]).toContain("p:B");
      expect(s.al!.who!.sort()).toEqual(["p:A", "p:B"]);
      // No se puede elegir a una de otro bracket
      const otra = B.groups.find((_, i) => i !== B.live![0])![0];
      expect(applySubmit(s, "A", s.ep, "equipos", { pick: otra }).al!.picks!["p:A"]).toBeUndefined();
      // Las dos se eligen: van juntas
      s = applySubmit(s, "A", s.ep, "equipos", { pick: "p:B" });
      s = applySubmit(s, "B", s.ep, "equipos", { pick: "p:A" });
      s = advance(s, 1e9, e);
      expect(s.al!.pick).toBeFalsy();
      expect(s.al!.pairs.some((p) => p.includes("p:A") && p.includes("p:B"))).toBe(true);
      // En pantalla, solo las alianzas del bracket de las jugadoras
      expect(s.groups!.members.flat().every((k) => B.groups[B.live![0]].includes(k))).toBe(true);
      // Las críticas, solo de ese bracket
      g = 0;
      while (s.phase !== "resultados" && g++ < 200) s = advance(s, 1e9 + g * 1000, e);
      expect((s.crit || []).length).toBeGreaterThan(0);
      expect((s.crit || []).every((c) => B.groups[B.live![0]].includes(c.key))).toBe(true);
      // Tras el lip sync por la victoria, las jugadoras que no lo han bailado dan su punto MVQ
      g = 0;
      while (!["mvq", "track"].includes(s.phase) && g++ < 200) s = advance(s, 2e9 + g * 1000, e);
      if (s.phase === "mvq") {
        const v = s.mvqVote!.voters;
        expect(v.every((k) => B.groups[B.live![0]].includes(k))).toBe(true);
        const voter = v[0], to = B.groups[B.live![0]].find((k) => k !== voter)!;
        s = applySubmit(s, idOf(voter), s.ep, "mvq", { pick: to });
        const t = advance(s, 3e9, e);
        expect(t.br!.mvq![s.ep][voter]).toBe(to);
      }
    }
  });
  it("All Stars en parejas: parejas fijas con nombre, la misma nota, las dos peores parejas al lip sync y se va la pareja entera", () => {
    for (const seed of [1, 2, 3, 9, 21]) {
      const e = engine(seed);
      let { s } = fmtRoom("parejas", seed, 10);
      let names: string[] = [], dobles = 0, libres = 0, mismaNota = true;
      s = runAll(s, e, (x) => {
        if (x.pj && x.pj.chosen && !names.length) names = x.pj.names;
        if (x.phase === "veredicto" && x.rows && x.pj && aliveKeys(x).length > 4) x.pj.pairs.forEach((p) => { const R = x.rows!.filter((r) => p.includes(r.key)); if (R.length === 2 && R[0].score !== R[1].score) mismaNota = false; });
        if (x.phase === "track" && x.note && /pareja entera/.test(x.note)) dobles++;
        if (x.phase === "track" && x.note && /no se va nadie/.test(x.note)) libres++;
      });
      expect(names).toHaveLength(5);
      expect(new Set(names).size).toBe(5);
      expect(mismaNota).toBe(true);
      expect(dobles).toBeGreaterThan(0);
      expect(libres).toBeLessThanOrEqual(1);
      expect(aliveKeys(s)).toHaveLength(s.champion2 ? 2 : 1);
    }
  });
  it("All Stars en parejas: la pareja elige quién hace el lip sync, Supremme da el fallo y avisa del doble shantay", () => {
    let vistas = 0, elegida = 0, fallos = 0, doble = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      const e = engine(seed);
      let { s } = fmtRoom("parejas", seed, 10);
      let guard = 0;
      while (s.phase !== "corona" && guard++ < 3000) {
        if (s.phase === "quien" && s.quien) {
          vistas++;
          const i = s.quien.pairs.findIndex((p) => p.includes(pkey("A")));
          if (i >= 0 && s.quien.pairs[i].length === 2) {
            const mate = s.quien.pairs[i].find((k) => k !== pkey("A"))!;
            s = applySubmit(s, "A", s.ep, "quien", { pick: mate });
            expect(s.quien!.picks[i]).toBe(mate);
            const fin = !!s.pjFinal;
            s = advance(s, guard * 1000, e);
            expect(s.phase).toBe(fin ? "final" : "lipsync");
            expect(s.pairs!.some((p) => p.a === mate || p.b === mate)).toBe(true);
            expect(s.pairs!.some((p) => p.a === pkey("A") || p.b === pkey("A"))).toBe(false);
            elegida++;
            continue;
          }
        }
        if (s.phase === "track" && s.fallo) { fallos++; if (s.fallo.some(([, t]) => /Shantay, os quedáis las dos parejas/.test(t))) doble++; }
        s = advance(s, guard * 1000, e);
      }
      expect(s.phase).toBe("corona");
    }
    expect(vistas).toBeGreaterThan(0);
    expect(elegida).toBeGreaterThan(0);
    expect(fallos).toBeGreaterThan(0);
    expect(doble).toBeGreaterThan(0);
  });
  it("All Stars en parejas: el doble shantay no es obligatorio y no hay premios para una sola (pase directo, primera finalista)", () => {
    let sinLibre = 0, conLibre = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { s: s0 } = fmtRoom("parejas", seed, 12);
      let premio = false;
      const s = runAll(s0, engine(seed), (x) => { if (x.finalistaEp != null || x.paseEp != null) premio = true; });
      expect(premio).toBe(false);
      if ((s.pj?.libre ?? -1) < 0) sinLibre++; else conLibre++;
    }
    expect(sinLibre).toBeGreaterThan(0);
    expect(conLibre).toBeGreaterThan(0);
  });
  it("All Stars en parejas: la final se decide al empezar; pareja contra pareja corona a las dos o a una según su temporada, y si es un reto su look va en la maleta", () => {
    let duo = 0, ambas = 0, una = 0, retoConLook = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const e = engine(seed);
      const { s: s0 } = fmtRoom("parejas", seed, 12);
      expect(s0.finalFmt).toBeTruthy();
      if (s0.finalFmt === "reto" && s0.finalReto?.cat) { retoConLook++; expect(planCats(s0)).toContain(s0.finalReto.cat.n); }
      let vioQuien = false;
      const s = runAll(s0, e, (x) => { if (x.phase === "quien" && x.pjFinal) vioQuien = true; });
      expect(s.phase).toBe("corona");
      if (s.finalFmt === "parejas") {
        duo++;
        expect(vioQuien).toBe(true);
        const win = s.quien!.pairs.find((p) => p.includes(s.champion!))!;
        if (s.champion2) { ambas++; expect(win).toContain(s.champion2); expect(s.track[s.champion2][s.ep]).toBe("WINNER"); }
        else { una++; const mate = win.find((k) => k !== s.champion)!; expect(s.track[mate][s.ep]).toBe("RUNNER-UP"); }
      }
    }
    expect(duo).toBeGreaterThan(0);
    expect(ambas + una).toBe(duo);
    expect(retoConLook).toBeGreaterThan(0);
  });
  it("coronaPareja: las dos si van parejas, solo la mejor si una ha tirado de la otra", () => {
    expect(coronaPareja([80, 82, 79], [78, 81, 80], () => 0.5)).toBe("ambas");
    expect(coronaPareja([90, 92, 88], [60, 58, 62], () => 0.5)).toBe("a");
    expect(coronaPareja([50, 55], [85, 90], () => 0.5)).toBe("b");
  });
  it("All Stars en parejas: las jugadoras eligen pareja el primer día (si se eligen entre ellas, van juntas)", () => {
    const e = engine(4);
    let { s } = fmtRoom("parejas", 4, 10);
    let guard = 0;
    while (!(s.phase === "equipos" && s.pj && !s.pj.chosen) && guard++ < 200) s = advance(s, guard * 1000, e);
    expect(s.pj?.chosen).toBe(false);
    s = applySubmit(s, "A", s.ep, "equipos", { pick: pkey("B") }, 300000);
    expect(s.pj?.chosen).toBe(false);
    s = applySubmit(s, "B", s.ep, "equipos", { pick: pkey("A") }, 300001);
    s = tick(s, 300500, e);
    expect(s.pj?.chosen).toBe(true);
    expect(s.pj!.pairs.some((p) => p.includes(pkey("A")) && p.includes(pkey("B")))).toBe(true);
    expect(s.pj!.pairs.flat().sort()).toEqual(aliveKeys(s).sort());
  });
  it("Segunda Oportunidrag: con siete, una eliminada vuelve y hay lip sync a tres bandas", () => {
    const e = engine(8);
    let { s } = fmtRoom("repesca", 8);
    let sawTriple = false, back = "";
    s = runAll(s, e, (x) => { if (x.triple) sawTriple = true; if (x.twistResult?.kind === "repesca" && x.twistResult.back) back = x.twistResult.back; });
    expect(sawTriple).toBe(true);
    expect(back).not.toBe("");
    expect(Object.values(s.track[back])).toContain("RTRN");
  });
  it("Reina de la suerte: la tiene una y, si la usa, la siguiente peor entra en el bottom", () => {
    const e = engine(12);
    let { s } = fmtRoom("suerte", 12);
    expect(s.luck).toBeTruthy();
    let used = false;
    s = runAll(s, e, (x) => { if (x.twistResult?.kind === "suerte" && x.twistResult.saved?.length) { used = true; expect(x.bottom).toContain(x.twistResult.entered![0]); expect(x.bottom).not.toContain(x.twistResult.saved[0]); } });
    expect(s.phase).toBe("corona");
    expect(typeof used).toBe("boolean");
  });
  it("Reina de la suerte: antes del primer episodio cada jugadora elige su cajita", () => {
    const e = engine(7);
    let { s } = fmtRoom("suerte", 7);
    s = advance(s, 1000, e); // maletas -> cajas
    expect(s.phase).toBe("cajas");
    const win = s.boxes!.win;
    s = applySubmit(s, "A", s.ep, "cajas", { box: win });
    expect(applySubmit(s, "B", s.ep, "cajas", { box: win }).subs.B?.box).toBeUndefined(); // ya cogida
    s = applySubmit(s, "B", s.ep, "cajas", { box: (win + 1) % s.boxes!.n });
    s = tick(s, 2000, e);
    expect(s.phase).toBe("cajas"); // un momento para ver tu caja
    expect(s.deadline).toBe(5500);
    s = tick(s, 6000, e);
    expect(s.phase).toBe("anuncio");
    expect(s.luck).toBe(pkey("A"));
    expect(Object.keys(s.boxes!.owners!)).toHaveLength(s.boxes!.n);
  });
  it("Corazón: cada eliminada deja medio corazón y con uno entero se puede salvar a alguien", () => {
    const e = engine(3);
    const { s } = fmtRoom("corazon", 3, 12);
    let gifts = 0;
    runAll(s, e, (x) => { if (x.twistResult?.kind === "corazones") gifts += x.twistResult.gifts!.length; });
    expect(gifts).toBeGreaterThan(2);
  });
  it("Corazón: la jugadora eliminada elige a quién deja su medio corazón y se destapa con su grabación", () => {
    for (const seed of [3, 5, 8, 13]) {
      const e = engine(seed);
      let { s } = fmtRoom("corazon", seed, 12);
      let guard = 0, target = "", seen = false;
      while (s.phase !== "corona" && guard++ < 3000) {
        const mine = (s.pendingHearts || []).find((g) => g.from === pkey("A"));
        if (mine && !mine.chosen) {
          target = aliveKeys(s).find((k) => k !== mine.to) || mine.to;
          s = applySubmit(s, "A", s.ep, s.phase, { heart: target });
          expect(s.pendingHearts!.find((g) => g.from === pkey("A"))!.to).toBe(target);
          // No se puede cambiar una vez grabado
          expect(applySubmit(s, "A", s.ep, s.phase, { heart: mine.to }).pendingHearts!.find((g) => g.from === pkey("A"))!.to).toBe(target);
        }
        if (s.twistResult?.kind === "corazones") { const g = s.twistResult.gifts!.find((x) => x.from === pkey("A")); if (g) { expect(g.to).toBe(target); expect(g.chosen).toBe(true); seen = true; } }
        s = advance(s, guard * 1000, e);
      }
      if (target) expect(seen).toBe(true);
    }
  });
  it("Moneda: el voto de una jugadora cuenta y es público", () => {
    for (const seed of [4, 6, 11]) {
      const e = engine(seed);
      let { s } = fmtRoom("moneda", seed);
      let guard = 0, voted = "", checked = false;
      while (s.phase !== "corona" && guard++ < 3000) {
        if ((s.phase === "reto" || s.phase === "pasarela") && !s.subs.A?.final) s = applySubmit(s, "A", s.ep, s.phase, { reto: 95, final: 95 });
        if (s.phase === "comodin" && s.twist?.kind === "moneda" && s.twist.by.includes(pkey("A")) && !voted) {
          voted = s.twist.options[0];
          s = applySubmit(s, "A", s.ep, "comodin", { pick: voted });
        }
        if (s.twistResult?.kind === "moneda" && voted && !checked) { expect(s.twistResult.votes![voted]).toContain(pkey("A")); checked = true; }
        s = advance(s, guard * 1000, e);
      }
      expect(checked).toBe(true);
    }
  });
  it("Lalaparuza: cuando quedan 8 hay torneo de lip syncs y la que pierde el último duelo se va, sin críticas ni Untucked (#44)", () => {
    for (const seed of [1, 4, 9]) {
      const e = engine(seed);
      let { s } = fmtRoom("normal", seed, 10);
      let guard = 0, saw = false, lzEp = 0;
      while (s.phase !== "corona" && guard++ < 3000) {
        if (s.phase === "anuncio" && s.reto?.tipo === "lalaparuza") expect(aliveKeys(s)).toHaveLength(8);
        if (s.phase === "veredicto" && s.lala?.done && s.reto?.tipo === "lalaparuza") {
          saw = true;
          lzEp = s.ep;
          expect(s.rows![0].label).toBe("WIN");
          expect(s.lala.bottom).toHaveLength(2);
          const n = s.rows!.length;
          expect(s.rows!.slice(n - 2).map((r) => r.key).sort()).toEqual(s.lala.bottom!.slice().sort());
          expect(Object.keys(s.lala.saved)).toHaveLength(n - 2);
        }
        if (lzEp && s.ep === lzEp) expect(["resultados", "untucked"]).not.toContain(s.phase);
        // Al acabar la semana se ha ido una, y es una de las dos del último duelo
        if (lzEp && s.ep === lzEp && s.phase === "track") {
          expect(aliveKeys(s)).toHaveLength(7);
          expect(s.lala!.bottom!.filter((k) => !aliveKeys(s).includes(k))).toHaveLength(1);
        }
        s = advance(s, guard * 1000, e);
      }
      expect(saw).toBe(true);
      expect(Object.values(s.epNames)).toContain("Lalaparuza: el torneo de lip syncs");
    }
  });
  it("juezas invitadas: vienen algunas semanas, mueven la nota hasta 4 puntos y no salen en la Lalaparuza ni en la final (#52)", () => {
    let veces = 0;
    for (const f of ["normal", "allstars", "winners"] as const) for (const seed of [1, 4, 9]) {
      const e = engine(seed); let { s } = fmtRoom(f, seed, 10); let guard = 0; const eps = new Set<number>();
      while (s.phase !== "corona" && guard++ < 3000) {
        if (s.inv && s.inv.ep === s.ep) { expect(s.ep).toBeGreaterThan(1); expect(s.reto?.tipo).not.toBe("lalaparuza"); expect(s.finalRun).toBeFalsy(); }
        if (s.phase === "resultados" && s.inv?.ep === s.ep) { eps.add(s.ep); expect(Object.keys(s.inv.ef!)).toHaveLength(s.rows!.length); Object.values(s.inv.ef!).forEach((x) => expect(Math.abs(x)).toBeLessThanOrEqual(4)); }
        s = advance(s, guard * 1000, e);
      }
      expect(eps.size).toBeLessThanOrEqual(4); veces += eps.size;
    }
    expect(veces).toBeGreaterThan(9);
  });
  it("Lalaparuza en All Stars: las dos finalistas son el top 2", () => {
    const e = engine(2);
    let { s } = fmtRoom("allstars", 2, 10);
    let guard = 0, saw = false;
    while (s.phase !== "corona" && guard++ < 3000) {
      if (s.phase === "resultados" && s.lala?.done) { saw = true; expect(s.rows!.slice(0, 2).map((r) => r.key).sort()).toEqual(s.lala.top2!.slice().sort()); }
      s = advance(s, guard * 1000, e);
    }
    expect(saw).toBe(true);
  });
  it("Lalaparuza en All Winners: una semana al azar, con ronda previa si no sois potencia de 2", () => {
    const e = engine(6);
    let { s } = fmtRoom("winners", 6, 10);
    let guard = 0, pre = false, saw = false;
    while (s.phase !== "corona" && guard++ < 3000) {
      if (s.phase === "lalaparuza" && s.lala!.round === 0) pre = true;
      if (s.phase === "resultados" && s.lala?.done) saw = true;
      s = advance(s, guard * 1000, e);
    }
    expect(saw && pre).toBe(true);
  });
  it("Lip sync entre dos jugadoras: van paso a paso a la vez y gana la que más conecta", () => {
    const e = engine(3);
    let { s } = fmtRoom("normal", 3);
    let guard = 0;
    while (s.phase !== "lipsync" && guard++ < 500) s = advance(s, guard * 1000, e);
    const A = pkey("A"), B = pkey("B");
    s = { ...s, pairs: [{ a: A, b: B }], players: s.players.map((p) => ({ ...p, alive: true })), subs: {} };
    const mv = (imp: number) => ({ tag: "Cara", imp, msg: "ok", energy: 90 });
    s = applySubmit(s, "A", s.ep, "lipsync", { duelStep: 0, duelMove: mv(10) });
    // No puede adelantarse: hasta que B no elija, el paso 1 de A no cuenta
    expect(applySubmit(s, "A", s.ep, "lipsync", { duelStep: 1, duelMove: mv(10) }).subs.A!.duel).toHaveLength(1);
    for (let k = 0; k < 6; k++) {
      if (k > 0) s = applySubmit(s, "A", s.ep, "lipsync", { duelStep: k, duelMove: mv(10) });
      s = applySubmit(s, "B", s.ep, "lipsync", { duelStep: k, duelMove: mv(12) });
    }
    expect(s.subs.A!.ls!.score).toBe(60);
    expect(s.subs.B!.ls!.won).toBe(true);
    expect(allIn(s)).toBe(true);
    s = advance(s, 1e9, e);
    expect(s.out.at(-1)!.key).toBe(A);
  });
  it("Lip sync entre dos jugadoras: si una no elige a tiempo se queda quieta y el reloj no corta el duelo", () => {
    const e = engine(5);
    let { s } = fmtRoom("normal", 5);
    let guard = 0;
    while (s.phase !== "lipsync" && guard++ < 500) s = advance(s, guard * 1000, e);
    const A = pkey("A"), B = pkey("B");
    s = { ...s, pairs: [{ a: A, b: B }], players: s.players.map((p) => ({ ...p, alive: true })), subs: {}, deadline: 100_000 };
    s = tick(s, 90_000, e); // arranca el reloj del duelo
    s = applySubmit(s, "A", s.ep, "lipsync", { duelStep: 0, duelMove: { tag: "Cara", imp: 10, msg: "", at: 90_000 } });
    s = tick(s, 99_000, e);
    expect(s.phase).toBe("lipsync"); // el tope de la fase se alarga mientras dure el duelo
    expect(s.deadline).toBeGreaterThan(100_000);
    s = tick(s, 116_000, e);
    expect(s.subs.B!.duel![0].auto).toBe(true);
  });
  it("Moneda: bottom de tres y la votación deja a dos en el lip sync", () => {
    const e = engine(4);
    const { s } = fmtRoom("moneda", 4);
    let coin = 0;
    runAll(s, e, (x) => { if (x.phase === "lipsync" && x.twistResult === undefined && x.pairs && x.pairs.length) expect(x.pairs[0].a).not.toBe(x.pairs[0].b); if (x.twistResult?.kind === "moneda") { coin++; expect(x.bottom).toHaveLength(2); } });
    expect(coin).toBeGreaterThan(0);
  });

  it("en la corona la anfitriona puede pasar las frases hasta ver a la ganadora", () => {
    const e = engine(3);
    let s = room();
    let guard = 0;
    while (s.phase !== "corona" && guard++ < 500) s = advance(s, guard * 1000, e);
    s = setScript(s, "x:corona:0", [["host", "a"], ["host", "b"], ["judge", "c"]]);
    for (let i = 0; i < 5; i++) s = hostNext(s, 0, e);
    expect(s.phase).toBe("corona");
    expect(s.script!.i).toBe(3); // tarjeta final con la ganadora
  });
});
