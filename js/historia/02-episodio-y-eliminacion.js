  // ------------------------------ Taller -----------------------------------
  function workroom() {
    const ctx = ctxWith(pick1(S.rivals));
    let lines;
    const wscene = (then) => {
      const r = Math.random();
      if (r < 0.12 && !S.flags.javisTaller) { S.flags.javisTaller = S.ep; const c = pickFresh(JAVIS.consejo); return dialog(c.lines, ctxWith(pick1(S.rivals)), then, c.choices); }
      if (S.groups && r < 0.4) return groupEvent(then);
      return (r < 0.72 ? roleScene : maybeEvent)(then);
    };
    // Orden del episodio: charla en el taller, suena la sirena y Supremme anuncia el maxirreto, minirreto y después el trabajo en el taller
    const go = () => (ensureIdentities(), historyScene(() => memoryTalk(() => announce(() => miniChallenge(() => afterMini())))));
    // Las reinas charlan solas en el taller hasta que suena la sirena
    if (S.ep === 1) lines = [...pickFresh(HISTORIA.tallerPrimerDia)];
    else lines = S.out.length && Math.random() < 0.7 ? [...pickFresh(HISTORIA.tallerTrasExpulsion)] : [...pickFresh(HISTORIA.tallerCharla)];
    scene("workroom", lines, ctx, go);
  }
  // Tras el minirreto: el taller ya sabe cuál es el reto de la semana
  function afterMini() {
    flowGo("taller");
    const wscene = (then) => {
      const r = Math.random();
      if (r < 0.12 && !S.flags.javisTaller) { S.flags.javisTaller = S.ep; const c = pickFresh(JAVIS.consejo); return dialog(c.lines, ctxWith(pick1(S.rivals)), then, c.choices); }
      if (S.groups && r < 0.4) return groupEvent(then);
      return (r < 0.72 ? roleScene : maybeEvent)(then);
    };
    pactScene(() => nemesisScene(() => fameScene(() => rolePassives(() => (S.ep >= 2 && !S.flags.groups && S.rivals.length >= 5 ? formGroups : invitadaSemana() ? (f) => f() : wscene)(() => invitadaRumor(() => directorScene(() => hub(() => beginChallenge()))))))));
  }
  // ---- Jueza invitada (#52): quién viene esta semana, el rumor en el taller y sus críticas ----
  function invitadaSemana() {
    if (!S.inv || S.inv.ep !== S.ep) {
      const tipo = S.curTipo, id = tipo && !S.meOut ? DFTC.tocaInvitada({ ep: S.ep, tipo, pasarela: !(RETOS[tipo] || {}).noRunway, usadas: S.invs || [], rnd: Math.random }) : null;
      S.inv = { ep: S.ep, id, foco: 1 };
      if (id) S.invs = [...(S.invs || []), { ep: S.ep, id }];
    }
    return DFTC.invitadaPorId(S.inv.id);
  }
  function invitadaRumor(then) {
    const inv = invitadaSemana();
    if (!inv || S.inv.rumor || S.rivals.length < 2) return then();
    S.inv.rumor = true;
    const [a, b] = shuffle(S.rivals);
    logEv(`Corre el rumor de que ${inv.n} viene al jurado`);
    dialog([["r1", inv.rumor], ["r2", inv.pista]], { ...ctxWith(a, { r2: b }), q: { r1: a, r2: b, r3: b }, r1: a.name, r2: b.name }, then, [
      { txt: "Pues voy a por todas con eso.", fx: () => (S.inv.foco = 1.5), reply: ["r1", "Arriesgas. Si te sale, te la llevas de calle. Y si no..."] },
      { txt: "Lo tendré en cuenta, sin volverme loca.", reply: ["r2", "Muy sensata. Yo ya estoy sudando."] },
      { txt: "Yo hago lo mío, venga quien venga.", fx: () => (S.inv.foco = 0.5), reply: ["r1", "Esa tranquilidad la quiero yo."] },
    ]);
  }
  // Evento aleatorio del taller: varias reinas y tú eliges bando
  function maybeEvent(then) {
    if (S.rivals.length < 3 || Math.random() < 0.35) return then();
    const ev = pickFresh(HISTORIA.eventos);
    const ctx = ctxWith(pick1(S.rivals));
    scene("maybeEvent", ev.lines, ctx, then, ev.choices);
  }
  // Lo que hacen los roles por su cuenta cada semana
  function rolePassives(then) {
    const ciz = withRole("cizanera").find((q) => Math.random() < 0.35);
    if (ciz) {
      const target = pick1(S.rivals.filter((q) => q !== ciz));
      if (target) {
        Toast.show(`🐍 ${fill(pick1(CIZANA_AVISOS), { r1: ciz.name, r2: target.name })}`, "Algo ha cambiado entre vosotras");
        changeRel(target, -1);
        if (Math.random() < 0.5) reveal(ciz);
      }
    }
    const vil = withRole("villana").find((q) => relOf(q) <= 0 && Math.random() < 0.3);
    if (vil) {
      S.advice -= 4;
      Toast.show(`😈 ${pick1(VILLANA_AVISOS)}`, "Te va a costar en el próximo reto. ¿Quién habrá sido?");
    }
    then();
  }
  // Escena de taller según el rol de una compañera
  function roleScene(then) {
    const cands = S.rivals.filter((q) => roleOf(q) && roleOf(q).escenas);
    if (!cands.length || S.rivals.length < 2) return then();
    const q = pick1(cands);
    const role = roleOf(q);
    const sc = pickFresh(role.escenas);
    const ctx = ctxWith(q);
    reveal(q);
    scene("roleScene", sc.lines, { ...ctx, tension: S.roles[q.id] === "villana" }, then, sc.choices);
  }
  // Confesionario: una compañera habla de ti a cámara
  function confesionario(then) {
    const cands = S.rivals.filter((q) => roleOf(q));
    if (!cands.length || Math.random() < 0.55) return then();
    const q = pick1(cands);
    const role = roleOf(q);
    const line = pickFresh(relOf(q) >= 1 ? role.confesionario.bien : relOf(q) <= -1 ? role.confesionario.mal : Math.random() < 0.5 ? role.confesionario.bien : role.confesionario.mal);
    reveal(q);
    scene("confesionario", [["r1", "🎥 (Al confesionario) " + line]], { ...ctxWith(q), q: { r1: q }, r1: q.name }, then);
  }

  // Tiempo libre: eliges con quién hablar y cómo
  // Mesas del taller: por grupos (o repartidas antes de que se formen)
  function werkroomTables() {
    const tables = [];
    if (S.groups && S.groups.length) {
      S.groups.forEach((g) => {
        const m = groupMembers(g);
        if (S.myGroup === g.id) m.unshift(S.queen);
        if (m.length) tables.push({ name: `${g.icon} ${g.name}`, mine: S.myGroup === g.id, qs: m });
      });
      const loose = [...(S.myGroup ? [] : [S.queen]), ...S.rivals.filter((q) => !groupOf(q))];
      for (let i = 0; i < loose.length; i += 4) tables.push({ name: i ? "🦋 Por libre (2)" : "🦋 Por libre", mine: loose.slice(i, i + 4).includes(S.queen), qs: loose.slice(i, i + 4) });
    } else {
      const all = [S.queen, ...S.rivals];
      const per = all.length > 9 ? 4 : 3;
      for (let i = 0; i < all.length; i += per) tables.push({ name: `Mesa ${tables.length + 1}`, mine: i === 0, qs: all.slice(i, i + per) });
    }
    return tables;
  }
  const seatHTML = (q) => {
    const me = q === S.queen;
    const cls = me ? "me" : relOf(q) >= 2 ? "ally" : relOf(q) <= -2 ? "enemy" : "";
    return `<button class="wr-seat ${me ? "" : "hub-q"} ${cls}" ${me ? "disabled" : `data-id="${q.id}"`} title="${esc(q.name)}">
      <span class="wr-body"><img src="${sprite(q)}" alt=""></span>
      <span class="wr-tag"><b>${esc(me ? "Tú" : q.name)}</b>${me ? "" : `<small>${relLabel(q)}</small>`}${me ? "" : roleKnown(q) ? `<em>${roleOf(q).icon}</em>` : ""}${twistOf() === "corazon" && S.hearts[keyOf(q)] ? `<em>❤️${DFTC.corazonesCorto(S.hearts[keyOf(q)])}</em>` : ""}</span>
    </button>`;
  };
  function hub(then) {
    header();
    setSet("werkroom");
    body().innerHTML = `
      <div class="story-card werkroom">
        <p class="eyebrow">Taller · tiempo libre</p>
        <h3>¿Con quién quieres hablar?</h3>
        <p class="muted">Pincha el suelo para moverte y a una compañera para acercarte a hablar. Solo te da tiempo a una conversación.</p>
        ${(() => { const r = radioLines(); return r.length ? `<div class="radio">${r.map((t) => `<p>📻 ${esc(t)}</p>`).join("")}</div>` : ""; })()}
        ${typeof WerkIso !== "undefined" ? `<div class="wr-iso" id="wr-iso"></div>` : `<div class="wr-room">${werkroomTables()
          .map((t, i) => `<div class="wr-table ${t.mine ? "mine" : ""}" style="--i:${i}"><div class="wr-seats">${t.qs.map(seatHTML).join("")}</div><div class="wr-desk"><span>${esc(t.name)}</span>${IA.ready() && t.qs.filter((q) => q !== S.queen).length >= 2 ? `<button class="wr-join" data-t="${i}">💬 Sentarte con ellas</button>` : ""}</div></div>`)
          .join("")}</div>`}
        <p class="attr-row">Tus habilidades: ${attrChips(Object.keys(ATTR_NAMES))}</p>
        <div class="row"><button class="btn btn-ghost" id="hub-skip">🎯 Concentrarme en mi reto</button>${trackBtn()}</div>
      </div>`;
    bindTrack();
    const tables = werkroomTables();
    // El taller en vista isométrica: tus compañeras en sus mesas, que se mueven y charlan; pincha en una para hablar
    const iso = $("#wr-iso");
    if (iso) WerkIso.mount(iso, {
      tables: tables.map((t) => ({ name: t.name, mine: t.mine, join: IA.ready() && t.qs.filter((q) => q !== S.queen).length >= 2, qs: t.qs.map((q) => ({ id: q.id, name: q.name, photo: photo(q), me: q === S.queen, cls: q === S.queen ? "me" : relOf(q) >= 2 ? "ally" : relOf(q) <= -2 ? "enemy" : "", tag: q !== S.queen && roleKnown(q) ? roleOf(q).icon : "" })) })),
      onPick: (id) => approach(qById(id), then),
      onJoin: (i) => groupTalk(tables[i].qs.filter((q) => q !== S.queen), then, `el taller, en la mesa «${tables[i].name}», mientras trabajan en el reto de la semana`),
      lines: radioLines(),
    });
    body().querySelectorAll(".wr-seat.hub-q").forEach((b) => b.addEventListener("click", () => approach(qById(b.dataset.id), then)));
    body().querySelectorAll(".wr-join").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); groupTalk(tables[+b.dataset.t].qs.filter((q) => q !== S.queen), then, `el taller, en la mesa «${tables[+b.dataset.t].name}», mientras trabajan en el reto de la semana`); }));
    $("#hub-skip").addEventListener("click", () => {
      S.advice += 5;
      Toast.show("🎯 Concentrada", "Llegas al reto con la cabeza en su sitio");
      then();
    });
  }
  function approach(q, then) {
    body().innerHTML = `
      <div class="story-card intro">
        <img class="story-queen" src="${sprite(q)}" alt="">
        <div>
          <div class="ap-head">
            <div><p class="eyebrow">${esc(relLabel(q))}</p><h3>${esc(q.name)}</h3></div>
            <dl class="ap-ficha">${[
              ["Rol", roleChip(q)],
              ["Grupo", groupChip(q) || `<em class="group-chip unk">Sin grupo</em>`],
              ...(twistOf() === "corazon" ? [["Corazones", heartChip(q)]] : []),
              ["En el taller", `<em class="role-chip">${rankOf(q).join(" ")}</em>`],
            ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
            <p class="trs ap-trs">${["fort", "deb", "car"].filter((sl) => Nem.knows(q.id, sl)).map((sl) => `<span class="tr ${sl}">${RASGOS[sl][traitsOf(q)[sl]].icon} ${esc(RASGOS[sl][traitsOf(q)[sl]].n)}</span>`).join("")}</p>
          </div>
          <p>¿Qué quieres hacer?</p>
          <div class="approach-list">${[...HISTORIA.enfoques,
            ...(Nem.knows(q.id, "deb") ? [{ id: "debil", icon: "🎯", txt: "Atacar su punto débil", desc: `${RASGOS.deb[traitsOf(q).deb].n}: la desconcentras (te la guardará)` }] : []),
            ...(IA.ready() ? [{ id: "libre", icon: "💬", txt: "Hablar libremente", desc: "Escribe lo que quieras: te contesta en directo según su carácter" }] : []),
            ...(relOf(q) >= 2 && !(S.pacts || {})[q.id] && !isNem(q) ? [{ id: "pacto", icon: "🤝", txt: "Proponer un pacto", desc: "Te ayudará y te contará secretos... si no te traiciona" }] : [])]
            .map((a) => `<button class="btn btn-ghost role" data-a="${a.id}"><b>${a.icon} ${a.txt}</b><small>${a.desc}</small></button>`)
            .join("")}</div>
          <button class="btn btn-ghost small-btn" id="ap-back">← Elegir a otra</button>
        </div>
      </div>`;
    body().querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => talk(q, b.dataset.a, then)));
    $("#ap-back").addEventListener("click", () => hub(then));
  }
  function talk(q, kind, then) {
    if (kind === "libre") return freeTalk(q, then);
    if (IA.ready() && !talk.ai && ["pina", "cotilleo", "consejo", "pinchar"].includes(kind)) {
      aiWait(`${q.name} te mira...`);
      return aiOpener(q, kind).then((line) => { talk.ai = line ? [["r1", line]] : null; talk.aiFlag = true; talkInner(q, kind, then); });
    }
    talkInner(q, kind, then);
  }
  function talkInner(q, kind, then) {
    const opener = talk.ai;
    talk.ai = null;
    const r = relOf(q);
    const ctx = ctxWith(q);
    const other = ctx.q.r2;
    const rl = S.roles[q.id];
    if (Math.random() < 0.6) reveal(q);
    persona({ pina: "kind", cotilleo: "drama", consejo: "focus", pacto: "kind" }[kind] || "mean");
    if (kind === "debil") {
      const t = traitsOf(q), w = RASGOS.deb[t.deb];
      return scene("talkInner", [["me", `Oye, ${q.name}... ¿qué tal llevas lo tuyo? Ya sabes: ${w.n.toLowerCase()}.`], ["r1", pick1(["¿Perdona? ¿A qué viene eso?", "Qué baja has caído, {yo}.", "...No me hables."])]], { ...ctx, tension: true }, () => {
        S.form[q.id] = clamp((S.form[q.id] || 0) - (t.deb === "provocable" ? 6 : 4), -8, 8);
        S.points += 300;
        changeRel(q, -1);
        if (isNem(q)) heat(2);
        nemEvent("humill", S.queen, q);
        Toast.show(`🎯 ${q.name} se desconcentra`, memoriaOn() ? "Te lo recordará... y no solo en esta temporada" : "Te lo recordará el resto de la temporada");
        then();
      });
    }
    if (kind === "pacto") {
      const t = traitsOf(q);
      const ok = Nem.feel(q.id, S.queen.id) >= -1 && (t.car !== "orgullosa" || Math.random() < 0.5);
      return scene("talkInner", [["me", "¿Y si vamos juntas en esto? Tú me cubres y yo te cubro."], ["r1", ok ? "Trato hecho. Pero si me la juegas, lo sabrá todo el taller." : "Mmm... no. Prefiero ir a mi aire."]], ctx, () => {
        if (ok) { S.pacts = { ...(S.pacts || {}), [q.id]: 1 }; nemEvent("pact", S.queen, q); Toast.show(`🤝 Pacto con ${q.name}`, "Te ayudará en los retos de equipo y te contará secretos"); }
        then();
      });
    }
    if (isNem(q)) heat(kind === "pina" ? -1 : kind === "pinchar" ? 2 : 0);
    let lines, after = () => {};
    if (kind === "pina") {
      const mood = r >= 1 ? "buena" : r <= -1 ? "mala" : "neutra";
      lines = pickFresh(HISTORIA.pina[mood]);
      const ok = Math.random() < (mood === "mala" ? 0.5 : 0.85);
      after = () => changeRel(q, ok ? (mood === "buena" ? 1 : 1) : 0);
    } else if (kind === "cotilleo") {
      lines = [...pickFresh(HISTORIA.cotilleo)];
      const caught = other && other !== q && Math.random() < 0.3;
      if (caught) lines.push(...HISTORIA.cotilleoPillada);
      after = () => {
        changeRel(q, 1);
        if (caught) changeRel(other, -2);
        const sl = other && other !== q ? ["deb", "fort", "car"].find((x) => !Nem.knows(other.id, x)) : null;
        if (sl) learnTrait(other, sl, `${q.name} te cuenta de ${other.name}`);
      };
    } else if (kind === "consejo") {
      const ok = rl === "madre" || (r >= 0 && Math.random() < 0.8);
      lines = pickFresh(HISTORIA.consejo[ok ? "si" : "no"]);
      after = () => {
        if (ok) {
          S.advice += 6;
          Toast.show("💡 Buen consejo", "Te lo apuntas para el reto");
        }
      };
    } else {
      lines = pickFresh(HISTORIA.pinchar);
      after = () => {
        changeRel(q, -1);
        S.points += 150;
        S.form[q.id] = clamp((S.form[q.id] || 0) - (rl === "sensible" ? 4 : 2), -8, 8); // la pone nerviosa
        if (rl === "villana") S.advice -= 2; // y ella te la devuelve
      };
    }
    const f = fame();
    if (opener) lines = [...opener, ...lines];
    else {
      if (f && !isNem(q) && Math.random() < 0.5) lines = [["r1", pickFresh(FAMA[f].saludo)], ...lines];
      if (isNem(q)) lines = [["r1", pick1(["¿Qué quieres tú ahora?", "Mira quién viene...", "Uy, la que faltaba."])], ...lines];
    }
    scene("talkInner", lines, ctx, () => {
      after();
      then();
    });
  }

  // ------------------------------- Reto ------------------------------------
  function pickReto() {
    if (twistOf() === "repesca" && !S.flags.repesca && !S.meOut && S.rivals.length + 1 <= REPESCA_AT && S.out.length) return "repescaStand";
    if (twistOf() === "makeover" && !S.flags.repesca && !S.meOut && S.rivals.length + 1 <= MK_AT && S.out.length) return "repescaMakeover";
    if (S.retoEp && S.retoEp.ep === S.ep) return S.retoEp.tipo;
    // Partidas guardadas antes de que hubiera retos nuevos: se añaden al final de su orden (el resto no cambia)
    if (S.order) { const miss = ORDEN_RETOS.filter((t) => t !== "pasarela" && t !== "talento" && !S.order.includes(t)); if (miss.length) S.order = [...S.order.filter((t) => ORDEN_RETOS.includes(t)), ...shuffle(miss)]; }
    let ord = (S.order || []).filter((t) => ORDEN_RETOS.includes(t));
    if (ord.length < ORDEN_RETOS.length - (ord.includes("talento") ? 0 : 1)) ord = ORDEN_RETOS; // partidas muy antiguas, sin orden
    // La Lalaparuza solo cae con 8 o 16 reinas (cuadro sin ronda previa): si toca antes, se aplaza; si toca ya, se adelanta
    const n = S.rivals.length + 1, p2 = n >= 8 && (n & (n - 1)) === 0;
    if (S.order && ord.length === S.order.length && twistOf() !== "winners" && twistOf() !== "parejas") {
      const O = S.order, i = (S.ep - 1) % O.length, li = O.indexOf("lalaparuza");
      if (O[i] === "lalaparuza" && !p2) {
        const tgt = n > 8 ? i + (n - 8) : O.length - 1;
        const j = tgt > i && tgt < O.length ? tgt : Math.min(O.length - 1, i + 1);
        if (j !== i) [O[i], O[j]] = [O[j], O[i]];
      } else if (p2 && li > i && S.ep > 1) [O[i], O[li]] = [O[li], O[i]];
      ord = O;
    }
    S.retoHist = S.retoHist || {};
    // Lo que se planeó al hacer las maletas manda: si no, un Ball (o una pasarela) podía caer en otra semana y faltar un look
    const plan = (S.schedule || []).find((x) => x.ep === S.ep);
    if (plan && RETOS[plan.tipo] && !(plan.tipo === "lalaparuza" && (!p2 || seasonInfo().twist === "brackets")) && !(twistOf() === "parejas" && PJ_SIN.includes(plan.tipo))) {
      S.retoHist[S.ep] = plan.tipo;
      S.retoEp = { ep: S.ep, tipo: plan.tipo };
      return plan.tipo;
    }
    let tipo = tipoDeEp(ord, S.ep);
    // Ningún maxirreto se repite en la temporada mientras quede alguno sin hacer
    const hechos = new Set(Object.entries(S.retoHist).filter(([e]) => +e !== S.ep).map(([, t]) => t));
    Object.entries(S.epNames || {}).forEach(([e, nm]) => { if (+e !== S.ep) { const t = Object.keys(EP_SHORT).find((k) => EP_SHORT[k] === nm); if (t) hechos.add(t); } });
    // (y una semana sin plan, como las de los otros brackets, no se queda un reto que está planeado para más adelante)
    (S.schedule || []).forEach((x) => { if (typeof x.ep === "number" && x.ep > S.ep) hechos.add(x.tipo); });
    if (hechos.has(tipo)) {
      const alt = ord.find((t) => !hechos.has(t) && t !== "talento" && (t !== "lalaparuza" || p2 || twistOf() === "winners"));
      if (alt) tipo = alt;
    }
    // All Stars por brackets: la Lalaparuza es la final (no un reto de la temporada)
    if (tipo === "lalaparuza" && seasonInfo().twist === "brackets") tipo = ord.find((t) => !hechos.has(t) && t !== "talento" && t !== "lalaparuza") || "snatch";
    // All Stars en parejas: sin retos de grupos de tres ni Lalaparuza
    if (twistOf() === "parejas" && PJ_SIN.includes(tipo)) tipo = ord.find((t) => !hechos.has(t) && t !== "talento" && !PJ_SIN.includes(t)) || "snatch";
    S.retoHist[S.ep] = tipo;
    S.retoEp = { ep: S.ep, tipo };
    return tipo;
  }

  // ------------------------------ Minirreto ----------------------------------
  // Cada episodio empieza con un minirreto que da ventaja para el reto de la semana
  const VENTAJAS = [
    { id: "ventaja", txt: "una ventaja en el reto de la semana", apply: () => (S.advice += 6) },
    { id: "puntos", txt: "un premio en metálico para el armario", apply: () => { S.points += 600; earn(150, "Premio del minirreto"); } },
    { id: "pasarela", txt: "una ventaja en la pasarela", apply: () => (S.runwayBonus = 16) },
    { id: "eleccion", txt: "elegir primero en el reto y quedarse los mejores materiales", apply: () => (S.advice += 4) },
  ];
  function miniChallenge(then) {
    flowGo("minirreto");
    setSet("werkroom");
    S.runwayBonus = 0;
    S.captains = null;
    const maxi = S.curEpTipo === S.ep && S.curTipo ? S.curTipo : pickReto();
    // Retos por equipos o por grupos: las ganadoras del minirreto serán las capitanas
    const team = (RETOS[maxi].team || (RETOS[maxi].groups && S.rivals.length + 1 >= RETOS[maxi].groups * 2)) && S.rivals.length >= 3;
    if (!S.miniOrder || S.miniOrder.some((k) => !MINIRETOS[k])) S.miniOrder = shuffle(ORDEN_MINI);
    const tipo = S.miniOrder[(S.ep - 1) % S.miniOrder.length];
    const mini = MINIRETOS[tipo];
    const titulo = mini.titulo();
    // Premios que tengan sentido con el maxirreto anunciado
    const okV = VENTAJAS.filter((v) => (v.id !== "pasarela" || !RETOS[maxi].noRunway) && (v.id !== "eleccion" || RETO_CAT[maxi] === "costura"));
    const premio = team ? { id: "capitana", txt: "ser capitana y elegir equipo para el reto de esta semana" } : okV[(S.ep + S.season.cast.length) % okV.length];
    // El minirreto lo presenta siempre Supremme (#53)
    const intro = [["host", pick1(["Pero antes del maxirreto... ¡minirreto!", "Antes de poneros con el reto... ¡minirreto!", "Y para calentar... ¡minirreto!"])], ["host", `Hoy: ${titulo.replace("Minirreto: ", "")}. La ganadora se lleva ${premio.txt}.`]];
    dialog(intro, ctxWith(pick1(S.rivals)), () => {
      body().innerHTML = `
        <div class="story-card intro">
          <img class="story-queen" src="${sprite(S.queen)}" alt="">
          <div>
            <p class="eyebrow">⚡ Minirreto · premio: ${esc(premio.txt)}</p>
            <h3>${esc(titulo)}</h3>
            <p>${mini.desc}</p>
            <p class="muted">🎮 ${mini.ctrl}</p>
            <button class="btn btn-primary" id="story-go">¡Empezar!</button>
          </div>
        </div>`;
      $("#story-go").addEventListener("click", () => {
        body().innerHTML = `<div id="story-play"></div>`;
        Music.play("reto");
        mini.run($("#story-play"), (raw) => {
          cleanup = null;
          if (typeof window.__forceScore === "number") raw = window.__forceScore;
          Music.stop();
          if (!team) S.team = null;
          const sc = [{ q: S.queen, s: Math.round(clamp(raw, 0, 100)), me: true }, ...S.rivals.map((q) => ({ q, s: Math.round(clamp(rivalScore(q) + rnd(-12, 8), 0, 99)) }))].sort((a, b) => b.s - a.s);
          const win = sc[0];
          S.miniWin = win.me ? "me" : win.q.id;
          S.miniRank = sc.map((r) => (r.me ? "me" : r.q.id));
          if (team) S.captains = [sc[0].q, sc[1].q];
          else if (win.me) premio.apply();
          if (win.me) earn(100, "Premio del minirreto");
          // Carta por ganar el minirreto (una vez por episodio)
          if (win.me && !S.mp && !(S.flags.cMini === S.ep)) { S.flags.cMini = S.ep; Cartas.dar("minirreto"); }
          else S.form[win.q.id] = clamp((S.form[win.q.id] || 0) + 3, -10, 10);
          if (win.me) Confetti.burst(1500);
          header();
          body().innerHTML = `
            <div class="story-card">
              <p class="eyebrow">⚡ ${esc(titulo)} · resultados</p>
              <h3>${win.me ? "¡Ganas el minirreto! ⚡" : `${esc(win.q.name)} gana el minirreto`}</h3>
              <p class="${win.me ? "gold" : "muted"}">${team ? `Capitanas: <b>${esc(sc[0].me ? "tú" : sc[0].q.name)}</b> y <b>${esc(sc[1].me ? "tú" : sc[1].q.name)}</b>.` : win.me ? `Premio: ${esc(premio.txt)}.` : `Se lleva ${esc(premio.txt)}.`}</p>
              <ol class="ranking">${sc.slice(0, 5)
                .map((r, k) => `<li style="--i:${k}" class="${r.me ? "me" : ""}"><i style="background-image:url('${photo(r.q)}')"></i><span>${esc(r.q.name)}</span>${k === 0 ? `<b class="tag win">Ganadora</b>` : team && k === 1 ? `<b class="tag win">Capitana</b>` : ""}</li>`)
                .join("")}</ol>

              <button class="btn btn-primary" id="story-next">Continuar</button>
            </div>`;
          checkpoint("mini");
          $("#story-next").addEventListener("click", then);
        });
      }, { once: true });
    });
  }
  // El reto de la semana (se decide al empezar el episodio)
  function setReto() {
    const tipo = pickReto();
    S.epNames[S.ep] = EP_SHORT[tipo] || "Reto";
    (S.epTipos = S.epTipos || {})[S.ep] = tipo; // para que tu drag suba lo que ha trabajado
    S.curTipo = tipo;
    S.curEpTipo = S.ep;
    // Los grupos de la semana pasada ya no valen (los de esta se forman después del taller)
    S.team = null;
    S.cGroups = null;
    S.curTitulo = RETOS[tipo].titulo();
    return tipo;
  }
  // Giros de final de temporada (como en el multijugador): con seis, a veces la ganadora será la primera finalista
  // (y la semana siguiente no puede caer al bottom); con cinco, a veces la ganadora se lleva el pase directo
  function girosAnuncio() {
    const n = S.rivals.length + 1;
    const tw = twistOf();
    const out = [];
    // (en los brackets tampoco: ahí quedan seis en tu bracket, pero la temporada acaba de empezar)
    if (!asLike(tw) && tw !== "parejas" && tw !== "brackets" && !S.meOut) {
      if (n === 6 && S.flags.finalistaEp == null && Math.random() < 0.4) S.flags.finalistaEp = S.ep;
      if (n === 5 && S.flags.paseEp == null && Math.random() < 0.4) S.flags.paseEp = S.ep;
    }
    const imm = S.flags.immF && S.flags.immF.ep === S.ep ? S.flags.immF.key : null;
    if (imm) out.push(["host", `${imm === "me" ? S.queen.name : (qById(imm) || {}).name}, eres la primera finalista: esta semana no puedes caer al bottom. Eso sí, ganar... también puedes ganar.`]);
    if (S.flags.finalistaEp === S.ep) out.push(["host", "Y atención, reinas: la ganadora del reto de hoy será la primera finalista de la temporada. Y la semana que viene no podrá caer al bottom."]);
    if (S.flags.paseEp === S.ep) out.push(["host", "Y una cosa más: la ganadora del reto de hoy se lleva el pase directo a la gran final."], ["judge", "Mientras las demás se lo juegan todo, ella esperará en la final. Merece la pena ganar hoy."]);
    return out;
  }
  // ¡Suena la sirena! Supremme entra al taller y anuncia el maxirreto
  function announce(then) {
    setReto();
    // La sirena suena con el mensaje grabado; luego las reinas reaccionan y entra Supremme
    const sirena = [
      ["r1", pick1(["¡Que viene, que viene!", "¡Todas a sus puestos!", "¡Callaos, que entra!"])],
      ["host", pick1(["¡Hola, hola, mis reinas!", "¡Buenos días, reinas!", "¡Hola, mis niñas!"])],
    ];
    const siren = (next) => {
      body().innerHTML = `
        <div class="story-card siren-card">
          <div class="siren-light">🚨</div>
          <p class="siren-msg">📢 «¡Agárrate las bragas, marichocho!»</p>
          <p class="muted">Suena la sirena del taller...</p>
          <button class="btn btn-primary" id="story-go">Continuar</button>
        </div>`;
      Sound.countdown && Sound.countdown(true);
      $("#story-go").addEventListener("click", next, { once: true });
    };
    const ctx = ctxWith(pick1(S.rivals), { reto: S.curTitulo });
    // Supremme cierra siempre el anuncio del reto con su frase
    const dialogC = (lines, c, cb) => dialog([...lines, HISTORIA.cierreTaller], c, cb);
    const anuncio = () => S.curTipo === "repescaMakeover"
      ? dialogC([["host", "Reinas, hoy no estáis solas. ¡Que pasen las eliminadas!"], ["r1", "¡¿QUÉ?! ¡Han vuelto!"], ["host", "Esta semana: makeover de familia drag. Cada una de vosotras transformará a una de ellas para que parezcáis familia."], ["host", "La pareja más floja manda a su reina al lip sync. Y la eliminada que mejor lo haga... vuelve a la competición."]], ctx, then)
      : S.curTipo === "repescaStand"
      ? dialogC([["host", "Reinas, hoy no estáis solas. ¡Que pasen las eliminadas!"], ["r1", "¡¿QUÉ?! ¡Han vuelto!"], ["host", `Esta semana: ${S.curTitulo}. Cada una de vosotras hará un monólogo con una de ellas.`], ["host", "La eliminada de la pareja ganadora... vuelve a la competición. Y las reinas de las tres peores parejas harán un lip sync a tres bandas: solo se salva una."], ...(S.flags.immune ? [["host", `${S.flags.immune === "me" ? "{yo}" : (qById(S.flags.immune) || {}).name}, tú ganaste la semana pasada: esta semana no compites. Serás nuestra maestra de ceremonias.`]] : [])], ctx, then)
      : dialogC([...pickFresh(HISTORIA.anuncio), ...girosAnuncio()], ctx, then);
    // All Stars: nada más entrar, Supremme pregunta a la que perdió el lip sync qué pintalabios había elegido
    const P = S.asPending && S.asPending.ep === S.ep - 1 ? S.asPending : null;
    if (S.ep !== 1 && P) {
      const who = P.by === "me" ? S.queen.name : (qById(P.by) || {}).name || "";
      return siren(() => dialog([...sirena, ["host", `Antes de nada... ${who}, la semana pasada no llegamos a verlo. ¿A quién habías elegido tú?`]], ctx, () => revealPendingLipstick(() => dialog(pickFresh(HISTORIA.tallerHost), ctx, anuncio))));
    }
    if (S.ep !== 1) return siren(() => dialog([...sirena, ...pickFresh(HISTORIA.tallerHost)], ctx, anuncio));
    // Primer día: bienvenida de la temporada (y la caja de la suerte si toca)
    siren(() => dialog([...sirena, ...seasonInfo().intro], ctx, () => (twistOf() === "suerte" && S.luck === undefined ? pickLuckBox(anuncio) : anuncio())));
  }
  // Después del taller: equipos (si toca) y a por el reto
  function beginChallenge() {
    const tipo = S.curEpTipo === S.ep && S.curTipo ? S.curTipo : setReto();
    const reto = RETOS[tipo];
    const titulo = S.curTitulo || reto.titulo();
    S.team = null;
    S.cGroups = null;
    const go = () => challengeIntro(reto, titulo, tipo);
    const caps = () => {
      const c = S.captains || [S.queen, ...S.rivals].sort((a, b) => (b === S.queen ? 70 : skillOf(b)) - (a === S.queen ? 70 : skillOf(a))).slice(0, 2);
      draft(c[0], c[1], go);
    };
    if (tipo === "repescaStand" && S.flags.immune === "me") return mcEpisode();
    if (tipo === "repescaStand") return repescaPairs(go);
    if (tipo === "repescaMakeover") return makeoverEpisode();
    const rest = () => {
      // All Stars en parejas: todos los retos se hacen (y se valoran) con tu pareja
      if (pjOn()) { const m = pjMate("me"); S.cGroups = pjPairs(); S.cSize = 2; S.team = m ? [pjQ(m)] : null; return go(); }
      const grouped = reto.groups && S.rivals.length + 1 >= reto.groups * 2;
      if (grouped) return formChallengeGroups(reto.groups, go);
      if (reto.team && S.rivals.length >= 3) return caps();
      go();
    };
    // All Stars por brackets: antes del reto, las alianzas de la semana
    if (twistOf() === "brackets" && S.br && !S.br.merged && tipo !== "lalaparuza") return alianzaWeek(rest);
    rest();
  }

  // Parejas o grupos para el reto. Si has ganado el minirreto, eliges tú a tus compañeras; si no, las reparte Supremme
  // Orden de las reinas que siguen en competición según el capítulo anterior (ganadora primero). null si no hay capítulo anterior
  function prevRank(pool) {
    if (!S.ep || S.ep <= 1) return null;
    const order = DFTC.previousRank(pool.map(keyOf), (k) => (S.track[k] || {})[S.ep - 1], Math.random);
    return order ? order.map((k) => pool.find((q) => keyOf(q) === k)) : null;
  }
  const GROUP_NAMES = ["Rosa", "Oro", "Turquesa", "Lila", "Coral", "Esmeralda"];
  const groupWord = (size) => (size === 2 ? "Pareja" : "Grupo");
  function formChallengeGroups(size, then) {
    const all = [S.queen, ...S.rivals];
    const finishGroups = (groups, mine) => {
      const order = groups.slice();
      S.cGroups = order.map((g) => g.map(keyOf));
      S.cSize = size;
      S.team = mine.filter((q) => q !== S.queen);
      logEv(`Reto por ${size === 2 ? "parejas" : "grupos"}: ${S.queen.name} va con ${S.team.map((q) => q.name).join(" y ")}`);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">${size === 2 ? "Reto por parejas" : "Reto por grupos"}</p>
          <h3>${size === 2 ? "Así quedan las parejas" : "Así quedan los grupos"}</h3>
          <div class="groups-grid">${order.map((g, i) => `<div class="group-col ${g.includes(S.queen) ? "mine" : ""}" style="--i:${i}"><b>${groupWord(size)} ${GROUP_NAMES[i % GROUP_NAMES.length]}</b>${g.map((q) => `<span><i style="background-image:url('${photo(q)}')"></i>${esc(q === S.queen ? "Tú" : q.name)}</span>`).join("")}</div>`).join("")}</div>
          <p class="muted">Se juzga por ${size === 2 ? "parejas" : "grupos"}: ${size === 2 ? "una pareja" : "un grupo"} queda arriba (y de ahí sale la ganadora), otro abajo (y de ahí sale el bottom) y el resto se salva.</p>
          <button class="btn btn-primary" id="story-next">¡Al reto!</button>
        </div>`;
      $("#story-next").addEventListener("click", then);
    };
    // Elección por turnos: las mejores del minirreto son capitanas y van eligiendo de una en una (ronda tras ronda)
    const byKey = (k) => (k === "me" ? S.queen : qById(k));
    const nG = Math.max(2, Math.floor(all.length / size));
    // Las capitanas son las mejores del minirreto de esta semana (si no lo hubo, las mejores del capítulo anterior)
    const mini = (S.miniRank || []).map(byKey).filter((q) => q && all.includes(q));
    const byMini = mini.length >= nG;
    const rank = byMini ? mini : prevRank(all) || mini;
    const caps = [...rank, ...shuffle(all.filter((q) => !rank.includes(q)))].slice(0, nG);
    const groups = caps.map((c) => [c]);
    const pool = all.filter((q) => !caps.includes(q));
    const log = [];
    const nm = (q) => (q === S.queen ? "Tú" : q.name);
    // Lo que valora una capitana rival al elegir: lo buena que es para este reto y si se llevan bien
    const wantOf = (cap, q) => retoAttrOf(q) * 2 + groupAff(cap, q) * 3 + (q === S.queen ? relOf(cap) * 2 : 0) + rnd(-3, 3);
    let turn = 0;
    const full = () => groups.every((g) => g.length >= size) || !pool.length;
    const board = (myTurn) => {
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">${size === 2 ? "Reto por parejas" : "Reto por grupos"} · eligen las capitanas</p>
          <h3>${myTurn ? "Te toca elegir" : "Las capitanas eligen por turnos"}</h3>
          <p class="muted">Capitanas ${byMini ? "las ganadoras del minirreto" : "por cómo quedaron el capítulo anterior"}: ${caps.map((c) => `<b>${esc(nm(c))}</b>`).join(", ")}. Cada una elige a una por turno.</p>
          <div class="groups-grid">${groups.map((g, i) => `<div class="group-col ${g.includes(S.queen) ? "mine" : ""} ${i === turn % nG && !full() ? "on" : ""}" style="--i:${i}"><b>${groupWord(size)} ${GROUP_NAMES[i % GROUP_NAMES.length]}</b>${g.map((q) => `<span><i style="background-image:url('${photo(q)}')"></i>${esc(nm(q))}${q === caps[i] ? " 👑" : ""}</span>`).join("")}</div>`).join("")}</div>
          ${log.length ? `<p class="muted">${esc(log[log.length - 1])}</p>` : ""}
          ${myTurn ? `<div class="hub-grid">${pool.map((q, i) => `<button class="hub-q ${relOf(q) >= 2 ? "ally" : relOf(q) <= -2 ? "enemy" : ""}" style="--i:${i}" data-id="${q.id}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span><small>${relLabel(q)}</small>${roleChip(q)}</button>`).join("")}</div>` : `<div class="ia-dots"><i></i><i></i><i></i></div>`}
        </div>`;
    };
    const step = () => {
      if (full()) {
        // Las que sobren van a los grupos más pequeños
        pool.splice(0).forEach((q) => groups.slice().sort((a, b) => a.length - b.length)[0].push(q));
        const mine = groups.find((g) => g.includes(S.queen));
        return finishGroups(groups, mine);
      }
      const i = turn % nG, cap = caps[i];
      if (groups[i].length >= size) { turn++; return step(); }
      if (cap === S.queen) {
        board(true);
        body().querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => {
          const q = qById(b.dataset.id);
          pool.splice(pool.indexOf(q), 1);
          groups[i].push(q);
          changeRel(q, 1);
          log.push(`Eliges a ${q.name}.`);
          turn++;
          step();
        }));
        return;
      }
      const q = pool.slice().sort((a, b) => wantOf(cap, b) - wantOf(cap, a))[0];
      pool.splice(pool.indexOf(q), 1);
      groups[i].push(q);
      if (q === S.queen) changeRel(cap, 1);
      log.push(`${cap.name} elige a ${nm(q) === "Tú" ? "ti" : q.name}.`);
      turn++;
      board(false);
      setTimeout(step, 700);
    };
    step();
  }
  // Nota de la semana: reto + pasarela
  function closeReto(raw, bonus, titulo, onScore) {
    return (walk) => {
      S.lastParts = { reto: Math.round(raw), pasarela: walk === null ? null : Math.round(walk) };
      const total = walk === null ? raw : raw * 0.65 + walk * 0.35;
      const final = Math.round(clamp(total + bonus, 0, 100));
      if (!onScore) checkpoint("scored", { score: final, titulo, tipo: S.curTipo, parts: S.lastParts, bonus, team: S.team ? S.team.map((q) => q.id) : null, cGroups: S.cGroups || null });
      (onScore || results)(final, titulo);
    };
  }
  function challengeIntro(reto, titulo, tipo, onScore) {
    if (!onScore) flowGo("reto");
    S.curPieces = null;
    S.ballCtx = null;
    S.weekProd = null;
    const calma = jgCalm(), jug = !calma && JG_TXT[tipo] ? JG_TXT[tipo] : null;
    [mxSnatch, mxActing, mxRusical, mxGirlGroups, mxMateriales, mxMakeover, mxImpro, mxPublicidad, mxRoast].forEach((f) => (f.classic = false));
    body().innerHTML = `
      <div class="story-card intro">
        <img class="story-queen" src="${sprite(S.queen)}" alt="">
        <div>
          <p class="eyebrow">${S.cGroups && S.team ? `${S.team.length === 1 ? "Tu pareja" : "Tu grupo"}: ${S.team.map((q) => esc(q.name)).join(" y ")}` : S.team ? `Equipo Rosa · ${S.team.length + 1} reinas` : `Quedan ${S.rivals.length + 1} reinas`}</p>
          <h3>${esc(titulo)}</h3>
          <p>${jug ? jug[0] : reto.desc}</p>
          ${S.rivals.length + 1 === 5 && !asLike(twistOf()) ? `<p class="twist-note">🎟️ Último reto antes de la final: la ganadora se lleva un pase directo a la gran final y no tendrá que pasar por la Súper Lalaparuza.</p>` : ""}
          <p class="muted">🎮 ${jug ? jug[1] : reto.ctrl}</p>
          ${reto.attrs ? `<p class="attr-row">Cuentan: ${attrChips(reto.attrs)}${reto.attrsNote ? ` ${reto.attrsNote}` : ""}</p>` : ""}
          ${JG_TXT[tipo] ? jgModoHTML() : ""}
          <button class="btn btn-primary" id="story-go">¡Empezar!</button>
        </div>
      </div>`;
    jgModoBind(body(), () => challengeIntro(reto, titulo, tipo, onScore));
    $("#story-go").addEventListener("click", () => {
      body().innerHTML = `<div id="story-play"></div>`;
      if (reto.noRunway) S.lastLook = null; // el look del reto es el de esta semana
      if (reto.noRunway && S.runwayBonus) { S.advice += 6; S.runwayBonus = 0; }
      Music.play("reto");
      reto.run($("#story-play"), (raw) => {
        cleanup = null;
        if (typeof window.__forceScore === "number") raw = window.__forceScore; // solo pruebas
        Music.stop();
        if (raw >= 95) Achievements.unlock("perfecta");
        const pactB = S.team ? S.team.filter((q) => S.pacts && S.pacts[q.id]).length * 3 : 0;
        const bonus = clamp(relBonus() + S.advice - (S.helped ? 4 : 0) + pactB, -BALANCE.bonusMax, BALANCE.bonusMax);
        S.lastBonus = bonus;
        const close = closeReto(raw, bonus, titulo, onScore);
        if (reto.noRunway || onScore) return close(null);
        // Punto de control antes de la pasarela: se puede repetir solo la pasarela
        checkpoint("runway", { raw, bonus, titulo, tipo: S.curTipo, team: S.team ? S.team.map((q) => q.id) : null, cGroups: S.cGroups || null });
        runway(close);
      });
    }, { once: true });
  }
  // Después del reto, Supremme anuncia la pasarela: «La categoría es...»
  function catAnnounce(cat, then) {
    const TH = (typeof TEMAS_PASARELA !== "undefined" ? TEMAS_PASARELA : []).find((t) => t.n === cat);
    setSet("stage");
    // Como en el programa: solo habla Supremme
    const lines = [
      ["host", `${pick1(["Esta semana veremos en pasarela...", "Reinas, esta semana en pasarela veremos...", "La categoría de esta semana es..."])} ¡«${cat}»!${TH && TH.d ? ` ${TH.d}` : ""}`],
      ["host", "Racers, enciendan sus motores... ¡y que gane la mejor drag queen!"],
    ];
    dialog(lines, ctxWith(S.queen), () => then && then());
  }
  // La pasarela de cada semana, con su categoría
  function runway(then) {
    flowGo("pasarela");
    setSet("stage");
    // Pasarela temática (si hay fotos para ella)
    const temas = (typeof TEMAS_PASARELA !== "undefined" ? TEMAS_PASARELA : []);
    S.usedThemes = S.usedThemes || [];
    let tema = null;
    const planned = S.runwayPlan && S.runwayPlan[S.runwayIdx || 0];
    if (planned && !window.__forceTheme) {
      S.runwayIdx = (S.runwayIdx || 0) + 1;
      tema = temas.find((t) => t.n === planned) || null;
      if (tema) CAT_TAG[tema.n] = tema.tag;
    } else if (temas.length) {
      const fresh = temas.filter((t) => !S.usedThemes.includes(t.id));
      tema = (window.__forceTheme && temas.find((t) => t.id === window.__forceTheme)) || pick1(fresh.length ? fresh : temas);
      S.usedThemes.push(tema.id);
      CAT_TAG[tema.n] = tema.tag;
    }
    const cat = tema ? tema.n : planned && !window.__forceTheme ? planned : pick1(CATEGORIAS);
    S.runwayCat = cat;
    catAnnounce(cat, () => runwayCard(cat, tema, then));
  }
  function runwayCard(cat, tema, then) {
    body().innerHTML = `
      <div class="story-card intro">
        <img class="story-queen" src="${sprite(S.queen)}" alt="">
        <div>
          <p class="eyebrow">👠 Pasarela de la semana</p>
          <h3>${tema ? "Temática" : "Categoría"}: «${esc(cat)}»</h3>
          ${tema ? `<p><i>${esc(tema.d)}</i></p>` : ""}
          <p>${(S.prepLooks || {})[cat] ? "Tu look ya está preparado desde casa. Antes de salir podrás revisarlo y cambiar lo que quieras: el jurado decidirá si encaja." : "Prepara el look con lo que tienes en tu armario: look, peluca, tacones y toque final. Elige lo que creas que mejor cuenta la temática: el jurado decidirá si encaja."} El movimiento (👣) ayuda en el desfile.</p>
          <p class="muted">🎮 Clic o teclas 1, 2, 3 y 4 · ${attrChips(["moda", "costura", "carisma"])}</p>
          <button class="btn btn-primary" id="story-go">¡A la pasarela!</button>
        </div>
      </div>`;
    Music.play("reto");
    $("#story-go").addEventListener("click", () => {
      body().innerHTML = `<div id="story-play"></div>`;
      runRunwayNew($("#story-play"), cat, (walk) => {
        cleanup = null;
        if (typeof window.__forceScore === "number") walk = window.__forceScore;
        Music.stop();
        const score = clamp(walk + (S.runwayBonus || 0), 0, 100);
        rivalsGallery(cat, () => then(score));
      });
    }, { once: true });
  }

  // ---------------- Así han desfilado las demás ----------------
  // Cada rival lleva un look del armario: las que van a ir bien, piezas que encajan con la categoría;
  // las flojas, piezas que no. No se enseña ninguna nota: eso lo dice el jurado.
  const SLOTS_LOOK = [["look", "👗", "Look"], ["peluca", "💇", "Peluca"], ["zapatos", "👠", "Tacones"], ["acc", "💄", "Toque final"]];
  function rivalOutfit(q, cat, used) {
    const nota = DFTC.lookRival(q.id, S.ep) / 100;
    let h = 11;
    for (const c of `${q.id}:${S.ep}:${cat}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const out = {};
    SLOTS_LOOK.forEach(([k], i) => {
      const rvCat = !!(TEMAS_PASARELA.find((t) => t.n === cat) || {}).rv;
      const pool = (ARMARIO[k] || []).filter((it) => !String(it.id).startsWith("hecho-") && !used.has(it.id) && (k !== "look" || !!it.rv === rvCat));
      if (!pool.length) return;
      const ranked = pool.map((it) => [fitScore(k, it, cat), it]).sort((a, b) => b[0] - a[0]);
      // Bien: entre las que mejor encajan; regular: por el medio; floja: de las que no pegan
      const n = ranked.length;
      const [a, b] = nota >= 0.75 ? [0, Math.min(n, 6)] : nota >= 0.55 ? [Math.floor(n * 0.15), Math.floor(n * 0.5)] : [Math.floor(n * 0.6), n];
      const span = Math.max(1, b - a);
      const it = ranked[Math.min(n - 1, a + ((h >>> (i * 3)) % span))][1];
      out[k] = it;
      if (k === "look") used.add(it.id);
    });
    return out;
  }
  function rivalsGallery(cat, done) {
    const rivals = S.rivals.filter((q) => q && !(S.out || []).includes(q));
    if (!rivals.length) return done();
    const used = new Set(Object.values((S.prepLooks || {})[cat] || {}).map((x) => x && x.id).filter(Boolean));
    const looks = rivals.map((q) => ({ q, o: rivalOutfit(q, cat, used) }));
    const per = () => (document.body.classList.contains("portrait") ? 1 : 3);
    let page = 0;
    const card = ({ q, o }) => `
      <div class="rg-card">
        <div class="rg-who"><i style="background-image:url('${photo(q)}')"></i><b>${esc(q.name)}</b></div>
        <div class="rg-look">${o.look ? `<img src="${pieceImg(o.look.id)}" alt="${esc(o.look.n)}">` : ""}</div>
        <p class="rg-name">${o.look ? esc(o.look.n) : ""}</p>
        <ul class="rg-pieces">${SLOTS_LOOK.slice(1).map(([k, ic, nm]) => (o[k] ? `<li title="${esc(nm)}: ${esc(o[k].n)}"><img src="${pieceImg(o[k].id)}" alt=""><span>${ic} ${esc(o[k].n)}</span></li>` : "")).join("")}</ul>
      </div>`;
    const draw = () => {
      const P = per(), pages = Math.ceil(looks.length / P);
      page = clamp(page, 0, pages - 1);
      body().innerHTML = `
        <div class="story-card rg">
          <p class="eyebrow">👠 «${esc(cat)}» · así han desfilado las demás</p>
          <div class="rg-row">${looks.slice(page * P, page * P + P).map(card).join("")}</div>
          <div class="rg-nav">
            <button class="btn btn-ghost" id="rg-prev" ${page ? "" : "disabled"} aria-label="Anteriores">‹</button>
            <span>${page + 1} / ${pages}</span>
            <button class="btn btn-ghost" id="rg-next" ${page < pages - 1 ? "" : "disabled"} aria-label="Siguientes">›</button>
          </div>
          <button class="btn btn-primary" id="rg-done">Al veredicto</button>
        </div>`;
      $("#rg-prev").addEventListener("click", () => { page--; draw(); });
      $("#rg-next").addEventListener("click", () => { page++; draw(); });
      $("#rg-done").addEventListener("click", done);
      const row = body().querySelector(".rg-row");
      let x0 = null;
      row.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      row.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { page += dx < 0 ? 1 : -1; draw(); } }, { passive: true });
    };
    draw();
  }

  // Resultado de la semana: todo sale de las notas del día (nada predefinido)
  function results(myScore, titulo) {
    const lalaFin = S.curTipo === "lalaparuza" && S.lalaRes && S.lalaRes.ep === S.ep && S.lalaRes.done;
    // Lalaparuza: del torneo, al último duelo. La que pierde se va (sin críticas ni Untucked) (#44)
    const ultimoDuelo = !!lalaFin && lalaDirecta();
    flowGo(ultimoDuelo ? "torneo" : "llamada");
    setSet("panel");
    let sc = {};
    if (S.phase && S.phase.ep === S.ep && S.phase.sc) sc = { ...S.phase.sc };
    S.rivals.forEach((q) => { if (sc[q.id] == null) sc[q.id] = rivalScore(q); });
    if (sc.__dado == null && typeof window.__forceScore !== "number") {
      // El jurado te mira con lupa si ya has ganado (no en la Lalaparuza, que sale del cuadro)
      const pen = S.curTipo === "lalaparuza" ? 0 : exigencia();
      if (pen) { myScore = clamp(myScore - pen, 0, 100); if (!S.meOut && myWins() >= 2 && Math.random() < 0.5) Toast.show("🔍 El jurado te mira con lupa", "Ya has ganado: de ti esperan más"); }
      // Lo que le caes al jurado (por cómo les has contestado otras semanas) pesa un poco
      const sim = DFTC.jueces.bonoSim(S.jueces);
      if (sim && !S.mp) myScore = clamp(myScore + sim, 0, 100);
      let d = myDado(myScore);
      // Si el jurado ya te valoró en directo, el dado solo matiza: no puede convertir unas críticas buenísimas en un desastre
      if (S.liveEp === S.ep) d = clamp(d, myScore - 8, myScore + 6);
      sc.__dado = d;
    }
    if (sc.__dado != null) myScore = sc.__dado;
    // Segunda Oportunidrag: la nota es de la pareja (la reina y su eliminada)
    if (S.curTipo === "repescaStand" && S.rp && S.rp.ep === S.ep && !sc.__rp) {
      sc.__rp = 1;
      S.rivals.forEach((q) => { const o = S.rp.pairs[q.id]; if (o && S.rp.ps[o] != null) sc[q.id] = Math.round(sc[q.id] * 0.6 + S.rp.ps[o] * 0.4); });
      const mo = S.rp.pairs.me;
      if (mo && S.rp.ps[mo] != null) sc.__me = Math.round(myScore * 0.65 + (typeof window.__forceScore === "number" ? window.__forceScore : S.rp.ps[mo]) * 0.35);
    }
    // Jueza invitada: mueve la nota según cómo haya salido lo suyo (el reto o la pasarela), a ti y a las demás
    const INV = S.inv && S.inv.ep === S.ep && !lalaFin && S.curTipo !== "repescaStand" ? DFTC.invitadaPorId(S.inv.id) : null;
    if (INV && !sc.__inv) {
      sc.__inv = 1;
      const pas = INV.area === "pasarela", P = S.lastParts || {}, mia = typeof window.__forceScore === "number" ? window.__forceScore : pas && P.pasarela != null ? P.pasarela : P.reto != null ? P.reto : myScore;
      S.inv.ef = { me: DFTC.efectoInvitada(mia, S.inv.foco || 1) };
      S.rivals.forEach((q) => { const ef = (S.inv.ef[q.id] = DFTC.efectoInvitada(pas ? DFTC.lookRival(q.id, S.ep) : sc[q.id])); sc[q.id] = clamp(sc[q.id] + ef, 0, 99); });
      sc.__me = clamp(myScore + S.inv.ef.me, 0, 100);
    }
    if (sc.__me != null) myScore = sc.__me;
    // Lalaparuza: la clasificación sale del cuadro del torneo (sin dado ni bonus)
    const LR = lalaFin ? S.lalaRes : null;
    if (LR) {
      S.rivals.forEach((q) => { if (LR.score[q.id] != null) sc[q.id] = LR.score[q.id]; });
      myScore = LR.score.me;
      sc.__dado = myScore;
    }
    // All Stars por brackets: las aliadas se valoran en pareja (salvo que una haya hundido a la otra)
    if (twistOf() === "brackets" && S.al && S.al.ep === S.ep && !S.cGroups && !sc.__al) {
      sc.__al = 1;
      const v = (k) => (k === "me" ? myScore : sc[k]);
      const ra = (k) => retoAttrOf(brQ(k));
      S.al.sep = [];
      S.al.pairs.forEach((p) => {
        if (p.length < 2 || p.some((k) => v(k) == null)) return;
        const [a, b] = p;
        const r = DFTC.alianzas.notaEnPareja(clamp(v(a) + DFTC.alianzas.ayudaAliada(ra(a), ra(b)), 0, 99), clamp(v(b) + DFTC.alianzas.ayudaAliada(ra(b), ra(a)), 0, 99));
        [[a, r.a], [b, r.b]].forEach(([k, x]) => { if (k === "me") { sc.__me = x; myScore = x; } else sc[k] = x; });
        if (r.separadas) S.al.sep.push(p);
      });
    }
    // All Stars en parejas: lo que a una le falta lo pone la otra (la mejor de las dos en el reto echa una mano)
    if (pjOn() && !sc.__pj) {
      sc.__pj = 1;
      const ra = (k) => retoAttrOf(pjQ(k));
      const v = (k) => (k === "me" ? myScore : sc[k]);
      pjPairs().forEach(([a, b]) => {
        if (v(a) == null || v(b) == null) return;
        // El reto lo hacen juntas: las dos sacan la misma nota (la media, con la ayuda de la que mejor se le da)
        const xa = v(a) + DFTC.alianzas.ayudaAliada(ra(a), ra(b)), xb = v(b) + DFTC.alianzas.ayudaAliada(ra(b), ra(a));
        const m = clamp(Math.round((xa + xb) / 2), 0, 99);
        // Lo que ha hecho cada una por su cuenta (el jurado lo dice en las críticas: quién ha hundido a quién)
        S.pjInd = S.pjInd && S.pjInd.ep === S.ep ? S.pjInd : { ep: S.ep, sc: {} };
        S.pjInd.sc[a] = Math.round(xa); S.pjInd.sc[b] = Math.round(xb);
        // La trayectoria de cada una (decide si en la final se corona a las dos o solo a una)
        S.pjTray = S.pjTray || {};
        [[a, xa], [b, xb]].forEach(([k, x]) => { S.pjTray[k] = S.pjTray[k] || {}; S.pjTray[k][S.ep] = Math.round(x); });
        [a, b].forEach((k) => { if (k === "me") { myScore = m; sc.__me = m; } else sc[k] = m; });
      });
    }
    if (S.phase && S.phase.ep === S.ep && !S.phase.sc) { S.phase.sc = { ...sc }; save(); }
    let teamLine = "";
    let winTeam = null;
    const teamOf = {};
    // Nombre de cada equipo: el de su banda si lo tiene (Girl Groups); si no, Rosa (el tuyo) y Oro
    const band = S.gg && S.gg.ep === S.ep && S.gg.band ? S.gg.band : null;
    const teamName = (mine) => (band ? `«${mine ? band : ggRival()}»` : mine ? "Equipo Rosa" : "Equipo Oro");
    if (S.team && !S.cGroups && (RETOS[S.curTipo] || {}).team) {
      const A = [S.queen, ...S.team], B = S.rivals.filter((q) => !S.team.includes(q));
      const val = (q) => (q === S.queen ? myScore : sc[q.id]);
      const avg = (T) => T.reduce((a, q) => a + val(q), 0) / Math.max(1, T.length);
      const aWins = avg(A) >= avg(B);
      A.forEach((q) => (teamOf[q.id] = "rosa"));
      B.forEach((q) => (teamOf[q.id] = "oro"));
      winTeam = new Set(aWins ? A : B);
      if ((aWins ? B : A).length < 2) winTeam = null;
      (aWins ? A : B).forEach((q) => (q === S.queen ? (myScore = Math.min(100, myScore + 8)) : (sc[q.id] = Math.min(99, sc[q.id] + 8))));
      teamLine = `<p class="gold">${aWins ? `🏆 ¡Tu ${band ? "banda" : "equipo"}, ${esc(teamName(true))}, gana el reto por equipos! +8` : `${esc(teamName(false))} gana el reto por equipos.`}</p>`;
    }
    // Retos por equipos: el jurado salva y nomina por bloques (ganan las del equipo ganador, el bottom sale del perdedor)
    // Segunda Oportunidrag: la maestra de ceremonias no compite
    const mcQ = S.curTipo === "repescaStand" && S.flags.immune && S.flags.immune !== "me" ? qById(S.flags.immune) : null;
    if (mcQ) mark(mcQ, "MC");
    let rows = [{ q: S.queen, s: myScore, me: true }, ...S.rivals.filter((q) => q !== mcQ).map((q) => ({ q, s: sc[q.id] }))].sort((a, b) => (winTeam ? (winTeam.has(b.q) ? 1 : 0) - (winTeam.has(a.q) ? 1 : 0) : 0) || b.s - a.s);
    // Reto por grupos: se ordena por la media de cada grupo; dentro, por la nota de cada una
    let groupOf = null, nGroups = 0, groupLabels = null;
    if (S.cGroups) {
      const byK = new Map(rows.map((r) => [keyOf(r.q), r]));
      // Cada grupo con su nombre (el que se le dio al formarlos: Pareja Rosa, Grupo Oro...)
      // En Girl Groups, cada grupo es una banda: la tuya con el nombre que le pusisteis y las demás con el suyo
      const gLabel = (g, i) => pjOn() ? pjNameOf(g) : (band && S.curTipo === "equipos" ? `«${g.includes(keyOf(S.queen)) ? band : ggBandOf(i)}»` : `${groupWord(S.cSize || g.length)} ${GROUP_NAMES[i % GROUP_NAMES.length]}`);
      const G = S.cGroups.map((g, i) => Object.assign(g.map((k) => byK.get(k)).filter(Boolean), { label: gLabel(g, i) })).filter((g) => g.length);
      if (G.length >= 2) {
        G.forEach((g) => (g.avg = g.reduce((a, r) => a + r.s, 0) / g.length));
        G.sort((a, b) => b.avg - a.avg).forEach((g) => g.sort((a, b) => b.s - a.s));
        rows = G.flat();
        groupOf = new Map();
        G.forEach((g, gi) => g.forEach((r) => groupOf.set(r, gi)));
        groupLabels = G.map((g) => g.label);
        nGroups = G.length;
      }
    }
    // Bloques del reto en grupo: primero se valora y se anuncia cada grupo, luego a cada reina
    let blocks = null;
    if (groupOf) {
      blocks = [];
      rows.forEach((r) => { const gi = groupOf.get(r); (blocks[gi] = blocks[gi] || { rows: [], gi, name: groupLabels && groupLabels[gi] }).rows.push(r); });
    } else if (winTeam) {
      const W = rows.filter((r) => winTeam.has(r.q)), L = rows.filter((r) => !winTeam.has(r.q));
      const tn = (list) => teamName(teamOf[list[0].q.id] === "rosa");
      if (W.length && L.length) blocks = [{ rows: W, gi: 0, name: tn(W) }, { rows: L, gi: 1, name: tn(L) }];
    }
    const blockName = (b) => b.name || b.rows.map((r) => (r.me ? S.queen.name : r.q.name)).join(", ").replace(/, ([^,]*)$/, " y $1");
    const blockTone = (b) => (b.gi === 0 || twistOf() === "winners" ? "top" : b.gi === blocks.length - 1 ? "low" : "mid");
    const n = rows.length;
    // Con 6 reinas o menos ya no hay salvadas: todas reciben valoración
    // En All Winners solo reciben críticas las de arriba (nunca todas)
    const allCrit = n <= 6 && twistOf() !== "winners";
    const winner = rows[0];
    const tw = twistOf();
    // Tamaño del bottom: regla compartida con el multijugador (src/core/week.ts)
    const lastGroupSize = groupOf ? rows.filter((r) => groupOf.get(r) === nGroups - 1).length : undefined;
    const nb = DFTC.bottomSize({ twist: tw, n, repescaWeek: S.curTipo === "repescaStand" && repescaNow(), lastGroupSize });
    // Primera finalista: esta semana no puede caer al bottom (se sube justo por encima)
    const immK = S.flags.immF && S.flags.immF.ep === S.ep ? S.flags.immF.key : null;
    if (immK && !groupOf) {
      const i = rows.findIndex((r) => keyOf(r.q) === immK);
      if (i >= n - nb && n - nb - 1 >= 1) { const [r] = rows.splice(i, 1); rows.splice(n - nb - 1, 0, r); }
    }
    let bottomRows = rows.slice(n - nb);
    // All Stars en parejas: al lip sync van las dos peores parejas (las cuatro)
    const pj = pjOn() && !!groupOf && nGroups >= 3;
    if (pj) bottomRows = rows.filter((r) => groupOf.get(r) >= nGroups - 2);
    // Por grupos, la primera finalista tampoco cae al bottom: entra la peor de las que quedan fuera
    if (immK && groupOf && !pj) {
      const ri = bottomRows.findIndex((r) => keyOf(r.q) === immK);
      const sub = ri >= 0 ? rows.slice().reverse().find((r) => !bottomRows.includes(r) && r !== winner && keyOf(r.q) !== immK) : null;
      if (sub) bottomRows = bottomRows.map((r, i) => (i === ri ? sub : r));
    }
    const notes = [];
    if (tw === "brackets" && S.al && S.al.ep === S.ep && (S.al.sep || []).length) notes.push(`👯 ${S.al.sep.map((p) => p.map((k) => `<b>${esc(k === "me" ? "Tú" : brQ(k).name)}</b>`).join(" y ")).join(", ")}: esta semana una ha hundido a la otra, así que el jurado os valora por separado.`);
    // El reto anterior a la Segunda Oportunidrag da inmunidad para esa semana
    if (tw === "repesca" && !S.flags.repesca && !S.meOut && n === REPESCA_AT + 1 && S.flags.immuneEp !== S.ep) {
      S.flags.immune = winner.me ? "me" : winner.q.id;
      S.flags.immuneEp = S.ep;
    }
    // La inmunidad se anuncia en el veredicto: antes delataría a la ganadora
    const immuneNote = tw === "repesca" && S.flags.immuneEp === S.ep ? (winner.me ? "🎤 <b>Ganas la inmunidad</b>: la semana que viene no compites, serás la <b>maestra de ceremonias</b>." : `🎤 <b>${esc(winner.q.name)}</b> gana la inmunidad: la semana que viene no compite, será la <b>maestra de ceremonias</b>.`) : "";
    // Salvar a una del bottom: entra la siguiente peor que no esté ya dentro
    const saveRow = (row, how) => {
      // Regla compartida con el multijugador (src/core/dinamicas.ts)
      const byK = (k) => rows.find((r) => keyOf(r.q) === k);
      const R = DFTC.rescueFromBottom({ order: rows.map((r) => keyOf(r.q)), bottom: bottomRows.map((r) => keyOf(r.q)), save: keyOf(row.q), protectedKeys: rows.filter((r) => r.protected).map((r) => keyOf(r.q)), winner: keyOf(winner.q), eligible: (k) => k !== immK });
      const next = R ? byK(R.entered) : null;
      if (!next) return false;
      row.protected = true;
      bottomRows = bottomRows.map((b) => (b === row ? next : b));
      notes.push(`${how} <b>${esc(row.q.name)}</b> se salva y <b>${esc(next.q.name)}</b> entra en el bottom.`);
      return true;
    };
    // (La reina de la suerte se saca justo antes del lip sync: ver luckMoment)
    // (Los corazones de T5 se destapan después del reparto: ver heartReveal)

    const finish = () => {
      const myPos = rows.findIndex((r) => r.me);
      const bottom = bottomRows.some((r) => r.me);
      const won = pj ? groupOf.get(rows[myPos]) === 0 : myPos === 0;
      // Al reanudar a mitad de resultados no se vuelve a sumar la semana
      const already = !!(S.phase && S.phase.ep === S.ep && S.phase.counted);
      if (!already) {
        rows.forEach((r) => {
          const k = keyOf(r.q);
          S.record[k] = (S.record[k] || 0) + (r === winner ? 3 : bottomRows.includes(r) ? 0 : 1);
          if (!r.me) S.form[r.q.id] = clamp(Math.round((S.form[r.q.id] || 0) * 0.8) + (r === winner ? 2 : bottomRows.includes(r) ? -1 : 0) + rnd(-1, 1), -8, 8);
        });
        S.points += myScore * 10 + (won ? 500 : 0);
        if (won && !asLike(tw) && tw !== "brackets") S.wins++;
        if (bottom) S.bottoms++;
        S.streak = won ? S.streak + 1 : 0;
        if (S.phase && S.phase.ep === S.ep) S.phase.counted = 1;
      }
      // Lo que delata el resultado (premios, crónica de la temporada) espera al veredicto
      const payout = () => {
        if (S.phase && S.phase.ep === S.ep && S.phase.paid) return;
        if (S.phase && S.phase.ep === S.ep) { S.phase.paid = 1; }
        logEv(`Gana el reto ${won ? S.queen.name : winner.q.name}; en el bottom: ${bottomRows.map((r) => r.q.name).join(" y ")}`);
        if (n === 5 && !asLike(tw) && S.flags.paseEp === S.ep) { S.flags.pase = keyOf(winner.q); logEv(`${winner.me ? S.queen.name : winner.q.name} gana el pase directo a la gran final`); Toast.show("🎟️ Pase directo a la final", winner.me ? "¡Es tuyo!" : `Para ${winner.q.name}`); }
        if (n === 6 && !asLike(tw) && tw !== "brackets" && S.flags.finalistaEp === S.ep) { S.flags.immF = { key: keyOf(winner.q), ep: S.ep + 1 }; Toast.show("👑 Primera finalista", winner.me ? "¡Eres tú! La semana que viene no puedes caer al bottom" : `${winner.q.name} ya está en la final`); }
        if (won && !asLike(tw) && tw !== "brackets") { growAttr(S.curTipo === "talento" ? talentoDe(S.queen).attrs[0] : ((RETOS[S.curTipo] || {}).attrs || [])[0]); earn(300, "Ganas el reto de la semana"); }
        else if (myPos <= 2 && !bottom) earn(80, "Entre las mejores de la semana");
        if (won && !asLike(tw) && tw !== "brackets") meWonReto();
        if (bottom) meInBottom();
        if (S.streak >= 3) Achievements.unlock("racha");
        traitPeek.forEach((f) => f());
        if (S.phase && S.phase.ep === S.ep) save();
      };
      const top2 = rows.slice(0, 2);
      const traitPeek = [];
      rows.forEach((r, k) => {
        if (r.me) return;
        if (k <= 1 && fortToca(r.q) && Math.random() < 0.6) traitPeek.push(() => learnTrait(r.q, "fort", "Lo has visto en el reto"));
        if (k >= n - 3 && debToca(r.q) && Math.random() < 0.6) traitPeek.push(() => learnTrait(r.q, "deb", "Lo has visto en el reto"));
      });
      // Las posiciones se deciden ya, pero no se apuntan en el track record hasta el veredicto (después del Untucked)
      const labs = new Map();
      let marked = false;
      const applyMarks = () => { if (marked) return; marked = true; rows.forEach((r) => mark(r.q, labs.get(r))); payout(); };
      // Etiquetas de la semana: regla compartida con el multijugador (src/core/week.ts)
      const L = DFTC.weekLabels(rows.map((r) => ({ key: keyOf(r.q), protected: !!r.protected, group: groupOf ? groupOf.get(r) : undefined })), {
        twist: tw, nb, bottom: bottomRows.map((r) => keyOf(r.q)),
        nGroups: groupOf ? nGroups : undefined, pairs: !!groupOf && S.cSize === 2,
        blocks: blocks ? blocks.map((b) => b.rows.map((r) => keyOf(r.q))) : undefined,
        blocked: S.block && S.block.ep === S.ep ? S.block.id : null,
      });
      rows.forEach((r, k) => labs.set(r, L[k]));
      // All Stars en parejas: gana la pareja entera y las dos peores parejas van al lip sync
      if (pj) rows.forEach((r) => { const gi = groupOf.get(r); labs.set(r, gi === 0 ? "WIN" : gi >= nGroups - 2 ? "BTM2" : gi === 1 && nGroups >= 5 ? "HIGH" : "SAFE"); });
      const labOf = labs;
      const nm = (r) => esc(r.me ? "Tú" : r.q.name);
      const faces = (list, cls = "") => `<div class="call-faces ${cls}">${list.map((r, k) => `<span class="${r.me ? "me" : ""}" style="--i:${k}"><i style="background-image:url('${photo(r.q)}')"></i>${nm(r)}</span>`).join("")}</div>`;
      // Con 6 o menos todas reciben valoración: nadie se salva antes de la crítica
      // Desordenadas: que el orden no delate quién va arriba o abajo
      const safe = allCrit ? [] : shuffle(rows.filter((r) => labOf.get(r) === "SAFE"));
      const judged = shuffle(allCrit ? rows.slice() : rows.filter((r) => labOf.get(r) !== "SAFE"));
      const meRow = rows.find((r) => r.me);
      const meSafe = !allCrit && labOf.get(meRow) === "SAFE";
      const safeFirst = Math.random() < 0.5;
      // «Ya no hay salvadas» se explica solo la primera semana que pasa
      const firstAll = allCrit && !S.flags.noSafe;
      if (allCrit) S.flags.noSafe = 1;
      const safeTxt = `<p>${safe.length ? `${safe.map(nm).join(", ")}: <b>estáis salvadas</b>. Podéis volver al backstage.` : allCrit ? (firstAll ? `Quedáis ${n}: a partir de ahora <b>todas recibís valoración</b>.` : "Todas recibís valoración.") : "Esta semana no se salva nadie de antemano."}</p>${safe.length ? faces(safe, "safe") : ""}`;
      const judgedTxt = allCrit
        ? `<p>${judged.map(nm).join(", ")}: esta semana <b>todas recibís la valoración del jurado</b>.</p>${faces(judged)}`
        : tw === "winners" ? `<p>${judged.map(nm).join(", ")}: <b>esta semana recibís las críticas del jurado</b>.</p>${faces(judged)}` : `<p>${judged.map(nm).join(", ")}... <b>sois las mejores y las peores del programa de hoy</b>.</p>${faces(judged)}`;
      header();
      Music.play("tension");
      body().innerHTML = `
        <div class="story-card call">
          <p class="eyebrow">${esc(titulo)} · la pasarela ha terminado</p>
          <h3>Supremme tiene algo que deciros...</h3>
          ${notes.map((t) => `<p class="twist-note">${t}</p>`).join("")}
          ${allCrit ? (firstAll ? `<p>Quedáis ${n}: a partir de ahora ya no hay salvadas.</p>` : "") + judgedTxt : safeFirst && safe.length ? safeTxt + judgedTxt : judgedTxt + (safe.length ? `<p>Las demás, <b>estáis a salvo</b>.</p>${faces(safe, "safe")}` : "")}
          <p class="call-me">${meSafe ? "✨ Estás a salvo esta semana." : "👀 Te toca escuchar al jurado."}</p>
          <button class="btn btn-primary" id="story-next">Continuar</button>
        </div>`;
      // Valoraciones solo a las mejores y peores
      const RIVAL_TOP = ["{n}, hoy has estado a otro nivel.", "{n}, me ha encantado. Así, sí.", "{n}, eso es lo que quiero ver cada semana."];
      const RIVAL_LOW = ["{n}, hoy no te he reconocido.", "{n}, te ha faltado de todo esta semana.", "{n}, esperaba muchísimo más de ti."];
      const othersCrit = () => {
        const others = shuffle(judged.filter((r) => !r.me)).slice(0, 3);
        return others.map((r) => [pick1(["judge", "host", "ambrossi", "calvo"]), pick1(["WIN", "HIGH", "TOP2", "BTOP"].includes(labOf.get(r)) ? RIVAL_TOP : RIVAL_LOW).replace("{n}", r.q.name)]);
      };
      // Cada reina que recibe valoración escucha su crítica: del reto y de la pasarela (sin notas ni posiciones)
      const rivalCrit = async () => {
        const others = shuffle(judged.filter((r) => !r.me));
        if (!others.length) return [];
        const lvl = (r) => { const l = labOf.get(r); return l === "WIN" || l === "TOP2" || l === "BTOP" ? "muy buena" : l === "HIGH" ? "buena" : /^BTM/.test(l) ? "muy floja" : l === "LOW" ? "floja" : "correcta"; };
        const nivel = (r) => { const l = labOf.get(r); return twistOf() === "winners" || ["WIN", "TOP2", "BTOP", "HIGH"].includes(l) ? "top" : /^BTM|LOW/.test(l) ? "low" : "mid"; };
        const runwayCat = (RETOS[S.curTipo] || {}).noRunway ? null : S.lastLook && S.lastLook.cat;
        let ai = null;
        if (IA.ready()) {
          aiWait("El jurado está deliberando...");
          ai = await IA.chat(
            `Escribes las críticas del jurado de Drag Race España a cada reina. Supremme de Luxe (teatral, cariñosa pero exigente) habla sobre todo del reto, Ana Locking (moda, técnica, directa) sobre todo de la pasarela y el look, aunque las dos pueden comentar las dos cosas. Los Javis (Javier Ambrossi y Javier Calvo) también son jueces y a veces dan su valoración. Son SOLO valoraciones: nunca digas posiciones ni resultados (ni ganadora, ni mejores, ni peores, ni bottom, ni lip sync, ni a salvo), ni felicites, ni des notas ni números. ${aiSeason()}`,
            `Reto de esta semana: ${S.curTitulo || S.epNames[S.ep] || "reto"}. ${weekTxt()} Ojo: lo que hizo ${S.queen.name} (su producto, personaje o tema) es SOLO suyo; cada una de estas reinas hizo su propia versión del reto, así que no les atribuyas lo de ${S.queen.name}. ${runwayCat ? `Pasarela: «${runwayCat}».` : "Esta semana no hay pasarela aparte: habla del look con el que presentó el reto."}
${blocks ? `Es un reto en grupo. Cómo ha quedado cada grupo, de mejor a peor (no lo digas, pero que el tono sea coherente): ${blocks.map((b) => blockName(b)).join(" > ")}. ` : ""}${twistOf() === "winners" ? "Esto es un All Winners: solo se valora a las mejores de la semana y TODAS las críticas son positivas (nada negativo). " : ""}Reinas (valoración global de cada una): ${others.map((r) => `${r.q.name} (${lvl(r)})`).join("; ")}.
Orden real de esta semana, de mejor a peor (no lo digas, pero que el tono sea coherente: la de arriba suena claramente mejor que las de abajo): ${rows.map((r) => (r.me ? S.queen.name : r.q.name)).join(" > ")}.
Para cada una escribe "reto" (lo que le dice Supremme sobre su reto, concreto, máximo 22 palabras), "pasarela" (lo que le dice Ana sobre su look, inventa un look concreto que encaje con la categoría, máximo 22 palabras) y, solo en algunas, "javis" (un comentario de los Javis, máximo 18 palabras). Dirígete a ella por su nombre. Que cada crítica sea distinta.
Devuelve JSON {"criticas":[{"reina":"nombre","reto":"...","pasarela":"...","javis":"..."}]}`,
            { json: true, max: 1600, temp: 0.85, timeout: 30000 },
          );
        }
        const list = (ai && Array.isArray(ai.criticas) ? ai.criticas : []);
        return others.map((r) => {
          const c = list.find((x) => x && str(x.reina) === r.q.name);
          const named = (t) => t;
          const intro = ["host", `Hablamos con ${r.q.name}.`];
          if (c && str(c.reto) && str(c.pasarela)) return [intro, ["host", named(IA.clean(str(c.reto)))], ["judge", IA.clean(str(c.pasarela))], ...(str(c.javis) ? [[pick1(["ambrossi", "calvo"]), IA.clean(str(c.javis))]] : [])];
          const bank = DFTC.bancoReto(S.curTipo)[nivel(r)];
          const cap = (t) => t.replace(/\{yo\}/g, r.q.name).replace(/^./, (c) => c.toUpperCase());
          return [intro, ["host", cap(pickFresh(bank))], ["judge", cap(pickFresh(JURADO.pasarela[twistOf() === "winners" ? "top" : DFTC.nivelNota(DFTC.lookRival(r.q.id, S.ep))]).replace(/^(y |por cierto, )/i, ""))], ...(Math.random() < 0.35 ? pickFresh(JAVIS.critica[nivel(r)]).map(([k, t]) => [k, t.replace(/\{yo\}/g, r.q.name)]) : [])];
        });
      };
      // Reto en grupo: el jurado valora primero cada grupo en bloque
      const GRUPO_CRIT = {
        top: [[["host", "{g}: como grupo habéis funcionado de maravilla. Se notaba que había un plan."], ["judge", "Y el conjunto tenía una idea clara. Ninguna se ha quedado atrás."]],
          [["host", "{g}: eso es un grupo. Química, ritmo y todas a la misma altura."], ["judge", "Visualmente erais una unidad. Así se presenta un reto en grupo."]]],
        mid: [[["host", "{g}: como grupo habéis cumplido, pero os faltaba algo para destacar."], ["judge", "Había cosas buenas, pero el conjunto no terminaba de cuadrar."]],
          [["host", "{g}: correcto, sin más. Esperaba un poco más de chispa de vosotras juntas."], ["judge", "Cada una ha hecho lo suyo, pero no os he visto como grupo."]]],
        low: [[["host", "{g}: como grupo no ha funcionado. Cada una iba por su lado."], ["judge", "El conjunto no se sostenía. Faltaba una idea común."]],
          [["host", "{g}: lo siento, pero como grupo ha sido de lo más flojo de la noche."], ["judge", "Se notaba que no os habíais puesto de acuerdo. Y eso en el escenario se ve."]]],
      };
      const blockCrit = () => {
        if (!blocks) return [];
        const list = blocks.filter((b) => allCrit || b.rows.some((r) => judged.includes(r)));
        if (!list.length) return [];
        // Por parejas, el jurado habla de la pareja (no del grupo)
        const dos = S.cSize === 2 ? (t) => t.replace(/como grupo/g, "como pareja").replace("eso es un grupo", "eso es una pareja").replace("un reto en grupo", "un reto en pareja").replace("un grupo", "una pareja") : (t) => t;
        return [["host", S.cSize === 2 ? "Vamos a empezar por las parejas." : "Vamos a empezar por los grupos."], ...list.flatMap((b) => pickFresh(GRUPO_CRIT[blockTone(b)]).map(([k, t]) => [k, dos(t).replace("{g}", blockName(b))])), ["host", "Y ahora, una a una."]];
      };
      // Como en el programa: «Hablamos con» a la primera reina y «Ahora hablamos con» a las siguientes
      const turnos = (ls) => { let n = 0; return ls.map(([k, t]) => (k === "host" && /^(Ahora h|H)ablamos con /.test(t) ? [k, t.replace(/^(Ahora h|H)ablamos con /, n++ ? "Ahora hablamos con " : "Hablamos con ")] : [k, t])); };
      const critStep = (sigue) => {
        flowGo("criticas");
        // La invitada: Supremme la presenta antes de las críticas y, al final, le dice una frase a cada una
        const invK = INV && S.inv.ef ? `inv-${INV.id}` : null;
        const invEntra = invK ? [["host", `Esta semana nos acompaña en el jurado... ¡${INV.n}!`], [invK, INV.entrada]] : [];
        const then = !invK ? sigue : () => {
          const L = judged.slice(0, 6).map((r) => ({ key: keyOf(r.q), nombre: r.q.name, ef: S.inv.ef[keyOf(r.q)] || 0 })), C = DFTC.criticasInvitada(INV, L, S.ep * 7 + INV.n.length, tw === "winners");
          dialog([["host", `${INV.n}, ¿qué te han parecido?`], ...L.map((x) => [invK, C[x.key]])], ctxWith(pick1(S.rivals)), sigue);
        };
        const ctx = { ...ctxWith(pick1(S.rivals)), tension: false };
        // Si algo falla al escribir las críticas, se sigue con las de siempre (nunca se queda en «deliberando»)
        rivalCrit().catch(() => []).then((rc) => {
          const bc = blockCrit();
          if (meSafe) return dialog(turnos([["host", "Reinas salvadas, al backstage. Jurado, es vuestro turno."], ...invEntra, ...bc, ...rc.flat()]), ctx, then);
          const lab = labOf.get(meRow) || "";
          // En grupo, tu crítica habla de lo que has hecho tú; el resultado lo pesa también el grupo
          let tier = /WIN|TOP2|HIGH/.test(lab) ? "top" : /BTM|LOW/.test(lab) ? "low" : "mid";
          let label = lab === "WIN" || lab === "TOP2" || lab === "BTOP" ? "muy buena" : lab === "HIGH" ? "buena" : /^BTM/.test(lab) ? "muy mala" : lab === "LOW" ? "floja" : "correcta";
          const extra = [];
          // All Stars en parejas: la nota es de la pareja, pero el jurado dice quién ha tirado de quién
          const pjI = pjOn() && S.pjInd && S.pjInd.ep === S.ep ? S.pjInd.sc : null;
          const pjM = pjI ? pjMate("me") : null;
          if (pjI && pjM && pjI.me != null && pjI[pjM] != null) {
            const mate = pjQ(pjM).name, d = pjI.me - pjI[pjM];
            const top = /WIN|TOP2|HIGH/.test(lab), low = /BTM|LOW/.test(lab);
            if (d >= 10) {
              tier = "top"; label = "muy buena a título individual";
              extra.push(["judge", low ? `{yo}, lo tuyo hoy ha sido de lo mejor de la noche. Pero esto es por parejas... y ${mate} os ha hundido a las dos.` : top ? `{yo}, hoy has tirado tú de la pareja. ${mate}, te ha llevado en volandas.` : `{yo}, tú has estado muy por encima. A ${mate} le ha faltado ponerse a tu altura.`]);
            } else if (d <= -10) {
              tier = "low"; label = "floja a título individual";
              extra.push(["judge", low ? `${mate} ha estado brillante, {yo}. Tú no: hoy has sido tú la que ha hundido a la pareja.` : top ? `{yo}, que no se te suba: esta victoria es sobre todo de ${mate}.` : `{yo}, ${mate} ha sostenido a la pareja. Tú te has quedado por detrás.`]);
            } else extra.push(["host", pick1([`Habéis ido a una, ${mate} y tú: lo bueno y lo malo, a medias.`, `${mate} y tú habéis estado a la par. Eso es una pareja.`])]);
          }
          if (blocks && !pjI) {
            const mine = blocks.find((b) => b.rows.includes(meRow));
            const pos = rows.slice().sort((a, b) => b.s - a.s).indexOf(meRow);
            const ind = pos < n * 0.34 ? "top" : pos >= n * 0.67 ? "low" : "mid";
            const gt = mine ? blockTone(mine) : "mid";
            if (ind !== tier) { tier = ind; label = ind === "top" ? "buena a título individual" : ind === "low" ? "floja a título individual" : "correcta"; }
            if (ind === "top" && gt !== "top") extra.push(["host", "{yo}, tú has estado de lo mejor de tu grupo. Pero esto era un reto en grupo, y el grupo también cuenta."]);
            else if (ind === "low" && gt === "top") extra.push(["host", "{yo}, el grupo te ha sostenido. Tú, por tu cuenta, te has quedado por debajo de tus compañeras."]);
          }
          const base = buildCritique(myScore, "none", tier);
          const k = Math.floor(rc.length / 2);
          // Tu crítica, tu réplica al juez y luego las demás reinas
          aiCritique(base, myScore, label, tier).catch(() => ({ lines: base, op: null })).then((cr) => {
            const all = turnos([...invEntra, ...bc, ...rc.slice(0, k).flat(), ...cr.lines, ...extra, ...rc.slice(k).flat()]);
            const cut = all.length - rc.slice(k).flat().length;
            const rest = all.slice(cut);
            const after = () => (rest.length ? dialog(rest, ctx, then) : then());
            dialog(all.slice(0, cut), ctx, () => (cr.op ? judgeReply(cr.op, ctx, after) : after()));
          });
        });
      };
      // Resultados en orden: ganadora, altas, bajas y bottom
      const verdict = (then) => {
        flowGo("veredicto");
        applyMarks();
        setSet("panel");
        const byLab = (f) => rows.filter((r) => f(labOf.get(r)));
        const wins = byLab((l) => l === "WIN" || l === "TOP2" || l === "BTOP");
        const highs = byLab((l) => l === "HIGH");
        const lows = byLab((l) => l === "LOW");
        const safesC = allCrit ? byLab((l) => l === "SAFE") : [];
        const btms = rows.filter((r) => bottomRows.includes(r) || /^BTM/.test(labOf.get(r) || ""));
        const myLab = labOf.get(meRow);
        header();
        body().innerHTML = `
          <div class="story-card call">
            <p class="eyebrow">${ultimoDuelo ? "🏆 Lalaparuza · el torneo ha terminado" : "Las decisiones del jurado"}</p>
            <h3>${ultimoDuelo && /^BTM/.test(myLab) ? "Te la juegas en el último duelo..." : myLab === "TOP2" || myLab === "BTOP" ? "¡Estás en el top 2! 💄" : myLab === "WIN" ? (pj ? "¡Tu pareja gana el reto! 👑" : "¡Has ganado el reto! 👑") : /^BTM/.test(myLab) ? (tw === "winners" ? "Semana floja... pero sigues" : "Vas al lip sync...") : myLab === "SAFE" ? "Estabas a salvo" : "Te salvas esta semana"}</h3>
            <div class="verdict">
              ${blocks ? `<div class="v-row win" style="--i:0"><b>🏆 ${blocks[0].name ? `Gana ${/^«/.test(blocks[0].name) ? "" : /^Pareja/.test(blocks[0].name) ? "la " : "el "}${esc(blocks[0].name)}` : "Grupo ganador"}</b>${faces(blocks[0].rows)}</div>` : teamLine}
              ${pj ? "" : `<div class="v-row win" style="--i:0"><b>${tw === "winners" ? `<img class="ll-ic" src="./images/legendary-star-sm.png?v=2" alt=""> Top 2: os jugáis la Legendary Legend Star` : tw === "allstars" ? "💄 Top 2: os jugáis el poder" : tw === "brackets" ? "🏆 Top 2: os jugáis la victoria y un punto extra" : n === 5 && S.flags.paseEp === S.ep ? "👑 Ganadora del reto y 🎟️ pase directo a la gran final" : n === 6 && tw !== "brackets" && S.flags.finalistaEp === S.ep ? "👑 Ganadora del reto y primera finalista" : "👑 Felicidrages, ganadora del reto"}</b>${tw === "winners" ? `<div class="call-faces">${wins.map((r, k) => `<span class="${r.me ? "me" : ""} ${labOf.get(r) === "TOP2" ? "ll-won" : ""}" style="--i:${k}"><i style="background-image:url('${photo(r.q)}')"></i>${nm(r)}${labOf.get(r) === "TOP2" ? `<img class="ll-badge" src="./images/legendary-star-sm.png?v=2" alt="Legendary Legend Star">` : ""}</span>`).join("")}</div>` : faces(wins)}</div>`}
              ${highs.length ? `<div class="v-row high" style="--i:1"><b>✨ Buen trabajo, estáis a salvo</b>${faces(highs)}</div>` : ""}
              ${safesC.length ? `<div class="v-row high" style="--i:1"><b>🙂 Estáis a salvo</b>${faces(safesC)}</div>` : ""}
              ${lows.length ? `<div class="v-row low" style="--i:2"><b>😬 A salvo... por los pelos</b>${faces(lows)}</div>` : ""}
              ${immuneNote ? `<p class="twist-note">${immuneNote}</p>` : ""}
              ${INV && S.inv.ef ? `<p class="twist-note">${INV.e} <b>${esc(INV.n)}</b> se ha fijado en ${esc(INV.mira)}: ${S.inv.ef.me > 0 ? `te da <b>+${S.inv.ef.me}</b>` : S.inv.ef.me < 0 ? `te quita <b>${-S.inv.ef.me}</b>` : "a ti te deja como estabas"}.</p>` : ""}
              ${btms.length ? `<div class="v-row btm" style="--i:3"><b>💔 ${ultimoDuelo ? "Último duelo: la que pierda se va a casa" : pj ? "Lo siento: las dos parejas vais al lip sync" : `Lo siento: sois el bottom ${btms.length}`}</b>${faces(btms)}</div>` : ""}
            </div>
            <button class="btn btn-primary" id="story-next">${ultimoDuelo ? "💃 Al último duelo" : "Continuar"}</button>
          </div>`;
        $("#story-next").addEventListener("click", then);
      };
      const toLipSync = () => flowGo("lipsync") &&
        luckMoment(() =>
          (tw === "moneda" && bottomRows.length === 3 ? coinFlip : (x, cb) => cb(x.bottomRows))({ winner, bottomRows }, (pair) =>
            elimination({ winner, bottomRows: pair, top2: rows.slice(0, 2), rows }),
          ),
        );
      const ut = (then) => untucked({ winner, bottomRows, savedBy: S.savedBy, labOf }, then);
      if (ultimoDuelo) return verdict(() => (tw === "corazon" ? heartReveal(toLipSync) : toLipSync()));
      // Siempre Untucked → veredicto (en la temporada del corazón, después la grabación del corazón)
      $("#story-next").addEventListener("click", () =>
        critStep(() => confesionario(() =>
          tw === "corazon" ? ut(() => verdict(() => heartReveal(toLipSync))) : ut(() => verdict(toLipSync)),
        )),
      );
    };

    // Quién entraría en el bottom si se salva a alguien
    const nextIn = () => rows.slice(0, n - 1).reverse().find((r) => !bottomRows.includes(r) && r !== winner && !r.protected) || null;
    // Salvar a una del bottom después del reparto: entra la siguiente peor
    const rescue = (row) => {
      const prev = bottomRows.slice();
      if (!saveRow(row, "")) return null;
      const next = bottomRows.find((r) => !prev.includes(r));
      // La salvada mantiene su resultado (BTM): solo se libra del lip sync
      mark(next.q, `BTM${nb}`);
      header();
      return next;
    };
    const rescueCard = (eyebrow, title, icon, row, next, then, btn = "Continuar") => {
      Confetti.burst(1800);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">${eyebrow}</p>
          <h3>${title}</h3>
          <div class="vs"><img src="${photo(row.q)}"><span>${icon}</span><img class="gone" src="${photo(next.q)}"></div>
          <p><b>${esc(row.q === S.queen ? "Tú" : row.q.name)}</b> ${row.q === S.queen ? "te salvas" : "se salva"} del bottom y <b>${esc(next.q === S.queen ? "tú" : next.q.name)}</b> ${next.q === S.queen ? "entras" : "entra"} en su lugar.</p>
          <button class="btn btn-primary" id="story-next">${btn}</button>
        </div>`;
      $("#story-next").addEventListener("click", then);
    };

    // T5: tras el reparto, la grabación de la eliminada destapa a quién dejó su medio corazón.
    // Si con eso completa un corazón entero, puede usarlo ahora. Si no lo usa, se pierde.
    function heartReveal(then) {
      S.savedBy = null;
      if (tw !== "corazon" || !(S.pendingHearts || []).length) return then();
      const list = S.pendingHearts.slice();
      S.pendingHearts = [];
      const btmNames = bottomRows.map((r) => (r.me ? "{yo}" : r.q.name)).join(" y ");
      let first = true;
      const step = () => {
        const p = list.shift();
        if (!p) return then();
        const from = qById(p.from);
        const to = p.to === "me" ? S.queen : qById(p.to);
        if (!from || !to || (to !== S.queen && !S.rivals.includes(to))) return step();
        const k = keyOf(to);
        const fav = to === S.queen ? relOf(from) >= 1 : Math.random() < 0.5;
        const ctx = { ...ctxWith(from), q: { r1: from }, r1: from.name, dest: to === S.queen ? S.queen.name : to.name, tension: true };
        const pre = first ? [["host", `Las valoraciones están hechas. ${btmNames}: vais al lip sync.`], ["host", "Pero antes... esta es la temporada del corazón."], ["host", "Mi querido espejo mágico: ¿el destino de qué reina será hoy menos trágico?"]] : [];
        first = false;
        dialog([...pre, ...pickFresh(CORAZON_VIDEO.intro), ...pickFresh(CORAZON_VIDEO[fav ? "cariño" : "estrategia"])], ctx, () => {
          S.hearts[k] = (S.hearts[k] || 0) + 1;
          header();
          const full = S.hearts[k] >= 2;
          Toast.show(`💔 Medio corazón para ${to === S.queen ? "ti" : to.name}`, full ? (to === S.queen ? "¡Ya tienes un corazón entero!" : "¡Ya tiene un corazón entero!") : to === S.queen ? "Te falta la otra mitad" : "Le falta la otra mitad");
          if (!full) return step();
          if (to === S.queen) return myFullHeart(step);
          rivalFullHeart(to, step);
        });
      };
      step();
    }
    function myFullHeart(next) {
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">❤️ ¡Tienes un corazón entero!</p>
          <h3>¿Lo usas ahora?</h3>
          <p>Solo puedes usarlo en este momento: si no lo usas, <b>se pierde</b>. En el bottom están: ${bottomRows.map((r) => `<b>${esc(r.me ? "tú" : r.q.name)}</b>`).join(" y ")}.</p>
          ${nextIn() ? `<p class="twist-note">⚠️ Si salvas a alguien, entra en el bottom <b>${esc(nextIn().me ? "tú" : nextIn().q.name)}</b>.</p>` : ""}
          <div class="choice-col">${bottomRows.map((r, i) => `<button class="btn btn-ghost" data-o="${i}">${esc(r.me ? "❤️ Usarlo para salvarme" : `❤️ Dárselo a ${r.q.name} para salvarla`)}</button>`).join("")}
            <button class="btn btn-primary" id="keep">No usarlo (se pierde)</button></div>
          ${trackBtn()}
        </div>`;
      bindTrack();
      body().querySelectorAll("[data-o]").forEach((b) => b.addEventListener("click", () => {
        const row = bottomRows[+b.dataset.o];
        S.hearts.me = 0;
        const nx = rescue(row);
        if (!nx) { header(); Toast.show("No se puede usar ahora", "No hay nadie que pueda ocupar ese sitio"); return next(); }
        if (!row.me) {
          changeRel(row.q, 3);
          nemEvent("save", S.queen, row.q);
          remember(row.q, "salvada", row !== bottomRows.concat([row]).sort((a, c) => a.s - c.s)[0]);
        }
        if (!nx.me) changeRel(nx.q, -1);
        rescueCard("❤️ El corazón", row.me ? "¡Usas tu corazón y te salvas!" : `¡Le das tu corazón a ${esc(row.q.name)}!`, "❤️", row, nx, next);
      }));
      $("#keep").addEventListener("click", () => {
        S.hearts.me = 0;
        header();
        Toast.show("💔 Corazón perdido", "No lo has usado a tiempo");
        next();
      });
    }
    function rivalFullHeart(q, next) {
      const self = bottomRows.find((r) => r.q === q);
      const mate = bottomRows.find((r) => r.q !== q && (sameGroup(q, r.q) || (r.me && relOf(q) >= 2)));
      const row = self || (mate && Math.random() < 0.6 ? mate : null);
      S.hearts[q.id] = 0;
      header();
      const ctx = { ...ctxWith(q), q: { r1: q }, r1: q.name, tension: true };
      if (!row) return dialog([["r1", pick1(["No estoy en el bottom... así que me quedo sin usarlo. Qué rabia.", "Pues nada, un corazón entero y no me hace falta. Se pierde."])], ["host", "Ese corazón se pierde. Así son las reglas."]], ctx, next);
      const nx = rescue(row);
      if (!nx) return next();
      if (row.me) { changeRel(q, 2); S.savedBy = q; Toast.show(`❤️ ${q.name} te ha salvado`, "Te ha dado su corazón"); }
      if (row.q !== q) nemEvent("save", q, row.q);
      if (nx.me) changeRel(q, -1);
      dialog([["r1", row.q === q ? "¡Tengo un corazón entero y lo uso para salvarme!" : `Tengo un corazón entero... y se lo doy a ${row.me ? "{yo}" : row.q.name}.`]], ctx, () =>
        rescueCard("❤️ El corazón", row.q === q ? `¡${esc(q.name)} se salva con su corazón!` : `¡${esc(q.name)} regala su corazón!`, "❤️", row, nx, next));
    }

    // T4: antes del lip sync Supremme pregunta por la reina de la suerte
    function luckMoment(then) {
      if (tw !== "suerte" || !S.luck || S.rivals.length < 3) return then();
      const useOn = (row, holderName) => {
        const prev = bottomRows.slice();
        if (!saveRow(row, "🍀")) return null;
        const next = bottomRows.find((r) => !prev.includes(r));
        // La salvada mantiene su resultado (BTM): solo se libra del lip sync
        mark(next.q, `BTM${nb}`);
        S.luck = null;
        header();
        return next;
      };
      const reveal2 = (holder, row, next) => {
        Confetti.burst(1800);
        body().innerHTML = `
          <div class="story-card">
            <p class="eyebrow">🍀 La reina de la suerte</p>
            <h3>¡${esc(holder === S.queen ? "Tú" : holder.name)} ${holder === S.queen ? "sacas" : "saca"} la reina de la suerte!</h3>
            <div class="vs"><img src="${photo(row.q)}"><span>🍀</span><img class="gone" src="${photo(next.q)}"></div>
            <p><b>${esc(row.q === S.queen ? "Tú" : row.q.name)}</b> ${row.q === S.queen ? "te salvas" : "se salva"} del lip sync y <b>${esc(next.q === S.queen ? "tú" : next.q.name)}</b> ${next.q === S.queen ? "entras" : "entra"} en su lugar.</p>
            <button class="btn btn-primary" id="story-next">Al lip sync</button>
          </div>`;
        $("#story-next").addEventListener("click", then);
      };
      const ask = [["host", pick1([
        "Reinas, antes de que empiece el lip sync... Si alguna tiene la reina de la suerte y quiere usarla, que la saque AHORA.",
        "Un momento. Esta es la temporada de la suerte. ¿Alguien quiere sacar a su reina de la suerte? Es ahora o nunca... esta semana.",
        "Antes de la música, la pregunta de siempre: ¿tiene alguien la reina de la suerte y quiere usarla?",
      ])]];
      const ctx = { ...ctxWith(pick1(S.rivals)), tension: true };
      if (S.luck === "me") {
        return dialog(ask, ctx, () => {
          body().innerHTML = `
            <div class="story-card">
              <p class="eyebrow">🍀 Solo tú sabes que la tienes</p>
              <h3>¿Sacas la reina de la suerte?</h3>
              <p>En el bottom están: ${bottomRows.map((r) => `<b>${esc(r.me ? "tú" : r.q.name)}</b>`).join(" y ")}. Si salvas a alguien, la siguiente con peor nota ocupa su sitio. Solo se usa una vez.</p>
              <div class="choice-col">${bottomRows.map((r, i) => `<button class="btn btn-ghost" data-o="${i}">${esc(r.me ? "🍀 Usarla para salvarme" : `🍀 Usarla para salvar a ${r.q.name}`)}</button>`).join("")}
                <button class="btn btn-primary" id="keep">Me la guardo (silencio...)</button></div>
              ${trackBtn()}
            </div>`;
          bindTrack();
          body().querySelectorAll("[data-o]").forEach((b) => b.addEventListener("click", () => {
            const row = bottomRows[+b.dataset.o];
            const next = useOn(row, S.queen.name);
            if (!next) { Toast.show("No se puede usar ahora", "No hay nadie que pueda ocupar ese sitio"); return then(); }
            if (!row.me) {
              changeRel(row.q, 3);
              remember(row.q, "salvada", row !== bottomRows.concat([row]).sort((a, c) => a.s - c.s)[0]);
            }
            if (!next.me) changeRel(next.q, -1);
            reveal2(S.queen, row, next);
          }));
          $("#keep").addEventListener("click", () => dialog([["host", "Nadie... Muy bien. Que empiece el lip sync."]], ctx, then));
        });
      }
      const holder = S.rivals.find((q) => q.id === S.luck);
      if (!holder) return then();
      // ¿La usa? Para salvarse seguro; para salvar a su grupo o a una amiga, a veces
      const late = S.rivals.length <= 6;
      const selfRow = bottomRows.find((r) => r.q === holder);
      const mateRow = bottomRows.find((r) => r.q !== holder && (sameGroup(holder, r.q) || (r.me && relOf(holder) >= 2)));
      let row = null;
      if (selfRow) row = selfRow;
      else if (mateRow && Math.random() < (late ? 0.75 : 0.45)) row = mateRow;
      else if (late && S.rivals.length <= 5 && Math.random() < 0.35) row = pick1(bottomRows.filter((r) => r.q !== holder));
      if (!row) return dialog([...ask, ["host", "Silencio... Nadie. Vale, seguimos."], ["me", "(¿Quién la tendrá?)"]], ctx, then);
      const next = useOn(row, holder.name);
      if (!next) return then();
      if (row.me) { changeRel(holder, 2); Toast.show(`🍀 ${holder.name} te ha salvado`, "Te debe haber cogido cariño"); }
      if (row.q !== holder) nemEvent("save", holder, row.q);
      if (next.me) changeRel(holder, -1);
      dialog([...ask, ["r1", row.q === holder ? "¡Yo! Yo la tengo. Y la uso para salvarme a mí." : `Yo la tengo. Y la uso para salvar a ${row.me ? "{yo}" : row.q.name}.`], ["host", "¡Sorpresa, sorpresa! La reina de la suerte ha hablado."]],
        { ...ctxWith(holder), q: { r1: holder }, r1: holder.name, tension: true }, () => reveal2(holder, row, next));
    }

    // Tus comodines: decides tú
    const opts = [];
    if (!opts.length) return finish();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">${bottomRows.some((r) => r.me) ? "¡Estás en el bottom!" : "Momento de decidir"}</p>
        <h3>¿Usas tu comodín?</h3>
        <p>En el bottom están: ${bottomRows.map((r) => `<b>${esc(r.me ? "tú" : r.q.name)}</b>`).join(" y ")}. Si salvas a alguien, la siguiente con peor nota ocupa su sitio. Solo se usa una vez.</p>
        <div class="choice-col">${opts.map((o, i) => `<button class="btn btn-ghost" data-o="${i}">${esc(o.label)}</button>`).join("")}
          <button class="btn btn-primary" id="keep">Guardarlo para más adelante</button></div>
        ${trackBtn()}
      </div>`;
    bindTrack();
    body().querySelectorAll("[data-o]").forEach((b) =>
      b.addEventListener("click", () => {
        const o = opts[+b.dataset.o];
        if (saveRow(o.row, o.kind === "suerte" ? "🍀 ¡Sacas la reina de la suerte!" : "❤️ ¡Gastas un corazón!")) {
          if (o.kind === "suerte") S.luck = null;
          else S.hearts.me -= 2;
          if (!o.row.me) {
            changeRel(o.row.q, 3);
            const worstRow = bottomRows.concat([o.row]).sort((a, b) => a.s - b.s)[0];
            remember(o.row.q, "salvada", o.row !== worstRow);
          }
          Confetti.burst(1500);
        } else Toast.show("No se puede usar ahora", "No hay nadie que pueda ocupar ese sitio");
        finish();
      }),
    );
    $("#keep").addEventListener("click", finish);
  }

  // T6: la moneda. Cara: las salvadas votan a quién salvar. Cruz: a quién condenar.
  function coinFlip({ winner, bottomRows }, then) {
    setSet("panel");
    const three = bottomRows.map((r) => r.q);
    const cara = Math.random() < 0.5;
    const voters = [S.queen, ...S.rivals].filter((q) => !three.includes(q));
    const meVoter = voters.includes(S.queen);
    const scoreOf = (q) => (bottomRows.find((r) => r.q === q) || {}).s || 0;
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">🪙 La moneda</p>
        <h3>Supremme lanza la moneda al aire...</h3>
        <div class="coin-wrap"><div class="coin ${cara ? "cara" : "cruz"}"><b>CARA</b><b>CRUZ</b></div></div>
        <p class="coin-res">¡Ha salido <b>${cara ? "CARA" : "CRUZ"}</b>!</p>
        <p>${cara ? "Las compañeras salvadas votan a la cara a qué reina del bottom quieren <b>SALVAR</b>." : "Las compañeras salvadas votan a la cara a qué reina del bottom quieren <b>CONDENAR</b> al lip sync."}</p>
        <div class="vs three">${three.map((q) => `<img src="${photo(q)}" title="${esc(q.name)}">`).join("")}</div>
        <button class="btn btn-primary" id="story-next">${meVoter ? "Votar" : "Ver la votación"}</button>
      </div>`;
    Music.play("tension");
    const tally = (myVote) => {
      const votes = new Map(three.map((q) => [q, []]));
      const picks = {};
      voters.forEach((v) => {
        let choice;
        if (v === S.queen) choice = myVote;
        else {
          // Cada rival vota según cómo le caen (y a ti según vuestra relación)
          const bias = (ROLES_HISTORIA[S.roles[v.id]] || {}).voto || 0;
          const score = (q) => (q === S.queen ? relOf(v) * 1.5 + bias : rnd(-1.5, 1.5)) + groupAff(v, q) + rnd(-1, 1);
          const sorted = three.slice().sort((a, b) => score(b) - score(a));
          choice = cara ? sorted[0] : sorted[sorted.length - 1];
        }
        votes.get(choice).push(v);
        picks[keyOf(v)] = keyOf(choice);
      });
      // Recuento, empate y quiénes bailan: regla compartida con el multijugador (src/core/dinamicas.ts)
      const byK = (k) => three.find((q) => keyOf(q) === k);
      const coin = (breakTie) => DFTC.coinResult({ cara, options: three.map(keyOf), picks, scoreOf: (k) => scoreOf(byK(k)), breakTie });
      // ¿Empate? Desempata la ganadora de la semana
      const first = coin((t) => t[0]);
      const maxV = Math.max(...three.map((q) => votes.get(q).length));
      const tied = first.tied.map(byK);
      if (tied.length === 1) return resolve(tied[0], "");
      const dec = winner.q;
      const tieNote = (c) => `<p class="twist-note">⚖️ Empate a ${maxV} voto${maxV === 1 ? "" : "s"} entre ${tied.map((q) => `<b>${esc(q === S.queen ? "ti" : q.name)}</b>`).join(" y ")}. ${winner.me ? "Como ganadora de la semana, has desempatado tú" : `Desempata la ganadora de la semana, <b>${esc(dec.name)}</b>`}: ${cara ? "salva a" : "condena a"} <b>${esc(c === S.queen ? "ti" : c.name)}</b>.</p>`;
      if (winner.me) {
        body().innerHTML = `
          <div class="story-card">
            <p class="eyebrow">⚖️ ¡Empate a ${maxV} voto${maxV === 1 ? "" : "s"}!</p>
            <h3>Eres la ganadora de la semana: desempatas tú</h3>
            <p>${cara ? "¿A quién <b>SALVAS</b>?" : "¿A quién <b>CONDENAS</b> al lip sync?"} Tu decisión es pública.</p>
            <div class="hub-grid">${tied
              .map((q, i) => `<button class="hub-q ${relOf(q) >= 2 ? "ally" : relOf(q) <= -2 ? "enemy" : ""}" style="--i:${i}" data-id="${q.id}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span><small>${relLabel(q)}</small><small class="score-note">${votes.get(q).length} votos</small></button>`)
              .join("")}</div>
            ${trackBtn()}
          </div>`;
        bindTrack();
        body().querySelectorAll("[data-id]").forEach((bt) => bt.addEventListener("click", () => {
          const c = qById(bt.dataset.id);
          changeRel(c, cara ? 2 : -2);
          const worst = three.slice().sort((x, y) => scoreOf(x) - scoreOf(y))[0];
          remember(c, cara ? "salvada" : "condenada", cara ? c !== worst : c === worst);
          resolve(c, tieNote(c));
        }));
        return;
      }
      const pref = (q) => (q === S.queen ? relOf(dec) * 1.5 : rnd(-1.5, 1.5)) + groupAff(dec, q) + rnd(-0.8, 0.8);
      const sortedT = tied.slice().sort((x, y) => pref(y) - pref(x));
      const c = cara ? sortedT[0] : sortedT[sortedT.length - 1];
      if (c === S.queen) changeRel(dec, cara ? 1 : -1);
      resolve(c, tieNote(c));
      function resolve(chosen, tieNote) {
      const pair = coin(() => keyOf(chosen)).pair.map(byK);
      // Votar a la cara tiene consecuencias
      if (meVoter && myVote !== S.queen) {
        changeRel(myVote, cara ? 2 : -2);
        // ¿Era la peor de las tres? Se acordará
        const worst = three.slice().sort((a, b) => scoreOf(a) - scoreOf(b))[0];
        remember(myVote, cara ? "salvada" : "condenada", cara ? myVote !== worst : myVote === worst);
      }
      if (three.includes(S.queen)) voters.forEach((v) => votes.get(S.queen).includes(v) && v !== S.queen && (cara ? changeRel(v, 1) : changeRel(v, -1)));
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">🪙 ${cara ? "Cara: votos para salvar" : "Cruz: votos para condenar"}</p>
          <h3>${cara ? `${esc(chosen === S.queen ? "¡Te salvan a ti!" : chosen.name + " se salva")}` : `${esc(chosen === S.queen ? "Te condenan a ti al lip sync" : chosen.name + " va directa al lip sync")}`}</h3>
          ${tieNote}
          <div class="votes">${three
            .map((q) => `<div class="vote-col ${q === chosen ? "top" : ""}"><i style="background-image:url('${photo(q)}')"></i><b>${esc(q === S.queen ? "Tú" : q.name)}</b><span>${votes.get(q).length} voto${votes.get(q).length === 1 ? "" : "s"}</span><div class="voters">${votes
              .get(q)
              .map((v) => `<img src="${photo(v)}" title="${esc(v.name)}">`)
              .join("")}</div></div>`)
            .join("")}</div>
          <p>Al lip sync: <b>${pair.map((q) => esc(q === S.queen ? "tú" : q.name)).join("</b> y <b>")}</b>.</p>
          <button class="btn btn-primary" id="story-next">Continuar</button>
        </div>`;
      $("#story-next").addEventListener("click", () => then(pair.map((q) => bottomRows.find((r) => r.q === q))));
      }
    };
    $("#story-next").addEventListener("click", () => {
      if (!meVoter) return tally(null);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">🪙 ${cara ? "Cara" : "Cruz"} · tu voto es público</p>
          <h3>${cara ? "¿A quién SALVAS?" : "¿A quién CONDENAS al lip sync?"}</h3>
          <p class="muted">Todas verán lo que votas.</p>
          <div class="hub-grid">${three
            .map((q, i) => `<button class="hub-q ${relOf(q) >= 2 ? "ally" : relOf(q) <= -2 ? "enemy" : ""}" style="--i:${i}" data-id="${q.id}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span><small>${relLabel(q)}</small><small class="score-note"></small></button>`)
            .join("")}</div>
          ${trackBtn()}
        </div>`;
      bindTrack();
      body().querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => tally(qById(b.dataset.id))));
    });
  }

  // T4: el Roscón de Reinas. Cada una coge un trozo: en uno está la reina de la suerte (la que salva del lip sync, una
  // vez y en secreto) y en otro el haba, que solo significa que estás gafada (es la coña: no hace nada)
  function pickLuckBox(then) {
    const all = [S.queen, ...S.rivals];
    const winnerIdx = Math.floor(Math.random() * all.length);
    let habaIdx = Math.floor(Math.random() * (all.length - 1));
    if (habaIdx >= winnerIdx) habaIdx++;
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">👑 El Roscón de Reinas</p>
        <h3>Coge tu trozo</h3>
        <p>En un trozo está la reina de la suerte: podrás usarla una vez para salvarte, o salvar a una compañera, del lip sync. En otro está el haba... y quien la saque, gafada.</p>
        ${rosconHTML(all.length)}
      </div>`;
    body().querySelectorAll("[data-b]").forEach((b) =>
      b.addEventListener("click", () => {
        const mine = +b.dataset.b;
        // Las demás cogen los trozos que quedan
        const others = shuffle(S.rivals);
        let k = 0;
        const owner = all.map((_, i) => (i === mine ? S.queen : others[k++]));
        const lucky = owner[winnerIdx], haba = owner[habaIdx];
        S.luck = keyOf(lucky);
        S.haba = keyOf(haba);
        // La reina es secreto: solo ves lo que hay en TU trozo
        body().querySelectorAll(".slice").forEach((x, i) => {
          x.disabled = true;
          if (i === mine) { x.classList.add("open", "mine"); x.innerHTML = `<span>${i === winnerIdx ? "👑" : i === habaIdx ? "🫘" : "🍞"}</span>`; }
          else x.classList.add("closed");
        });
        setTimeout(() => {
          header();
          Toast.show(lucky === S.queen ? "👑 ¡Te ha tocado la reina!" : haba === S.queen ? "🫘 ¡Te ha tocado el haba!" : "🍞 Solo bizcocho", lucky === S.queen ? "Nadie lo sabe. Guárdala para el momento justo" : haba === S.queen ? "Estás gafada... (es broma: no pasa nada)" : "La reina la tiene alguna compañera... pero nadie dice quién");
          // El haba sí se canta: Supremme se ríe de la que la ha sacado
          const ctx = { ...ctxWith(haba === S.queen ? pick1(S.rivals) : haba), tension: false };
          dialog([["host", haba === S.queen ? "¡Ay, {yo}, que te ha tocado el haba! Estás gafada, cariño. Es broma... o no." : `¡${haba.name} se ha llevado el haba! Gafada, reina. Es broma... o no.`]], ctx, then);
        }, 1600);
      }),
    );
  }
  // El roscón: un trozo por reina, en corona
  function rosconHTML(n) {
    return `<div class="roscon" style="--n:${n}"><div class="roscon-ring"></div>${Array.from({ length: n }, (_, i) => `<button class="slice" data-b="${i}" style="--a:${(360 / n) * i}deg;--i:${i}" aria-label="Trozo ${i + 1}"><span>🍰</span></button>`).join("")}</div>`;
  }

  // T5: cada eliminada deja medio corazón a una compañera
  function legacyHeart(gone, then) {
    if (twistOf() !== "corazon" || !S.rivals.length) return then && then();
    const cands = S.meOut ? S.rivals : [S.queen, ...S.rivals];
    const toMe = !S.meOut && Math.random() < 0.15 + 0.25 * Math.max(0, relOf(gone) + 1);
    const to = toMe ? S.queen : pick1(S.rivals);
    (S.pendingHearts = S.pendingHearts || []).push({ from: gone.id, to: keyOf(to) });
    Toast.show(`💔 ${gone.name} deja su medio corazón a alguien`, "Lo sabréis la semana que viene...");
    if (then) then();
  }

  // Untucked: eliges a quién te acercas
  function untucked(res, then) {
    flowGo("untucked");
    setSet("lounge");
    if (S.rivals.length < 2) return then();
    const opts = [];
    const add = (q, kind, label) => q && q !== S.queen && S.rivals.includes(q) && !opts.some((o) => o.q === q) && opts.push({ q, kind, label });
    if (res.savedBy) add(res.savedBy, "gracias", "🙏 Darle las gracias por salvarte");
    // Antes del veredicto nadie sabe nada: te acercas a quien quieras a comentar las críticas
    // Lo que se habla depende de las críticas que ha escuchado cada una (eso sí lo saben todas)
    const tone = (q) => { const r = res.labOf && [...res.labOf.keys()].find((x) => x.q === q); const l = r ? res.labOf.get(r) : ""; return /WIN|TOP2|HIGH/.test(l) ? "ganadoraPre" : /BTM|LOW/.test(l) ? "bottomPre" : "charlaPre"; };
    shuffle(S.rivals).slice(0, 2).forEach((q) => add(q, tone(q), "💬 Comentar las críticas"));
    const ally = allies()[0];
    if (ally) add(ally, "aliada", "💞 Hablar con tu aliada");
    const nq = nemActive();
    if (nq) add(nq, "nemesis", `💬 ${nq.name} quiere hablar contigo`);
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">Untucked</p>
        <h3>Mientras el jurado delibera...</h3>
        <div class="hub-grid">${opts
          .map((o, i) => `<button class="hub-q ${o.kind === "enemiga" ? "enemy" : o.kind === "aliada" ? "ally" : ""}" style="--i:${i}" data-i="${i}"><i style="background-image:url('${photo(o.q)}')"></i><span>${esc(o.q.name)}</span><small>${o.label}</small>${roleChip(o.q)}</button>`)
          .join("")}</div>
        ${IA.ready() ? `<p class="muted">o habla libremente con cualquiera:</p><div class="ut-free">${S.rivals.map((q) => `<button class="ut-face" data-f="${q.id}" title="${esc(q.name)}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span></button>`).join("")}</div>` : ""}
        ${IA.ready() && S.rivals.length >= 2 ? `<button class="btn btn-primary" id="ut-group">💬 Sentarte con todas en el sofá</button>` : ""}
        <div class="row"><button class="btn btn-ghost" id="ut-skip">🍸 Tomarme algo sola</button><button class="btn btn-ghost" id="ut-spy">🔎 Observar a las demás</button></div>
      </div>`;
    body().querySelectorAll("[data-i]").forEach((b) =>
      b.addEventListener("click", () => {
        const o = opts[+b.dataset.i];
        const ctx = ctxWith(o.q);
        if (o.kind === "nemesis") {
          const meB = res.bottomRows.some((r) => r.me), herB = res.bottomRows.some((r) => r.q === o.q);
          const kb = meB && !herB ? "gloat" : res.winner.me ? "envidia" : "tension";
          const k = kb !== "tension" ? kb + "Pre" : kb;
          return scene("untucked", NEMESIS.untucked[k] || NEMESIS.untucked.tension, { ...ctx, q: { r1: o.q }, r1: o.q.name, tension: true }, then, nemChoices());
        }
        if (o.kind === "gracias") {
          return scene("untucked", pickFresh(GRACIAS_CORAZON), { ...ctx, q: { r1: o.q }, r1: o.q.name }, then, [
            { txt: "Te debo una muy grande. Cuenta conmigo para lo que sea.", rel: { r1: 1 }, reply: ["r1", "Pues lo apunto, eh. Que tengo buena memoria."] },
            { txt: "¿Por qué yo? No lo entiendo...", reply: ["r1", "Porque creo en ti. Y porque quería ver tu cara. Ha merecido la pena."] },
          ]);
        }
        const rr = roleOf(o.q);
        if (rr && Math.random() < 0.5) {
          reveal(o.q);
          const base = o.kind === "enemiga" ? HISTORIA.untucked.enemiga[0] : pickFresh(HISTORIA.untucked[HISTORIA.untucked[o.kind + "Pre"] ? o.kind + "Pre" : o.kind]);
          const lines = [["r1", pick1(rr.untucked)], ...base];
          if (o.kind === "enemiga") return scene("untucked", lines, ctx, then, HISTORIA.untucked.enemigaChoices);
          return scene("untucked", lines, ctx, () => {
            changeRel(o.q, (o.kind === "bottom" ? 2 : 1) + (S.roles[o.q.id] === "graciosa" ? 1 : 0));
            then();
          });
        }
        if (o.kind === "enemiga") return scene("untucked", HISTORIA.untucked.enemiga[0], ctx, then, HISTORIA.untucked.enemigaChoices);
        scene("untucked", pickFresh(HISTORIA.untucked[HISTORIA.untucked[o.kind + "Pre"] ? o.kind + "Pre" : o.kind]), ctx, () => {
          changeRel(o.q, o.kind === "bottom" ? 2 : 1);
          then();
        });
      }),
    );
    body().querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => freeTalk(qById(b.dataset.f), then, "Untucked")));
    $("#ut-skip").addEventListener("click", () => { persona("focus"); then(); });
    const utg = $("#ut-group");
    if (utg) utg.addEventListener("click", () => groupTalk(S.rivals.slice(), then, "el Untucked, mientras el jurado delibera. Acaban de escuchar las críticas"));
    $("#ut-spy").addEventListener("click", () => {
      const cand = shuffle(S.rivals).map((q) => [q, ["deb", "fort", "car"].find((x) => !Nem.knows(q.id, x))]).find(([, sl]) => sl);
      if (cand) learnTrait(cand[0], cand[1], "Observando en el Untucked");
      else Toast.show("🔎 Nada nuevo", "Ya las tienes caladas a todas");
      then();
    });
  }

  // Quién se va esta semana
  function elimination({ winner, bottomRows, top2, rows }) {
    setSet("stage");
    const meBottom = bottomRows.some((r) => r.me);
    const others = bottomRows.filter((r) => !r.me).map((r) => r.q);
    // All Stars: antes del lip sync, cada una del top 2 elige en secreto su pintalabios; la ganadora lo saca
    if (twistOf() === "allstars") return asPicks(top2, bottomRows, (picks) => topLipSync(top2, (dec) => asReveal(dec, top2, picks, bottomRows)));
    if (twistOf() === "winners") return topLipSync(top2, (dec) => winnersStar(dec, top2));
    if (twistOf() === "brackets") return topLipSync(top2, () => brMvqWeek(() => bracketWeekEnd()));
    // All Stars en parejas: lip sync entre las dos peores parejas; la que pierde se va entera
    if (pjOn()) return pjLipSync(bottomRows);
    // Segunda Oportunidrag: con siete reinas se van dos de golpe... y vuelve una por sorpresa
    if (repescaNow()) return tripleLipSync(bottomRows, winner, rows);
    if (meBottom) return lipSync(others[0], false);
    const [a, b] = others;
    // Doble sashay: solo si las dos del bottom lo han hecho fatal (nunca en el estreno, como mucho una vez)
    if (!S.flags.dsashay && S.ep >= 2 && twistOf() !== "repesca" && S.rivals.length >= 7 && !(seasonInfo().twist === "brackets" && S.rivals.length + 1 - 2 < DFTC.alianzas.BRACKETS_FINAL) && bottomRows.every((r) => (r.s ?? 50) <= 35) && Math.random() < 0.5) {
      S.flags.dsashay = true;
      eliminate(a);
      eliminate(b);
      header();
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">¡Momento histórico!</p>
          <h3>Doble sashay away</h3>
          <div class="vs"><img class="gone" src="${photo(a)}"><span>✖</span><img class="gone" src="${photo(b)}"></div>
          <p>Ninguna ha convencido. <b>${esc(a.name)}</b> y <b>${esc(b.name)}</b> se van las dos a casa.</p>
          <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
        </div>`;
      return endEpisodeBtn();
    }
    const pa = clamp(0.5 + (skillOf(a) + (S.form[a.id] || 0) - skillOf(b) - (S.form[b.id] || 0)) / 40, 0.2, 0.8);
    const [stay, go] = Math.random() < pa ? [a, b] : [b, a];
    nemEvent("elim", stay, go);
    eliminate(go);
    header();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">Lip sync for your life</p>
        <h3>${esc(stay.name)} vs ${esc(go.name)}</h3>
        <p class="muted">${esc(fill(pickFresh(HISTORIA.lipsyncOtras), { a: stay.name, b: go.name }))}</p>
        <div class="vs"><img src="${photo(stay)}"><span>VS</span><img class="gone" src="${photo(go)}"></div>
        <p><b>${esc(stay.name)}</b>, shantay you stay. <b>${esc(go.name)}</b>, sashay away.</p>
        <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
      </div>`;
    endEpisodeBtn();
  }

  // All Stars: las dos del top hacen lip sync; la ganadora elige a quién mandar a casa
  const winLab = (q) => (twistOf() === "winners" && S.block && S.block.ep === S.ep && S.block.id === keyOf(q) ? "BWIN" : "WIN");
  // All Winners: en medio de las dos del top, la Legendary Legend Star que se juegan
  const vsMid = (txt) => (twistOf() === "winners" ? `<img class="ll-vs" src="./images/legendary-star.png?v=2" alt="Legendary Legend Star">` : `<span>${txt}</span>`);
  function topLipSync(top2, then) {
    flowGo("lipsync");
    const [a, b] = top2;
    const meTop = top2.find((r) => r.me);
    if (meTop) {
      const rival = top2.find((r) => !r.me).q;
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">${twistOf() === "brackets" ? "🏆 Lip sync por la victoria" : "💄 Lip sync por el poder"}</p>
          <h3>${esc(S.queen.name)} vs ${esc(rival.name)}</h3>
          <div class="vs"><img src="${photo(S.queen)}">${vsMid("VS")}<img src="${photo(rival)}"></div>
          <button class="btn btn-primary" id="story-ls">¡A la pasarela!</button>
        </div>`;
      Music.play("tension");
      $("#story-ls").addEventListener("click", () =>
        Curtain.run(() => {
          Music.stop();
          lsGame(rival, (res) => {
            UI.show("story");
            header();
            S.points += Math.round(res.score || 0);
            if (res.won) {
              S.lipsyncs++;
              S.points += 1000;
              if (S.lipsyncs >= 3) Achievements.unlock("superviviente");
              Toast.show("💄 ¡Has ganado el lip sync!", twistOf() === "allstars" ? "Saca tu pintalabios" : twistOf() === "brackets" ? "Sumas 3 puntos en el bracket (ella, 2)" : "Tienes el poder de decidir");
              mark(S.queen, winLab(S.queen));
              meWonReto();
              if (S.rivals.length + 1 === 5 && !["winners", "brackets"].includes(twistOf())) S.flags.pase = "me";
              S.wins++;
              earn(300, "Ganas el reto de la semana");
              return then({ q: S.queen, me: true });
            }
            Toast.show(`💄 ${rival.name} gana el lip sync`, twistOf() === "allstars" ? "Ella saca su pintalabios" : twistOf() === "brackets" ? "Ella suma 3 puntos en el bracket; tú, 2" : "Ella decide");
            mark(rival, winLab(rival));
            if (S.rivals.length + 1 === 5 && !["winners", "brackets"].includes(twistOf())) S.flags.pase = rival.id;
            then({ q: rival });
          });
        }, twistOf() === "brackets" ? "LIP SYNC POR LA VICTORIA" : "LIP SYNC POR EL PODER"),
      );
      return;
    }
    const pa = clamp(0.5 + (skillOf(a.q) + (S.form[a.q.id] || 0) - skillOf(b.q) - (S.form[b.q.id] || 0)) / 40, 0.25, 0.75);
    const [w, l] = Math.random() < pa ? [a.q, b.q] : [b.q, a.q];
    header();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">${twistOf() === "brackets" ? "🏆 Lip sync por la victoria" : "💄 Lip sync por el poder"}</p>
        <h3>${esc(w.name)} vs ${esc(l.name)}</h3>
        <p class="muted">${esc(fill(pickFresh(HISTORIA.lipsyncOtras), { a: w.name, b: l.name }))}</p>
        <div class="vs"><img src="${photo(w)}">${vsMid("👑")}<img src="${photo(l)}"></div>
        <p><b>${esc(w.name)}</b> ${twistOf() === "winners" ? "gana el lip sync y el bloqueo. Las dos se llevan estrella ⭐ (si no están bloqueadas)." : twistOf() === "brackets" ? "gana el lip sync y el reto: 3 puntos para ella y 2 para la otra." : "gana el lip sync: va a sacar su pintalabios."}</p>
        <button class="btn btn-primary" id="story-next">Continuar</button>
      </div>`;
    mark(w, winLab(w));
    $("#story-next").addEventListener("click", () => then({ q: w }));
  }

  // All Stars: la ganadora del lip sync del top decide quién se va
  // Logros de retos ganados y bottoms (los bottoms de cada reina se recuerdan entre temporadas)
  const BTM_KEY = "dftc-bottoms-retos";
  function meInBottom() {
    S.flags.lastBtmEp = S.ep;
    const d = store.get(BTM_KEY, {}) || {};
    const L = d[S.queen.id] || [];
    if (S.curTipo && !L.includes(S.curTipo)) d[S.queen.id] = [...L, S.curTipo];
    store.set(BTM_KEY, d);
  }
  function meWonReto() {
    // Sobre por ganar el reto (una vez por episodio)
    if (!S.mp && S.flags.cReto !== S.ep) { S.flags.cReto = S.ep; Cartas.dar("reto"); }
    if (S.flags.lastBtmEp === S.ep - 1) Achievements.unlock("remontada");
    if (S.curTipo === "snatch") Achievements.unlock("snatch");
    const fr = S.season.franchise && (S.season.franchise.id || S.season.franchise);
    if (fr === "esas" && ((store.get(BTM_KEY, {}) || {})[S.queen.id] || []).includes(S.curTipo)) {
      Achievements.unlock("rudencion");
      Toast.show("🔁 Ru-dención", `Antes acabaste en el bottom en ${EP_SHORT[S.curTipo] || "este reto"}... y ahora lo ganas`);
    }
  }
  // All Stars: la ganadora elige a quién manda a casa. No es solo quién lo hizo peor ese día:
  // - "semana": se va la peor de la semana (justo)
  // - "trayectoria": se va la de peor temporada aunque esta semana lo hiciera mejor; no castigas un mal día (justo)
  // - "jugarreta": se va la que lo hizo mejor esta semana Y tiene mejor (o igual) temporada: quitarse a una rival fuerte
  const asPPE = (q) => DFTC.ppe(Object.values(S.track[keyOf(q)] || {}));
  const asStrength = (q) => { const v = Object.values(S.track[keyOf(q)] || {}); return asPPE(q) * 2 + v.filter((l) => l === "WIN" || l === "TOP2").length; };
  const asKind = (go, stay, sOf) => DFTC.lipstickKind(go, stay, sOf, asPPE);
  const ppeTxt = (q) => asPPE(q).toFixed(2).replace(".", ",");
  // Reacciones del taller a la decisión (con IA si está disponible)
  async function asReactions(dec, go, stay, kind) {
    const fair = kind !== "jugarreta";
    const witnesses = shuffle(S.rivals.filter((q) => q !== dec && q !== stay && q !== go)).slice(0, 2);
    const decN = dec === S.queen ? S.queen.name : dec.name;
    const fallback = kind === "trayectoria"
      ? [["r1", pick1([`Ha mirado toda la temporada, no solo un día. ${stay.name} ha tenido una semana mala, nada más.`, `${go.name} lo hizo mejor hoy, vale, pero ${stay.name} lleva toda la competición dándolo todo.`, "No ha castigado un mal día. Eso también es ser justa."])], ["r2", pick1(["Ya... pero a mí me habría dolido estar en el lugar de " + go.name + ".", "Es un criterio. Discutible, pero es un criterio.", "Pues yo habría mirado solo esta semana. Aunque lo entiendo."])]]
      : fair
      ? [["r1", pick1([`Lo justo es lo justo: ${go.name} lo hizo peor esta semana.`, "Decisión limpia. Nadie puede decir nada.", "Ha mandado a casa a la que tocaba. Sin dramas."])], ["r2", pick1(["Ya, pero ojo, que ahora la que se ha quedado viene con ganas.", "Bien hecho. Aunque yo no sé si habría tenido tanta ética.", "Eso es jugar limpio."])]]
      : [["r1", pick1([`¡¿Perdona?! ¿${go.name} a casa? ¡Pero si lo hizo mejor que ${stay.name}!`, "Eso no ha sido justicia, eso ha sido estrategia pura y dura.", `Se ha quitado de en medio a ${go.name} porque le daba miedo. Así de claro.`])], ["r2", pick1(["Jugarreta de manual. Apuntado queda.", "Pues a partir de ahora, cuidado con ella: no juega limpio.", "Bueno... es un All Stars. Aquí se viene a ganar."])]];
    let lines = fallback;
    if (IA.ready() && witnesses.length) {
      aiWait("El taller comenta la decisión...");
      const r = await IA.chat(
        `Escribes reacciones de concursantes de un All Stars de Drag Race España en el taller, justo después de una eliminación. Cada reina habla SOLO como ella misma, con su carácter. ${aiSeason()}`,
        `${decN} ganó el reto y tenía que elegir a quién mandaba a casa entre las dos del bottom. Ha elegido eliminar a ${go.name} y salvar a ${stay.name}. ${kind === "semana" ? `${go.name} fue la que peor lo hizo esta semana: decisión justa.` : kind === "trayectoria" ? `Esta semana ${go.name} lo hizo algo mejor, pero ${stay.name} lleva mucha mejor temporada (PPE ${ppeTxt(stay)} frente a ${ppeTxt(go)}): ha valorado la trayectoria y no ha castigado un mal día. Es defendible, no es una jugarreta, aunque alguna pueda discutirlo.` : `${go.name} lo hizo MEJOR que ${stay.name} esta semana y además lleva igual o mejor temporada: ha sido una jugarreta estratégica para quitarse competencia.`}
Reinas que comentan: ${witnesses.map((q) => `${q.name} (${idTxt(q) || aiProfile(q)})`).join(" | ")}. Escribe 2 o 3 líneas (máximo 22 palabras cada una), reaccionando a la decisión${dec === S.queen ? ` delante de ${S.queen.name}` : ""}. Que se note si les parece justo, defendible o una jugarreta.
Devuelve JSON {"lineas":[{"reina":"nombre","t":"..."}]}`,
        { json: true, max: 400, temp: 1, timeout: 15000 },
      ).catch(() => null);
      const L = r && Array.isArray(r.lineas) ? r.lineas.filter((x) => x && witnesses.some((q) => q.name === str(x.reina)) && str(x.t).trim()).slice(0, 3) : [];
      if (L.length) lines = L.map((x) => { const q = witnesses.find((w) => w.name === str(x.reina)); return [q === witnesses[0] ? "r1" : "r2", IA.clean(str(x.t))]; });
    }
    return { lines, ctx: { ...ctxWith(witnesses[0] || pick1(S.rivals), { r2: witnesses[1] || witnesses[0] }), q: { r1: witnesses[0], r2: witnesses[1] || witnesses[0] }, tension: !fair } };
  }
  // Pintalabios de una reina del juego: mira la semana y la temporada (y a veces hace estrategia)
  function npcLipstick(dec, bottomRows) {
    const pair = bottomRows.map((r) => r.q);
    const sOf = (q) => (bottomRows.find((r) => r.q === q) || {}).s || 0;
    const strong = asStrength(pair[0]) >= asStrength(pair[1]) ? pair[0] : pair[1];
    const meIn = pair.includes(S.queen);
    let go;
    if (meIn) {
      const other = pair.find((x) => x !== S.queen);
      const likeMe = relOf(dec) + groupAff(dec, S.queen) + rnd(-1, 1), likeOther = groupAff(dec, other) + rnd(-1.5, 1.5);
      go = likeMe >= likeOther ? other : S.queen;
      if (S.pacts && S.pacts[dec.id]) go = traitsOf(dec).car === "traicionera" && Math.random() < 0.4 ? S.queen : other;
    } else {
      // Cada una mira la semana y la temporada con su propio peso; las ambiciosas y traicioneras tiran más de estrategia
      const car = traitsOf(dec).car;
      const wT = 4 + Math.random() * 8; // cuánto pesa la trayectoria (puntos de nota por punto de PPE)
      const merit = (q) => sOf(q) + asPPE(q) * wT;
      const deserved = merit(pair[0]) <= merit(pair[1]) ? pair[0] : pair[1];
      const schemer = Math.random() < (car === "ambiciosa" || car === "traicionera" ? 0.45 : car === "leal" ? 0.1 : 0.22);
      go = schemer && strong !== deserved ? strong : deserved;
      if (Math.abs(groupAff(dec, pair[0]) - groupAff(dec, pair[1])) >= 2) go = groupAff(dec, pair[0]) > groupAff(dec, pair[1]) ? pair[1] : pair[0];
    }
    return go;
  }
  // Pintalabios: tubo con el nombre de la elegida
  const lipstickHTML = (name, cls = "") => `<div class="lipstick ${cls}" role="img" aria-label="Pintalabios: ${esc(name)}"><span class="ls-cap"></span><span class="ls-band"></span><span class="ls-body"><b class="${name.length > 15 ? "xlong" : name.length > 10 ? "long" : ""}">${esc(name)}</b></span></div>`;
  const nmOf = (q) => (q === S.queen ? S.queen.name : q.name);
  // Antes del lip sync, las dos del top eligen en secreto a quién mandarían a casa
  function asPicks(top2, bottomRows, then) {
    const pair = bottomRows.map((r) => r.q);
    const picks = {};
    top2.filter((r) => !r.me).forEach((r) => (picks[keyOf(r.q)] = npcLipstick(r.q, bottomRows)));
    const meTop = top2.some((r) => r.me);
    header();
    if (!meTop) {
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Los pintalabios</p>
          <h3>${esc(top2.map((r) => nmOf(r.q)).join(" y "))} eligen en secreto</h3>
          <p>Cada una tiene dos pintalabios, uno con el nombre de ${esc(pair.map(nmOf).join(" y otro con el de "))}. Guardan el suyo... y la que gane el lip sync lo sacará.</p>
          <div class="ls-pair">${pair.map((q) => lipstickHTML(nmOf(q), "closed")).join("")}</div>
          <button class="btn btn-primary" id="story-next">Al lip sync</button>
        </div>`;
      return $("#story-next").addEventListener("click", () => then(picks));
    }
    const sOf = (q) => (bottomRows.find((r) => r.q === q) || {}).s || 0;
    const worst = sOf(pair[0]) <= sOf(pair[1]) ? pair[0] : pair[1];
    const strong = asStrength(pair[0]) >= asStrength(pair[1]) ? pair[0] : pair[1];
    const bestPPE = asPPE(pair[0]) >= asPPE(pair[1]) ? pair[0] : pair[1];
    const tags = (q) => [q === worst ? `<em class="as-tag worst">📉 La peor esta semana</em>` : `<em class="as-tag ok">Mejor esta semana</em>`, `<em class="as-tag ${q === bestPPE ? "ok" : "worst"}">📈 Temporada: PPE ${ppeTxt(q)}</em>`, q === strong && strong !== worst ? `<em class="as-tag strong">⚠️ Rival fuerte</em>` : ""].join("");
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">💄 Elige tu pintalabios</p>
        <h3>Si ganas el lip sync, ¿a quién mandas a casa?</h3>
        <p>Tu rival también elige el suyo en secreto. La que gane el lip sync lo sacará y esa reina se irá. Puedes mirar la semana, la temporada... o hacer la jugarreta.</p>
        <div class="ls-pick">${pair.map((q, i) => `<button class="ls-choice" style="--i:${i}" data-id="${q.id}">${lipstickHTML(nmOf(q))}<span class="ls-face"><i style="background-image:url('${photo(q)}')"></i>${relLabel(q)}</span>${tags(q)}</button>`).join("")}</div>
        ${trackBtn()}
      </div>`;
    bindTrack();
    body().querySelectorAll(".ls-choice").forEach((b) => b.addEventListener("click", () => {
      picks.me = qById(b.dataset.id);
      Toast.show("💄 Pintalabios guardado", `Si ganas, se va ${picks.me.name}`);
      then(picks);
    }));
  }
  // Tras el lip sync: la ganadora saca su pintalabios. El de la otra se verá al empezar el siguiente episodio
  function asReveal(dec, top2, picks, bottomRows) {
    const decQ = dec.me ? S.queen : dec.q;
    const loser = top2.map((r) => r.q).find((q) => q !== decQ);
    const go = picks[keyOf(decQ)] || npcLipstick(decQ, bottomRows);
    const lgo = loser && (picks[keyOf(loser)] || npcLipstick(loser, bottomRows));
    if (loser && lgo) S.asPending = { ep: S.ep, by: keyOf(loser), go: keyOf(lgo), went: keyOf(go) };
    header();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">💄 El pintalabios</p>
        <h3>${dec.me ? "Saca tu pintalabios..." : `${esc(decQ.name)} saca su pintalabios...`}</h3>
        <div class="ls-reveal">${lipstickHTML(nmOf(go), "reveal")}</div>
        <p class="ls-name">«${esc(nmOf(go))}»</p>
        <button class="btn btn-primary" id="story-next">Continuar</button>
      </div>`;
    Music.sfx && Music.sfx("whoosh");
    $("#story-next").addEventListener("click", () => allStarsDecision(dec, bottomRows, go));
  }
  // Al empezar el episodio siguiente se ve qué pintalabios había elegido la que perdió el lip sync
  function revealPendingLipstick(then) {
    const P = S.asPending;
    S.asPending = null;
    const nm = (k) => (k === "me" ? S.queen.name : (qById(k) || {}).name || "");
    const by = P.by === "me" ? "Tu pintalabios" : `El pintalabios de ${nm(P.by)}`;
    const same = P.go === P.went;
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">💄 Lo que no se vio</p>
        <h3>${P.by === "me" ? "Saca tu pintalabios" : `${esc(nm(P.by))} saca su pintalabios`}</h3>
        <div class="ls-reveal">${lipstickHTML(nm(P.go), "reveal")}</div>
        <p>${esc(by)} decía <b>«${esc(nm(P.go))}»</b>. ${same ? "Las dos habían elegido a la misma reina." : P.go === "me" ? "Si hubiera ganado ella, te habrías ido tú." : `Si ${P.by === "me" ? "hubieras" : "hubiera"} ganado, se habría ido ${esc(nm(P.go))} en lugar de ${esc(nm(P.went))}.`}</p>
        <button class="btn btn-primary" id="story-next">Continuar</button>
      </div>`;
    // (sin guardar: aún no hay punto de control del episodio y al recargar se saltaría; si se recarga, se vuelve a ver esto)
    $("#story-next").addEventListener("click", then);
  }
  function allStarsDecision(winner, bottomRows, preGo) {
    const pair = bottomRows.map((r) => r.q);
    const sOf = (q) => (bottomRows.find((r) => r.q === q) || {}).s || 0;
    const worst = sOf(pair[0]) <= sOf(pair[1]) ? pair[0] : pair[1];
    const strong = asStrength(pair[0]) >= asStrength(pair[1]) ? pair[0] : pair[1];
    const bestPPE = asPPE(pair[0]) >= asPPE(pair[1]) ? pair[0] : pair[1];
    if (winner.me) {
      // Ya eligió su pintalabios antes del lip sync: se aplica sin volver a preguntar
      if (preGo) return decideMe(preGo);
      const tags = (q) => [q === worst ? `<em class="as-tag worst">📉 La peor esta semana</em>` : `<em class="as-tag ok">Mejor esta semana</em>`, `<em class="as-tag ${q === bestPPE ? "ok" : "worst"}">📈 Temporada: PPE ${ppeTxt(q)}</em>`, q === strong && strong !== worst ? `<em class="as-tag strong">⚠️ Rival fuerte</em>` : ""].join("");
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Has ganado: tú decides</p>
          <h3>¿A quién mandas a casa?</h3>
          <p>Puedes mirar solo esta semana, tener en cuenta toda su temporada (y no castigar a nadie por un mal día)... o hacer la jugarreta y quitarte de en medio a una rival fuerte. El taller lo va a comentar.</p>
          <div class="hub-grid two">${pair
            .map((q, i) => `<button class="hub-q ${relOf(q) >= 2 ? "ally" : relOf(q) <= -2 ? "enemy" : ""}" style="--i:${i}" data-id="${q.id}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span><small>${relLabel(q)}</small>${tags(q)}</button>`)
            .join("")}</div>
          ${trackBtn()}
        </div>`;
      bindTrack();
      body().querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => decideMe(qById(b.dataset.id))));
      return;
      function decideMe(go) {
          const stay = pair.find((x) => x !== go);
          changeRel(stay, 2);
          S.rivals.filter((r) => relOf(r) >= 1 && Math.random() < 0.4 && r !== stay).slice(0, 1).forEach((r) => changeRel(r, -1));
          const kind = asKind(go, stay, sOf);
          const goWasWorst = kind !== "jugarreta";
          remember(stay, "salvada", kind !== "semana");
          nemEvent("vote", S.queen, go);
          nemEvent("save", S.queen, stay);
          eliminate(go);
          // Jugarreta: el taller lo nota (fama de mala y alguna se enfría contigo)
          if (!goWasWorst) Achievements.unlock("villana-as");
          else { S.flags.fairAS = (S.flags.fairAS || 0) + 1; if (S.flags.fairAS >= 3) Achievements.unlock("juez-justa"); }
          if (!goWasWorst) { persona("mean", 1); S.rivals.filter((r) => r !== stay && Math.random() < 0.35).slice(0, 2).forEach((r) => changeRel(r, -1)); }
          else persona("kind", 0.5);
          logEv(kind === "semana" ? `${S.queen.name} gana y manda a casa a ${go.name}, la peor de la semana: decisión justa` : kind === "trayectoria" ? `${S.queen.name} gana y manda a casa a ${go.name}: esta semana lo hizo algo mejor que ${stay.name}, pero ${stay.name} lleva mejor temporada. Valora la trayectoria y no castiga un mal día` : `${S.queen.name} gana y hace la jugarreta: manda a casa a ${go.name}, que lo hizo mejor que ${stay.name} y lleva igual o mejor temporada, para quitarse una rival fuerte`);
          return dialog(pickFresh(goWasWorst ? MEMORIA.despedida.justa : MEMORIA.despedida.injusta), { ...ctxWith(go), q: { r1: go }, r1: go.name, tension: true }, () =>
            asReactions(S.queen, go, stay, kind).then(({ lines, ctx }) => dialog(lines, ctx, () => showASResult(go, stay, kind))));
      }
      function showASResult(go, stay, kind) {
          header();
          body().innerHTML = `
            <div class="story-card">
              <p class="eyebrow">El pintalabios ha hablado</p>
              <h3>${esc(go.name)}, sashay away</h3>
              <div class="vs"><img src="${photo(stay)}"><span>💄</span><img class="gone" src="${photo(go)}"></div>
              <p>Has salvado a <b>${esc(stay.name)}</b>.</p>
              ${kind === "trayectoria" ? `<p class="muted">Has mirado toda la temporada: ${esc(stay.name)} (PPE ${ppeTxt(stay)}) iba mejor que ${esc(go.name)} (PPE ${ppeTxt(go)}).</p>` : kind === "jugarreta" ? `<p class="twist-note">😈 Jugarreta: ${esc(go.name)} lo hizo mejor esta semana y lleva igual o mejor temporada.</p>` : ""}
              <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
            </div>`;
          endEpisodeBtn();
      }
    }
    const dec = winner.q;
    const meIn = pair.includes(S.queen);
    const go = preGo || npcLipstick(dec, bottomRows);
    const stay = pair.find((x) => x !== go);
    const kind = asKind(go, stay, sOf);
    const fair = kind !== "jugarreta";
    const goN = go === S.queen ? S.queen.name : go.name, stayN = stay === S.queen ? S.queen.name : stay.name;
    const lines = [["r1", meIn
      ? go === S.queen
        ? kind === "semana" ? "Lo siento, {yo}... Esta semana lo hiciste peor. Es lo justo." : kind === "trayectoria" ? `Lo siento, {yo}. Hoy has estado mejor, pero ${stayN} lleva mejor temporada y no la voy a castigar por un mal día.` : "Lo siento, {yo}. Eres de las más fuertes y no puedo arriesgarme."
        : kind === "trayectoria" ? "{yo}, esta semana no ha sido la tuya, pero llevas una temporada muy buena. Me quedo contigo." : "{yo}, esta semana me quedo contigo. No me falles."
      : kind === "semana" ? "He mandado a casa a la que peor lo ha hecho. Es lo justo." : kind === "trayectoria" ? "He mirado toda la temporada, no solo hoy. Un mal día lo tiene cualquiera." : "No es nada personal... es estrategia."]];
    logEv(kind === "semana" ? `${dec.name} gana y manda a casa a ${goN}, la peor de la semana: decisión justa` : kind === "trayectoria" ? `${dec.name} gana y manda a casa a ${goN}: hoy lo hizo algo mejor, pero ${stayN} lleva mejor temporada. Valora la trayectoria y no castiga un mal día` : `${dec.name} gana y hace la jugarreta: manda a casa a ${goN}, que lo hizo mejor y lleva igual o mejor temporada, para quitarse una rival fuerte`);
    dialog(lines, { ...ctxWith(dec), tension: true }, () => {
      nemEvent("vote", dec, go);
      if (go === S.queen && S.pacts && S.pacts[dec.id]) { delete S.pacts[dec.id]; nemEvent("betray", dec, S.queen); }
      if (go === S.queen) {
        if (rpTwist() && !S.flags.repesca) return goHomeRepesca(dec);
        return aftermath(dec, "La ganadora del reto ha decidido que te vas.");
      }
      if (meIn) changeRel(dec, 1);
      eliminate(go);
      asReactions(dec, go, stay, kind).then(({ lines: rl, ctx: rctx }) => dialog(rl, rctx, () => {
        header();
        body().innerHTML = `
          <div class="story-card">
            <p class="eyebrow">${esc(dec.name)} ha decidido</p>
            <h3>${esc(go.name)}, sashay away</h3>
            <div class="vs"><img src="${photo(stay)}"><span>💄</span><img class="gone" src="${photo(go)}"></div>
            <p class="${fair ? "muted" : "twist-note"}">${kind === "semana" ? "Ha mandado a casa a la peor de la semana." : kind === "trayectoria" ? `Ha mirado toda la temporada: ${esc(stay.name)} (PPE ${ppeTxt(stay)}) iba mejor que ${esc(go.name)} (PPE ${ppeTxt(go)}).` : `😈 Jugarreta: ${esc(go.name)} lo hizo mejor esta semana y lleva igual o mejor temporada.`}</p>
            <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
          </div>`;
        endEpisodeBtn();
      }));
    });
  }

  function eliminate(q) {
    if (S.luck && S.luck === q.id) {
      S.luck = null;
      Toast.show(`🍀 ${q.name} tenía la reina de la suerte`, "¡Y se va a casa sin usarla!");
    }
    if (S.groups) S.groups.forEach((g) => (g.members = g.members.filter((id) => id !== q.id)));
    if (S.track[q.id] && S.track[q.id][S.ep] && !/^Final/.test(S.epNames[S.ep] || "")) mark(q, "ELIM");
    S.rivals = S.rivals.filter((r) => r !== q);
    S.out.unshift(q);
    logEv(`${q.name} es eliminada`);
    if (isNem(q)) {
      S.nemesis.done = "fuera";
      S.nemesis.ep = S.ep;
      if (!S.meOut) Toast.show(`⚔️ ${q.name} se va a casa`, "Tu némesis está fuera... por ahora");
    }
    legacyHeart(q);
  }

  function lipSync(rival, forCrown, onWin) {
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">${forCrown ? "Lip sync por la corona" : onWin ? "Lip sync de la Segunda Oportunidrag" : "Lip sync for your life"}</p>
        <h3>${esc(S.queen.name)} vs ${esc(rival.name)}</h3>
        <div class="vs"><img src="${photo(S.queen)}"><span>VS</span><img src="${photo(rival)}"></div>
        <button class="btn btn-primary" id="story-ls">¡A la pasarela!</button>
      </div>`;
    Music.play("tension");
    $("#story-ls").addEventListener("click", () => Curtain.run(() => {
      Music.stop();
      const rt = traitsOf(rival);
      S.lsBonus = (rt.deb === "lsFlojo" ? (Nem.knows(rival.id, "deb") ? 12 : 4) : 0) - (rt.fort === "lipsync" ? (Nem.knows(rival.id, "fort") ? 5 : 10) : 0);
      lsGame(rival, (res) => {
        UI.show("story");
        if (rt.fort === "lipsync") learnTrait(rival, "fort", "Lo has sufrido en el lip sync");
        if (rt.deb === "lsFlojo") learnTrait(rival, "deb", "Lo has notado en el lip sync");
        if (window.__forceLose) { res.won = false; if (window.__forceLose === "once") window.__forceLose = false; } // solo pruebas
        S.points += Math.round(res.score || 0);
        if (res.won) {
          S.lipsyncs++;
          S.points += forCrown ? 5000 : 1000;
          if (S.lipsyncs >= 3) Achievements.unlock("superviviente");
        }
        header();
        if (!forCrown) nemEvent("elim", res.won ? S.queen : rival, res.won ? rival : S.queen);
        if (onWin) {
          if (res.won) return onWin(rival);
          // Si pierdes la Segunda Oportunidrag, la que gana vuelve de verdad a la competición
          if (S.out.includes(rival) && !S.rivals.includes(rival)) { S.out = S.out.filter((q) => q !== rival); S.rivals.push(rival); logEv(`${rival.name} vuelve a la competición con la Segunda Oportunidrag`); }
          return aftermath(rival, "La Segunda Oportunidrag no ha salido bien.");
        }
        // Doble shantay: solo si has perdido por muy poco (y como mucho una vez por temporada)
        if (!res.won && !forCrown && !S.flags.dshantay && (res.ratio || 0) >= 0.9 && Math.random() < 0.5) {
          S.flags.dshantay = true;
          Achievements.unlock("doble-shantay");
          body().innerHTML = `
          <div class="story-card">
            <p class="eyebrow">¡Momento histórico!</p>
            <h3>¡Doble shantay!</h3>
            <div class="vs"><img src="${photo(S.queen)}"><span>💖</span><img src="${photo(rival)}"></div>
            <p>Las dos lo habéis dado todo. <b>${esc(S.queen.name)}</b> y <b>${esc(rival.name)}</b>, shantay, you both stay.</p>
            <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
          </div>`;
          Confetti.burst(2500);
          return endEpisodeBtn();
        }
        if (!res.won) {
          if (!forCrown && rpTwist() && !S.flags.repesca) return goHomeRepesca(rival);
          if (!forCrown) return aftermath(rival);
          return theEnd(false, rival, forCrown);
        }
        if (forCrown) return theEnd(true, rival);
        eliminate(rival);
        header();
        body().innerHTML = `
          <div class="story-card">
            <p class="eyebrow">Shantay, you stay</p>
            <h3>¡Sigues en la competición!</h3>
            <div class="vs"><img src="${photo(S.queen)}"><span>VS</span><img class="gone" src="${photo(rival)}"></div>
            <p><b>${esc(rival.name)}</b>, sashay away.</p>
            <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
          </div>`;
        endEpisodeBtn();
      });
    }, forCrown ? "LIP SYNC POR LA CORONA" : onWin ? "SEGUNDA OPORTUNIDRAG" : "LIP SYNC FOR YOUR LIFE"));
  }

  // ------------------------------ All Stars en parejas ------------------------------
  // Como el primer All Stars de Estados Unidos: el primer día se forman las parejas (cada una escribe con quién quiere ir).
  // El jurado valora a la pareja: gana una pareja entera y las dos peores van al lip sync. De cada pareja baila una, y
  // su compañera puede pulsar el botón de she-mergency y entrar por ella. La pareja que pierde se va: las dos.
  // Cuando quedan dos parejas llega la final: a veces la corona es para una pareja entera y a veces se separan.
  const PJ_SIN = ["equipos", "impro", "lalaparuza"];
  const PJ_COLORS = ["#e0458f", "#d99a1f", "#1fa9a3", "#8a5bd6", "#f0705a", "#2f9e62", "#3b82c4"];
  const pjQ = (k) => (k === "me" ? S.queen : qById(k));
  const pjOn = () => !!(S && S.pj && S.pj.pairs && seasonInfo().twist === "parejas");
  const pjAlive = (k) => (k === "me" ? !S.meOut : S.rivals.some((q) => q.id === k));
  const pjPairs = () => (S.pj ? S.pj.pairs.filter((p) => p.length === 2 && p.every(pjAlive)) : []);
  const pjMate = (k) => { const p = S.pj && S.pj.pairs.find((x) => x.includes(k)); return p ? p.find((x) => x !== k) || null : null; };
  // Cada pareja con un nombre hecho con los de las dos (como en el primer All Stars: Rujubee, Yarlexis, Latrila...)
  const pjName = (i) => (S.pj && S.pj.names && S.pj.names[i]) || (S.pj && S.pj.pairs[i] && S.pj.pairs[i].length === 2 ? pjMix(pjQ(S.pj.pairs[i][0]).name, pjQ(S.pj.pairs[i][1]).name) : `Pareja ${i + 1}`);
  /** Mezcla dos nombres de reina en uno (sin IA): «Raven» + «Jujubee» → «Rujubee». */
  function pjMix(a, b) {
    const word = (n) => { const w = n.replace(/[^\p{L}\s-]/gu, "").split(/[\s-]+/).filter((x) => x && !/^(la|el|las|los|drag|miss|von|der|de|del|di)$/i.test(x)); return (w[0] || n).toLowerCase(); };
    const A = word(a), B = word(b);
    const onset = (w) => (w.match(/^[^aeiouáéíóú]*/i) || [""])[0];
    const firstSyl = (w) => (w.match(/^[^aeiouáéíóú]*[aeiouáéíóú]+[^aeiouáéíóú]?/i) || [w])[0];
    const tailFrom = (w) => { const i = w.slice(1).search(/[aeiouáéíóú]/i); return i < 0 ? w : w.slice(i + 1); };
    const cands = [onset(A) + B.slice(onset(B).length), firstSyl(A) + tailFrom(B), firstSyl(B) + tailFrom(A), onset(B) + A.slice(onset(A).length)]
      .filter((c) => c.length >= 4 && c.length <= 10 && c !== A && c !== B);
    const n = cands[0] || A.slice(0, 3) + B.slice(-4);
    return n.charAt(0).toUpperCase() + n.slice(1);
  }
  /** Los nombres de las parejas: los inventa la IA (si está) y, si no, se mezclan aquí. Uno por pareja para toda la temporada. */
  async function pjNombres(pairs) {
    const full = pairs.map((p) => p.map((k) => pjQ(k).name));
    let names = full.map(([a, b]) => (b ? pjMix(a, b) : a));
    if (IA.ready()) {
      aiWait("Producción bautiza a las parejas...");
      const r = await IA.chat(
        "Inventas nombres de pareja para un All Stars de drag por parejas, mezclando los nombres artísticos de las dos reinas en una sola palabra corta y pegadiza (como Rujubee de Raven y Jujubee, Yarlexis de Yara Sofia y Alexis Mateo, Latrila de Latrice Royale y Manila Luzon, Mandora de Mimi Imfurst y Pandora Boxx). Si no sale bien en una palabra, vale «X & Y» o un nombre corto que las junte.",
        `Parejas:\n${full.map((p, i) => `${i + 1}. ${p.join(" y ")}`).join("\n")}\nDevuelve JSON {"nombres":["...", ...]} con un nombre por pareja, en el mismo orden. Máximo 14 letras cada uno. Sin repetir.`,
        { json: true, max: 200, temp: 0.9, timeout: 12000 },
      ).catch(() => null);
      const L = r && Array.isArray(r.nombres) ? r.nombres.map((x) => IA.clean(String(x || "")).replace(/["«»]/g, "").trim().slice(0, 22)) : [];
      if (L.length === names.length && L.every(Boolean) && new Set(L).size === L.length) names = L;
    }
    return names;
  }
  const pjNameOf = (p) => pjName(S.pj.pairs.findIndex((x) => x.includes(p[0])));
  const pjNm = (k) => (k === "me" ? "Tú" : pjQ(k).name);
  const pjNames = (p) => p.map((k) => esc(pjNm(k))).join(" y ");
  const pjFace = (k, cls = "") => `<span class="${k === "me" ? "me" : ""} ${cls}"><i style="background-image:url('${photo(pjQ(k))}')"></i>${esc(pjNm(k))}</span>`;
  const pjBox = (p, cls = "") => `<div class="al-pair ${p.includes("me") ? "mine" : ""} ${cls}" style="--grp:${PJ_COLORS[Math.max(0, S.pj.pairs.findIndex((x) => x.includes(p[0]))) % PJ_COLORS.length]}"><b class="pj-name">${esc(pjNameOf(p))}</b>${p.map((k) => pjFace(k)).join("")}</div>`;
  // La que mejor defiende un lip sync de una pareja (de las reinas del juego)
  const pjLsPow = (k) => skillOf(pjQ(k)) + (traitsOf(pjQ(k)).fort === "lipsync" ? 10 : 0) - (traitsOf(pjQ(k)).deb === "lsFlojo" ? 8 : 0);
  const pjRep = (p) => p.filter((k) => k !== "me").sort((a, b) => pjLsPow(b) - pjLsPow(a))[0];
  /** El primer día: cada una escribe en su cartel con quién quiere ir. Si coincidís, sois pareja. */
  function pjInit(then) {
    const keys = ["me", ...S.rivals.map(keyOf)];
    const at = (k) => attrsOf(pjQ(k));
    const rel = (a, b) => (a === "me" ? relOf(pjQ(b)) : b === "me" ? relOf(pjQ(a)) : groupAff(pjQ(a), pjQ(b)));
    const comp = (a, b) => DFTC.alianzas.complemento(at(a), at(b));
    const finish = (mine, no, msg) => {
      // La que te ha dicho que no ya no acaba contigo
      const val = (a, b) => ([a, b].includes("me") && [a, b].includes(no) ? -99 : comp(a, b) * 3 + rel(a, b) + rnd(-1.5, 1.5));
      const pairs = DFTC.alianzas.formarAlianzas(keys, val, mine ? [mine] : []).sort((a, b) => (b.includes("me") ? 1 : 0) - (a.includes("me") ? 1 : 0));
      // En secreto hasta la final: si la corona es para la pareja o solo para una. Y la semana en la que no se va nadie
      S.pj = { pairs, duo: typeof S.flags.pjDuo0 === "boolean" ? S.flags.pjDuo0 : typeof window.__pjDuo === "boolean" ? window.__pjDuo : Math.random() < 0.5, // (decidida antes de empezar)
        libre: Math.random() < 0.5 ? 2 + Math.floor(Math.random() * 3) : -1 }; // la semana sin eliminación puede no haberla
      pjNombres(pairs).then((names) => {
      S.pj.names = names;
      const mate = pjMate("me");
      if (mate) changeRel(pjQ(mate), 1);
      logEv(`All Stars en parejas: ${pairs.map((p) => p.map((k) => (k === "me" ? S.queen.name : pjQ(k).name)).join(" y ")).join(" · ")}`);
      header();
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">👯 All Stars en parejas</p>
          <h3>${mate ? `Sois ${esc(pjNameOf(["me", mate]))}: ${esc(pjQ(mate).name)} y tú` : "Así quedan las parejas"}</h3>
          ${msg ? `<p class="twist-note">${msg}</p>` : ""}
          <div class="al-grid">${pairs.map((p) => pjBox(p)).join("")}</div>
          ${mate ? `<form class="pj-rename" id="pj-rename"><label for="pj-nm">✏️ ¿No os gusta el nombre? Ponedle el vuestro</label><div class="row"><input id="pj-nm" maxlength="18" autocomplete="off" value="${esc(pjNameOf(["me", mate]))}"><button class="btn btn-ghost" type="submit">Cambiar nombre</button></div></form>` : ""}
          <p class="muted">Desde hoy ganáis juntas y caéis juntas: el jurado valora a la pareja. Lo que a una le falta, que lo ponga la otra.</p>
          <button class="btn btn-primary" id="story-next">¡Al taller!</button>
        </div>`;
      // Vuestro nombre de pareja, el que queráis (para toda la temporada)
      const fr = $("#pj-rename");
      if (fr) fr.addEventListener("submit", (e) => {
        e.preventDefault();
        const v = $("#pj-nm").value.replace(/[<>]/g, "").trim().slice(0, 18);
        const i = S.pj.pairs.findIndex((x) => x.includes("me"));
        if (!v || i < 0) return;
        if (S.pj.names.some((n, j) => j !== i && n.toLowerCase() === v.toLowerCase())) return Toast.show("Ese nombre ya lo tiene otra pareja", "Prueba con otro");
        S.pj.names[i] = v;
        document.querySelector(".al-pair.mine .pj-name").textContent = v;
        document.querySelector(".story-card h3").textContent = `Sois ${v}: ${pjQ(mate).name} y tú`;
        header();
        // (no se guarda aquí: sin punto de control, al recargar se saltaría el episodio; el nombre se guarda en el siguiente)
        Toast.show("✏️ ¡Nombre cambiado!", `Desde hoy sois ${v}`);
      });
      $("#story-next").addEventListener("click", then);
      });
    };
    const mineA = at("me");
    const cands = keys.filter((k) => k !== "me").map((k) => {
      const a = at(k);
      const cubre = Object.keys(a).filter((x) => a[x] - (mineA[x] || 0) >= 2).sort((x, y) => a[y] - mineA[y] - (a[x] - mineA[x])).slice(0, 2).map((x) => ATTR_NAMES[x]);
      return `<button class="al-q" data-p="${k}"><i style="background-image:url('${photo(pjQ(k))}')"></i><b>${esc(pjQ(k).name)}</b><small>${cubre.length ? `Te cubre: ${esc(cubre.join(", "))}` : "Parecida a ti"}</small></button>`;
    }).join("");
    setSet("werkroom");
    header();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">👯 All Stars en parejas · los carteles</p>
        <h3>¿Con quién quieres ir?</h3>
        <p class="muted">Al llegar, producción os da un cartel a cada una: escribe el nombre de la reina con la que quieres hacer pareja. Si ella ha escrito el tuyo, sois pareja toda la temporada. Mejor alguien que te complemente.</p>
        <div class="al-cands">${cands}</div>
      </div>`;
    document.querySelectorAll(".al-q").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.p;
      const p = clamp(0.55 + relOf(pjQ(k)) * 0.08 + (comp("me", k) - 6.5) * 0.12, 0.15, 0.95);
      if (Math.random() < p) return finish(["me", k], null, `🤝 ¡Coincidís! ${esc(pjQ(k).name)} también había escrito tu nombre.`);
      finish(null, k, `🙅 ${esc(pjQ(k).name)} había escrito otro nombre. Te toca con quien también se ha quedado sin su primera opción.`);
    }));
  }
  /** Lip sync de las dos peores parejas: baila una de cada pareja; la pareja que pierde se va entera. */
  function pjLipSync(bottomRows) {
    setSet("stage");
    const keys = bottomRows.map((r) => keyOf(r.q));
    const prs = pjPairs().filter((p) => p.some((k) => keys.includes(k))).slice(0, 2);
    const mine = prs.find((p) => p.includes("me"));
    const other = prs.find((p) => p !== mine);
    const libre = S.pj.libre === S.ep;
    const card = (eyebrow, title, html, btn = "Siguiente episodio") => {
      header();
      body().innerHTML = `<div class="story-card"><p class="eyebrow">${eyebrow}</p><h3>${title}</h3>${html}<button class="btn btn-primary" id="story-next">${btn}</button></div>`;
    };
    const close = (win, lose, note = "") => {
      logEv(`Lip sync por parejas: ${win.map((k) => (k === "me" ? S.queen.name : pjQ(k).name)).join(" y ")} ganan a ${lose.map((k) => (k === "me" ? S.queen.name : pjQ(k).name)).join(" y ")}${libre ? " (nadie se va)" : ""}`);
      const extra = note ? `<p class="muted">${note}</p>` : "";
      if (libre) {
        card("💖 ¡Momento histórico!", "Shantay... os quedáis las cuatro", `${extra}<div class="al-grid">${pjBox(win)}${pjBox(lose)}</div><p>${lose.includes("me") ? "Habéis perdido el lip sync, pero Supremme no quiere despedirse de nadie esta noche." : "Supremme no quiere despedirse de nadie esta noche: las dos parejas siguen."} <b>No habrá otra oportunidad así.</b></p>`);
        return endEpisodeBtn();
      }
      if (lose.includes("me")) {
        const mate = pjQ(pjMate("me"));
        eliminate(mate);
        return aftermath(pjQ(win.find((k) => k !== "me")), `${extra}Vuestra pareja pierde el lip sync contra ${pjNames(win)}. ${esc(mate.name)} y tú os vais juntas.`);
      }
      lose.forEach((k) => eliminate(pjQ(k)));
      card("Lip sync for your life · por parejas", win.includes("me") ? "¡Seguís en la competición!" : `${pjNames(win)}, shantay you stay`, `${extra}<div class="al-grid">${pjBox(win)}${pjBox(lose, "fuera")}</div><p><b>${pjNames(lose)}</b>, sashay away. Se va la pareja entera.</p>`);
      endEpisodeBtn();
    };
    // Tu pareja no está en el bottom: lo ves desde el fondo del escenario
    if (!mine) {
      const [A, B] = prs;
      const ra = pjRep(A), rb = pjRep(B);
      const [w] = simLS(pjQ(ra), pjQ(rb));
      const win = w.id === ra ? A : B, lose = win === A ? B : A;
      const rl = win === A ? rb : ra;
      const she = Math.random() < 0.25 ? `🚨 A mitad de canción, ${esc(pjQ(pjMate(rl)).name)} pulsa el botón de she-mergency y entra por ${esc(pjQ(rl).name)}. No ha sido suficiente.` : "";
      return close(win, lose, `Bailan ${esc(pjQ(ra).name)} y ${esc(pjQ(rb).name)}. ${she}`);
    }
    const mate = pjMate("me"), rv = pjRep(other);
    const yo = (note) => playLS(pjQ(rv), { eyebrow: "💄 Lip sync for your life · por parejas", curtain: "LIP SYNC FOR YOUR LIFE" }, (won) => {
      if (window.__forceLose) { won = false; if (window.__forceLose === "once") window.__forceLose = false; } // solo pruebas
      close(won ? mine : other, won ? other : mine, note);
    });
    header();
    Music.play("tension");
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">💄 Lip sync for your life · por parejas</p>
        <h3>${esc(pjNameOf(mine))} vs ${esc(pjNameOf(other))}</h3>
        <div class="al-grid">${pjBox(mine)}${pjBox(other)}</div>
        <p>De cada pareja baila una. Por ellas sale <b>${esc(pjQ(rv).name)}</b>. ¿Quién sale por vosotras?</p>
        <p class="muted">Si baila ${esc(pjQ(mate).name)}, a mitad de canción puedes pulsar el botón de she-mergency y entrar tú.</p>
        <div class="row"><button class="btn btn-ghost" id="pj-ella">🤝 Que baile ${esc(pjQ(mate).name)}</button><button class="btn btn-primary" id="pj-yo">💃 Bailo yo</button></div>
      </div>`;
    $("#pj-yo").addEventListener("click", () => yo(""));
    $("#pj-ella").addEventListener("click", () => {
      const [w] = simLS(pjQ(mate), pjQ(rv));
      const gana = w.id === mate;
      // Lo que se ve desde el lateral casi siempre es verdad
      const bien = Math.random() < 0.78 ? gana : !gana;
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Lip sync · mitad de la canción</p>
          <h3>${esc(pjQ(mate).name)} ${bien ? "va por delante" : "lo está pasando mal"}</h3>
          <div class="vs"><img src="${photo(pjQ(mate))}"><span>VS</span><img src="${photo(pjQ(rv))}"></div>
          <p>${bien ? "Desde el lateral se la ve segura: el público está con ella." : `Desde el lateral lo ves claro: ${esc(pjQ(rv).name)} se está comiendo el escenario.`} Tienes el botón delante.</p>
          <div class="row"><button class="btn btn-ghost" id="pj-no">🙏 Confío en ella</button><button class="btn btn-primary" id="pj-she">🚨 ¡She-mergency! Entro yo</button></div>
        </div>`;
      $("#pj-she").addEventListener("click", () => yo(`🚨 Pulsas el botón de she-mergency y entras por ${esc(pjQ(mate).name)}.`));
      $("#pj-no").addEventListener("click", () => { Music.stop(); close(gana ? mine : other, gana ? other : mine, `${esc(pjQ(mate).name)} acaba la canción ella sola.`); });
    });
  }
  /** Una semana sin ti (te has ido con tu pareja): gana una pareja y, salvo la semana de gracia, se va otra. */
  function pjSimWeek() {
    S.ep++;
    const tipo = pickReto();
    S.curTipo = tipo;
    S.curEpTipo = S.ep;
    S.epNames[S.ep] = EP_SHORT[tipo] || "Reto";
    const rows = pjPairs().map((p) => ({ p, s: p.reduce((t, k) => t + rivalScore(pjQ(k)), 0) / p.length + rnd(-8, 8) })).sort((a, b) => b.s - a.s);
    const n = rows.length;
    rows.forEach((r, i) => r.p.forEach((k) => mark(pjQ(k), i === 0 ? "WIN" : i >= n - 2 ? "BTM2" : i === 1 && n >= 5 ? "HIGH" : "SAFE")));
    const A = rows[n - 2].p, B = rows[n - 1].p;
    const ra = pjRep(A), rb = pjRep(B);
    const [w] = simLS(pjQ(ra), pjQ(rb));
    const win = w.id === ra ? A : B, lose = win === A ? B : A;
    const libre = S.pj.libre === S.ep;
    if (!libre) lose.forEach((k) => eliminate(pjQ(k)));
    const nn = (p) => p.map((k) => `<b>${esc(pjQ(k).name)}</b>`).join(" y ");
    return { pj: true, win: pjQ(rows[0].p[0]), text: `👑 Ganan ${nn(rows[0].p)} · ${libre ? `💖 ${nn(lose)} pierden el lip sync contra ${nn(win)}, pero esta semana no se va nadie.` : `💔 ${nn(lose)} pierden el lip sync contra ${nn(win)} y se van a casa.`}` };
  }
  /** Final con corona doble: las dos parejas se juegan la corona en un último lip sync. Gana la pareja entera. */
  function pjFinal(spect) {
    setSet("stage");
    S.epNames[S.ep] = "Final";
    const prs = pjPairs();
    const mine = prs.find((p) => p.includes("me"));
    const A = mine || prs[0], B = prs.find((p) => p !== A);
    const full = (p) => p.map((k) => (k === "me" ? S.queen.name : pjQ(k).name)).join(" y ");
    const intro = [
      ["host", pick1(["Reinas, bienvenidas a la gran final.", `Bienvenidas a la gran final de ${S.season.name}.`])],
      ["host", "Llegasteis de dos en dos, habéis ganado de dos en dos... y así vais a terminar: la final es pareja contra pareja."],
      ["host", "La pareja que gane el lip sync se lleva la corona. Pero ojo: puede que se corone a las dos... o solo a una."],
      ["judge", "Si las dos lo habéis dado todo cada semana, corona doble. Si una ha tirado de la otra toda la temporada, la corona es para ella."],
    ];
    const done = (win, lose) => {
      // ¿Las dos o solo una? Según lo que ha hecho cada una en la temporada (con un poco de azar)
      const tray = (k) => Object.values((S.pjTray || {})[k] || {});
      const quien = win.length === 2 ? DFTC.alianzas.coronaPareja(tray(win[0]), tray(win[1]), Math.random) : "a";
      const crowned = quien === "ambas" ? win.slice() : [quien === "a" ? win[0] : win[1]];
      const partner = win.find((k) => !crowned.includes(k));
      const nmK = (k) => (k === "me" ? S.queen.name : pjQ(k).name);
      crowned.forEach((k) => k !== "me" && mark(pjQ(k), "WINNER"));
      if (partner && partner !== "me") mark(pjQ(partner), "RUNNER-UP");
      lose.forEach((k) => k !== "me" && mark(pjQ(k), partner ? "3ª" : "RUNNER-UP"));
      const crown = crowned.length === 2
        ? [
            ["host", "Reinas, ha llegado el momento."],
            ["host", `${pjNameOf(win)}, habéis ganado el lip sync. Y las dos habéis ido de la mano toda la temporada...`],
            ["host", `Las ganadoras de ${S.season.name}... las nuevas reinas de Drag Race España son... ¡${full(win)}!`],
            ["ambrossi", "¡Que traigan dos coronas y dos cetros!"],
            ["judge", "Larga vida a las reinas."],
          ]
        : [
            ["host", "Reinas, ha llegado el momento."],
            ["host", `${pjNameOf(win)}, habéis ganado el lip sync. Pero esta corona no se reparte.`],
            ["judge", `${nmK(partner)}, has sido una gran compañera. Pero semana a semana, quien ha tirado de esta pareja ha sido ${nmK(crowned[0])}.`],
            ["host", `La ganadora de ${S.season.name}... la nueva reina de Drag Race España es... ¡${nmK(crowned[0])}!`],
            ["judge", "Larga vida a la reina."],
          ];
      const champ = crowned.find((k) => k !== "me") || crowned[0];
      dialog(crown, ctxWith(pjQ(win.find((k) => k !== "me"))), () => {
        if (crowned.includes("me")) {
          Confetti.burst(3000);
          if (crowned.length === 2) { S.flags.pjDuo = pjQ(pjMate("me")).name; S.flags.pjDuoId = pjMate("me"); }
          return theEnd(true, pjQ(partner || lose[0]), true);
        }
        const msg = crowned.length === 2 ? `La corona doble es para ${esc(full(win))}.` : `La corona es para ${esc(nmK(crowned[0]))}.`;
        if (mine) return theEnd(false, pjQ(champ), true, msg, partner === "me" ? 2 : 3);
        header();
        showTrack(() => theEnd(false, pjQ(champ), false, `Te fuiste en el episodio ${S.flags.outEp || "?"}. ${msg}`, S.flags.myPlace || S.out.length + 1), "Resultado final");
      });
    };
    dialog(intro, ctxWith(S.rivals[0]), () => {
      header();
      const rb = pjRep(B);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">👑 Gran final · pareja contra pareja</p>
          <h3>${esc(pjNameOf(A))} vs ${esc(pjNameOf(B))}</h3>
          <div class="al-grid">${pjBox(A)}${pjBox(B)}</div>
          <p>${mine ? `Bailáis las cuatro. Tú te mides con <b>${esc(pjQ(rb).name)}</b>.` : "Las cuatro en el escenario. La pareja que gane se lleva la corona: para las dos, o solo para una."}</p>
          <button class="btn btn-primary" id="story-next">${mine ? "👑 Lip sync por la corona" : "Ver el lip sync"}</button>
        </div>`;
      $("#story-next").addEventListener("click", () => {
        if (mine && !spect) return playLS(pjQ(rb), { eyebrow: "👑 Lip sync por la corona", curtain: "LIP SYNC POR LA CORONA" }, (won) => done(won ? A : B, won ? B : A));
        const [w] = simLS(pjQ(pjRep(A)), pjQ(rb));
        w.id === pjRep(A) ? done(A, B) : done(B, A);
      });
    });
  }

  // ------------------------------ All Stars por brackets ------------------------------
  // Como el All Stars 10 y 11: tres brackets que compiten por separado (tres semanas cada uno). Nadie se va:
  // las dos ganadoras del reto se llevan 2 puntos y hacen lip sync por la victoria (+1 la que gana); las demás
  // dan su punto MVQ a una compañera. Al final del bracket pasan las de más puntos. Luego, las reglas de siempre.
  const BR_NAMES = ["Rosa", "Naranja", "Morado"];
  const brQ = (k) => (k === "me" ? S.queen : qById(k));
  const brPts = (k, eps) => DFTC.alianzas.puntos(S.track[k], eps, S.br && S.br.mvq, k);
  // Lo que se aprecian dos reinas (tú cuentas con tu relación; entre ellas, si son del mismo grupo de amigas)
  const brRel = (a, b) => (a === "me" ? relOf(brQ(b)) : b === "me" ? relOf(brQ(a)) : groupAff(brQ(a), brQ(b)));
  const brAliada = (k) => (S.al && S.al.ep === S.ep ? ((S.al.pairs.find((p) => p.includes(k)) || []).find((x) => x !== k) || null) : null);
  /** Votos MVQ de las que no han hecho lip sync en un bracket (las reinas del juego; el tuyo lo eliges tú). */
  function brVotos(keys, top2, eps, mine) {
    const votos = {};
    DFTC.alianzas.votanMvq(keys, top2).forEach((k) => {
      if (k === "me") { if (mine) votos.me = mine; return; }
      votos[k] = DFTC.alianzas.eligeMvq({ yo: k, cands: keys, aliada: brAliada(k), rel: (x) => brRel(k, x), pts: (x) => brPts(x, eps), rnd: Math.random });
    });
    return votos;
  }
  // Tras el lip sync por la victoria: el punto MVQ. Si no estás en el top 2, eliges a quién se lo das
  function brMvqWeek(then) {
    const keys = S.br.groups[0];
    const eps = brEps(0).filter((e) => e <= S.ep);
    const top2 = keys.filter((k) => /WIN|TOP2/.test((S.track[k] || {})[S.ep] || ""));
    const nm = (k) => esc(k === "me" ? "Tú" : brQ(k).name);
    const reveal = (mine) => {
      const votos = brVotos(keys, top2, eps, mine);
      S.br.mvq = { ...(S.br.mvq || {}), [S.ep]: votos };
      const notes = [];
      Object.entries(votos).forEach(([de, a]) => {
        if (a === "me" && de !== "me") changeRel(brQ(de), 1);
        if (de === "me") changeRel(brQ(a), 1);
      });
      const ali = brAliada("me");
      if (ali && votos[ali] && votos[ali] !== "me") { changeRel(brQ(ali), -1); notes.push(`💔 Tu aliada, ${nm(ali)}, no te ha dado su punto: se lo ha dado a ${nm(votos[ali])}.`); }
      const mios = Object.entries(votos).filter(([, a]) => a === "me").map(([de]) => de);
      logEv(`Votos MVQ del Bracket Rosa: ${Object.entries(votos).map(([de, a]) => `${de === "me" ? S.queen.name : brQ(de).name} a ${a === "me" ? S.queen.name : brQ(a).name}`).join(", ")}`);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">⭐ Bracket Rosa · votos MVQ</p>
          <h3>${mios.length ? `Recibes ${mios.length} punto${mios.length > 1 ? "s" : ""} MVQ` : "Esta semana no recibes ningún punto MVQ"}</h3>
          <p class="muted">Supremme lee los votos: cada una ha dado su punto a la reina que ha querido.</p>
          <div class="al-grid">${Object.entries(votos).map(([de, a]) => `<div class="al-pair ${de === "me" || a === "me" ? "mine" : ""}">${brFace(de)}<span class="mvq-arrow">⭐ →</span>${brFace(a)}</div>`).join("")}</div>
          ${notes.map((t) => `<p class="twist-note">${t}</p>`).join("")}
          <button class="btn btn-primary" id="story-next">Ver la clasificación</button>
        </div>`;
      $("#story-next").addEventListener("click", then);
    };
    if (top2.includes("me")) return reveal(null);
    const ali = brAliada("me");
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">⭐ Bracket Rosa · tu punto MVQ</p>
        <h3>¿A quién le das tu punto?</h3>
        <p class="muted">Las que no habéis hecho lip sync dais un punto a una compañera del bracket. Al acabar la tercera semana pasan las de más puntos: piensa a quién ayudas.</p>
        <div class="al-cands">${keys.filter((k) => k !== "me").map((k) => `<button class="al-q" data-p="${k}"><i style="background-image:url('${photo(brQ(k))}')"></i><b>${nm(k)}</b><small>${brPts(k, eps)} pts${k === ali ? " · tu aliada" : ""}${top2.includes(k) ? " · top 2 esta semana" : ""}</small></button>`).join("")}</div>
      </div>`;
    document.querySelectorAll(".al-q").forEach((b) => b.addEventListener("click", () => reveal(b.dataset.p)));
  }
  const brWins = (k, eps) => eps.filter((e) => /WIN/.test((S.track[k] || {})[e] || "")).length;
  const brRank = (keys, eps) => keys.map((k) => ({ k, p: brPts(k, eps), w: brWins(k, eps), r: Math.random() })).sort((a, b) => b.p - a.p || b.w - a.w || a.r - b.r);
  const brEps = (g) => Array.from({ length: S.br.per }, (_, i) => S.br.start[g] + i);
  const brFace = (k, extra = "") => `<span class="${k === "me" ? "me" : ""}"><i style="background-image:url('${photo(brQ(k))}')"></i>${esc(k === "me" ? "Tú" : brQ(k).name)}${extra}</span>`;
  function brTable(g, eps, adv) {
    const R = (adv && S.br.fin && S.br.fin[g]) || brRank(S.br.groups[g], eps);
    return `<div class="br-box" style="--grp:${BR_COLORS[g].c}"><b>${BR_COLORS[g].n}</b>${R.map((x, i) => `<span class="${x.k === "me" ? "me" : ""} ${adv && i < S.br.adv ? "adv" : adv ? "fuera" : ""}"><i style="background-image:url('${photo(brQ(x.k))}')"></i>${esc(x.k === "me" ? "Tú" : brQ(x.k).name)}<em>${x.p} pts</em></span>`).join("")}</div>`;
  }
  // Alianzas por parejas dentro del bracket (regla compartida: src/core/alianzas.ts). Cada semana se pueden cambiar
  function alianzaWeek(then) {
    const keys = ["me", ...S.rivals.map(keyOf)];
    const labPrev = (k) => (S.track[k] || {})[S.ep - 1];
    const at = (k) => attrsOf(brQ(k));
    const rel = (a, b) => (a === "me" ? relOf(brQ(b)) : b === "me" ? relOf(brQ(a)) : groupAff(brQ(a), brQ(b)));
    const comp = (a, b) => DFTC.alianzas.complemento(at(a), at(b));
    const val = (a, b) => comp(a, b) * 3 + rel(a, b) + rnd(-1.5, 1.5);
    const first = !S.al || !S.al.pairs;
    let pairs = first ? [] : S.al.pairs.map((p) => p.filter((k) => keys.includes(k))).filter((p) => p.length === 2);
    // Las reinas del juego rompen por interés (si su aliada quedó mal y ella bien, si se llevan mal...)
    const broke = [];
    if (!first) pairs = pairs.filter((p) => {
      const [a, b] = p;
      const quiere = (x, y) => x !== "me" && DFTC.alianzas.rompe({ suya: labPrev(y), deEllaAntes: labPrev(x), rel: rel(x, y), rnd: Math.random });
      if (quiere(a, b) || quiere(b, a)) { broke.push(p); return false; }
      return true;
    });
    const mine = pairs.find((p) => p.includes("me"));
    const exMine = !first && !mine ? broke.find((p) => p.includes("me")) : null;
    const nm = (k) => esc(k === "me" ? "Tú" : brQ(k).name);
    const finish = (myPair, msg = "") => {
      const fijas = pairs.filter((p) => !p.includes("me") && !(myPair || []).some((k) => p.includes(k)));
      S.al = { ep: S.ep, pairs: DFTC.alianzas.formarAlianzas(keys, val, myPair ? [myPair, ...fijas] : fijas) };
      const mate = (S.al.pairs.find((p) => p.includes("me")) || []).find((k) => k !== "me");
      logEv(`Alianzas del Bracket Rosa: ${S.al.pairs.map((p) => p.map((k) => (k === "me" ? S.queen.name : brQ(k).name)).join(" y ")).join(" · ")}`);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">👯 Bracket Rosa · alianzas de la semana</p>
          <h3>${mate ? `Tu aliada: ${nm(mate)}` : "Esta semana vas sola"}</h3>
          ${msg ? `<p class="twist-note">${msg}</p>` : ""}
          ${broke.filter((p) => !p.includes("me")).length ? `<p class="muted">💔 Alianzas rotas: ${broke.filter((p) => !p.includes("me")).map((p) => p.map(nm).join(" y ")).join(", ")}.</p>` : ""}
          <div class="al-grid">${S.al.pairs.map((p) => `<div class="al-pair ${p.includes("me") ? "mine" : ""}">${p.map((k) => brFace(k)).join("")}</div>`).join("")}</div>
          <p class="muted">El jurado os valora en pareja: vuestras notas se acercan. Pero si una hunde a la otra, se os juzga por separado.</p>
          <button class="btn btn-primary" id="story-next">¡Al reto!</button>
        </div>`;
      $("#story-next").addEventListener("click", then);
    };
    // Proponer alianza: acepta según lo que os complementáis, cómo os lleváis y si ya tiene aliada
    const propose = (k, fallback) => {
      const taken = pairs.some((p) => p.includes(k));
      const p = clamp(0.55 + relOf(brQ(k)) * 0.08 + (comp("me", k) - 6.5) * 0.12 - (taken ? 0.2 : 0), 0.15, 0.95);
      if (Math.random() < p) return finish(["me", k], `🤝 ${nm(k)} acepta ser tu aliada${taken ? " (y deja a su pareja de antes)" : ""}.`);
      return finish(fallback, `🙅 ${nm(k)} no quiere: prefiere ${taken ? "seguir con su aliada" : "ir por su cuenta"}.${fallback ? " Sigues con la de antes." : ""}`);
    };
    const pickList = (fallback) => {
      const mineA = at("me");
      const cands = keys.filter((k) => k !== "me").map((k) => {
        const a = at(k);
        const cubre = Object.keys(a).filter((x) => a[x] - (mineA[x] || 0) >= 2).sort((x, y) => a[y] - mineA[y] - (a[x] - mineA[x])).slice(0, 2).map((x) => ATTR_NAMES[x]);
        const con = pairs.find((p) => p.includes(k) && !p.includes("me"));
        return `<button class="al-q" data-p="${k}"><i style="background-image:url('${photo(brQ(k))}')"></i><b>${nm(k)}</b><small>${cubre.length ? `Te cubre: ${esc(cubre.join(", "))}` : "Parecida a ti"}${con ? ` · va con ${nm(con.find((x) => x !== k))}` : ""}</small></button>`;
      }).join("");
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">👯 Bracket Rosa · alianzas</p>
          <h3>${first ? "Elige a tu aliada" : "¿A quién le propones alianza?"}</h3>
          ${exMine ? `<p class="twist-note">💔 ${nm(exMine.find((k) => k !== "me"))} ha roto vuestra alianza.</p>` : ""}
          <p class="muted">Mejor alguien que te complemente: fuerte en lo que tú flojeas.</p>
          <div class="al-cands">${cands}</div>
        </div>`;
      document.querySelectorAll(".al-q").forEach((b) => b.addEventListener("click", () => propose(b.dataset.p, fallback)));
    };
    if (first || !mine) return pickList(null);
    const mate = mine.find((k) => k !== "me");
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">👯 Bracket Rosa · alianzas</p>
        <h3>¿Sigues con ${nm(mate)}?</h3>
        <div class="al-grid"><div class="al-pair mine">${brFace("me")}${brFace(mate)}</div></div>
        <p class="muted">La semana pasada: tú ${esc(labPrev("me") || "–")}, ella ${esc(labPrev(mate) || "–")}.</p>
        <div class="row"><button class="btn btn-ghost" id="al-change">Cambiar de aliada</button><button class="btn btn-primary" id="al-keep">Seguimos juntas</button></div>
      </div>`;
    $("#al-keep").addEventListener("click", () => finish(mine));
    $("#al-change").addEventListener("click", () => pickList(mine));
  }
  function brInit(then) {
    const per = DFTC.alianzas.BRACKET_SEMANAS;
    const others = shuffle(S.rivals.map(keyOf));
    const size = Math.floor((others.length + 1) / 3);
    const groups = [["me", ...others.slice(0, size - 1)], others.slice(size - 1, 2 * size - 1), others.slice(2 * size - 1, 3 * size - 1)];
    S.br = { groups, per, start: [1, 1 + per, 1 + 2 * per], adv: Math.ceil(size / 2), merged: false };
    S.rivals = groups[0].filter((k) => k !== "me").map(qById).filter(Boolean);
    header(); // arriba ya solo tu bracket
    logEv(`All Stars por brackets: ${S.queen.name} compite en el Bracket Rosa`);
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">🏆 All Stars por brackets</p>
        <h3>Así quedan los tres brackets</h3>
        <p class="muted">Cada bracket compite tres semanas. Nadie se va a casa: las dos ganadoras del reto se llevan 2 puntos y hacen lip sync por la victoria (la que gana, 1 más). Las demás dan su punto MVQ a la compañera que quieran. Pasan las ${Math.ceil(size / 2)} con más puntos. Dentro de cada bracket os aliaréis por parejas.</p>
        <div class="br-grid">${groups.map((g, i) => `<div class="br-box" style="--grp:${BR_COLORS[i].c}"><b>${BR_COLORS[i].n}${i === 0 ? " · el tuyo" : ""}</b>${g.map((k) => brFace(k)).join("")}</div>`).join("")}</div>
        <p>Empieza el <b>Bracket Rosa</b>: el tuyo. Los otros dos esperan su turno.</p>
        <button class="btn btn-primary" id="story-next">¡A competir!</button>
      </div>`;
    $("#story-next").addEventListener("click", then);
  }
  // Una semana de un bracket que no es el tuyo (se ve en el resumen)
  function brSimWeek(keys) {
    S.ep++;
    const tipo = pickReto();
    S.curTipo = tipo;
    S.curEpTipo = S.ep;
    S.epNames[S.ep] = EP_SHORT[tipo] || "Reto";
    const rows = keys.map((k) => ({ k, s: rivalScore(qById(k)) + (S.form[k] || 0) + rnd(-10, 10) })).sort((a, b) => b.s - a.s);
    const L = DFTC.weekLabels(rows.map((r) => ({ key: r.k })), { twist: "brackets", nb: 0, bottom: [] });
    rows.forEach((r, i) => ((S.track[r.k] = S.track[r.k] || {})[S.ep] = L[i]));
    const [w] = simLS(qById(rows[0].k), qById(rows[1].k));
    S.track[w.id][S.ep] = "WIN";
    // Votos MVQ de este bracket
    const eps = Array.from({ length: S.ep }, (_, i) => i + 1);
    S.br.mvq = { ...(S.br.mvq || {}), [S.ep]: brVotos(keys, [rows[0].k, rows[1].k], eps, null) };
    return w;
  }
  // Fin de semana en la fase de grupos: la clasificación del bracket o, si es la última semana, el corte
  function bracketWeekEnd() {
    const B = S.br;
    const eps = brEps(0).filter((e) => e <= S.ep);
    header();
    if (S.ep < B.start[0] + B.per - 1) {
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">🏆 Bracket Rosa · semana ${eps.length} de ${B.per}</p>
          <h3>Así va tu bracket</h3>
          ${brTable(0, eps, false)}
          <p class="muted">Nadie se va a casa. Al acabar la semana ${B.per}, pasan las ${B.adv} con más puntos.</p>
          <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
        </div>`;
      return endEpisodeBtn();
    }
    // Último episodio del bracket: pasan las mejores (la mitad); las demás, fuera (ELIM en esta semana)
    const R0 = brRank(B.groups[0], eps);
    const nAdv = B.adv;
    // Se guarda la clasificación del corte: al apuntar ELIM se pisa la etiqueta de esa semana (y sus puntos)
    B.fin = { 0: R0.map((x) => ({ k: x.k, p: x.p })) };
    const meAdv = R0.slice(0, nAdv).some((x) => x.k === "me");
    R0.slice(nAdv).forEach((x) => { if (x.k !== "me") eliminate(qById(x.k)); else mark(S.queen, "ELIM"); });
    const adv = R0.slice(0, nAdv).map((x) => x.k);
    const lastEp = S.ep;
    // Mientras tanto, los otros dos brackets
    const notes = [];
    [1, 2].forEach((g) => {
      const keys = B.groups[g];
      const wins = [];
      for (let i = 0; i < B.per; i++) wins.push(brSimWeek(keys));
      const R = brRank(keys, brEps(g));
      B.fin[g] = R.map((x) => ({ k: x.k, p: x.p }));
      R.slice(nAdv).forEach((x) => { S.track[x.k][S.ep] = "ELIM"; S.out.unshift(qById(x.k)); });
      adv.push(...R.slice(0, nAdv).map((x) => x.k));
      notes.push(`<b>${BR_COLORS[g].n}</b>: ganan reto ${wins.map((q) => esc(q.name)).join(", ")}. Pasan ${R.slice(0, nAdv).map((x) => `<b>${esc(qById(x.k).name)}</b>`).join(", ").replace(/, ([^,]*)$/, " y $1")}.`);
    });
    B.merged = true;
    S.al = null; // desde aquí, cada una por su cuenta
    S.rivals = adv.filter((k) => k !== "me").map(qById).filter(Boolean);
    logEv(`Fin de los brackets. Pasan ${adv.map((k) => brQ(k).name).join(", ")}`);
    // El corte, como en el programa: Supremme lee los puntos de tu bracket
    const nmK = (k) => (k === "me" ? S.queen.name : brQ(k).name);
    const lista = (ks) => ks.map(nmK).join(", ").replace(/, ([^,]*)$/, " y $1");
    const pasan = R0.slice(0, nAdv), fuera = R0.slice(nAdv);
    const corte = [
      ["host", "Reinas del Bracket Rosa, se acabó la fase de grupos. Han hablado el jurado... y vosotras con vuestros votos."],
      ...pasan.map((x, i) => ["host", `${i === 0 ? "Con más puntos que nadie" : "Con"} ${x.p} puntos... ${nmK(x.k)}. ${x.k === "me" ? "Pasas" : "Pasa"} a la fase final.`]),
      ["host", `${lista(fuera.map((x) => x.k))}: no os llegan los puntos. Aquí se acaba vuestro camino... de momento.`],
      ["judge", "Cuando queden siete, la mejor eliminada de cada bracket se juega volver. Que nadie se relaje."],
    ];
    dialog(corte, ctxWith(brQ(R0[0].k === "me" ? (R0[1] || R0[0]).k : R0[0].k)), () => {
      if (!meAdv) {
        aftermath(brQ(R0[0].k), `No has pasado el corte del Bracket Rosa: pasan ${R0.slice(0, nAdv).map((x) => esc(brQ(x.k).name)).join(", ").replace(/, ([^,]*)$/, " y $1")}. Pero atenta: cuando queden siete, la mejor eliminada de cada bracket se juega volver.`);
        S.flags.outEp = lastEp;
        save();
        return;
      }
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">🏆 Fin de la fase de grupos</p>
          <h3>¡Pasas a la fase final!</h3>
          <div class="br-grid">${[0, 1, 2].map((g) => brTable(g, brEps(g), true)).join("")}</div>
          <p class="muted">${notes.join("<br>")}</p>
          <p>Se acabaron las alianzas: desde ahora, todas juntas y cada una por su cuenta. Las dos peores, al lip sync. Cuando quedéis siete, vuelve una eliminada y se decide todo en la Lalaparuza.</p>
          <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
        </div>`;
      endEpisodeBtn();
    });
  }
  /** All Stars por brackets: con siete en competición se acaba la temporada regular y llega la Lalaparuza final. */
  const brFinalToca = () => seasonInfo().twist === "brackets" && S.br && S.br.merged && !S.br.final && (S.meOut ? 0 : 1) + S.rivals.length <= 7;
  // Final del All Stars por brackets (como el All Stars 10): 1) lip sync de las eliminadas (la mejor de cada bracket),
  // la ganadora vuelve; 2) Lalaparuza a 8, por eliminatorias: las que pierden en la 1ª y la 2ª ronda se van; 3) las
  // dos últimas, lip sync por la corona.
  function bracketsFinal() {
    const B = S.br;
    B.final = true;
    setSet("stage");
    S.epNames[S.ep] = "Lalaparuza";
    const isOut = (k) => (k === "me" ? S.meOut : !S.rivals.some((q) => keyOf(q) === k));
    const lab = (k) => (k === "me" ? "Tú" : brQ(k).name);
    // La mejor eliminada de cada bracket, por sus puntos en el bracket (y su PPE de toda la temporada)
    const cands = B.groups.map((g, gi) => g.filter(isOut).map((k) => ({ k, p: (((B.fin || {})[gi] || []).find((x) => x.k === k) || { p: brPts(k, brEps(gi)) }).p + DFTC.ppe(Object.values(S.track[k] || {})) })).sort((a, b) => b.p - a.p)[0]).filter(Boolean).sort((a, b) => a.p - b.p).map((x) => x.k);
    const sk = (k) => (k === "me" ? 70 : skillOf(brQ(k)));
    const duel = (a, b, eyebrow, curtain, cb) => {
      if (a === "me" || b === "me") {
        const rv = a === "me" ? b : a;
        return playLS(brQ(rv), { eyebrow, curtain }, (won) => cb(won ? "me" : rv, won ? rv : "me"));
      }
      const [w, l] = simLS(brQ(a), brQ(b));
      cb(keyOf(w), keyOf(l));
    };
    const card = (eyebrow, title, html, btn, then) => {
      header();
      body().innerHTML = `<div class="story-card"><p class="eyebrow">${eyebrow}</p><h3>${title}</h3>${html}<button class="btn btn-primary" id="story-next">${btn}</button></div>`;
      $("#story-next").addEventListener("click", then);
    };
    const faces = (ks, cls = "") => `<div class="call-faces ${cls}">${ks.map((k, i) => `<span class="${k === "me" ? "me" : ""}" style="--i:${i}"><i style="background-image:url('${photo(brQ(k))}')"></i>${esc(lab(k))}</span>`).join("")}</div>`;
    const back = (k) => {
      if (k === "me") { S.meOut = false; S.flags.aftermath = 0; Toast.show("🔁 ¡Vuelves a la competición!", "A por la Lalaparuza"); }
      else { const q = qById(k); S.out = S.out.filter((x) => x !== q); S.rivals.push(q); }
      (S.track[k] = S.track[k] || {})[S.ep - 1] = "RTRN"; // en la última semana, como en el programa
      logEv(`${lab(k)} vuelve en el lip sync de las eliminadas`);
    };
    const intro = [
      ["host", `Reinas, quedáis ${(S.meOut ? 0 : 1) + S.rivals.length}. Se acabó la temporada regular.`],
      ["host", "Pero antes de la Lalaparuza... ¡que pasen las eliminadas! La mejor de cada bracket se juega volver en un lip sync."],
    ];
    dialog(intro, ctxWith(S.rivals[0] || pick1(S.out)), () => {
      if (cands.length < 2) { if (cands[0]) back(cands[0]); return lalaparuza(); }
      card("🔁 Lip sync de las eliminadas", "Solo una vuelve", `<p>La mejor eliminada de cada bracket: ${cands.map((k) => `<b>${esc(lab(k))}</b>`).join(", ").replace(/, ([^,]*)$/, " y $1")}. Primero bailan las dos con menos puntos; la que gane, contra la mejor.</p>${faces(cands)}`, cands.includes("me") ? "💃 ¡Al escenario!" : "Ver el lip sync", () =>
        duel(cands[0], cands[1], "🔁 Lip sync de las eliminadas", "VUELVE UNA", (w1) => {
          if (!cands[2]) { back(w1); return card("🔁 Vuelve una eliminada", `¡${esc(lab(w1))} vuelve!`, faces([w1]), "A la Lalaparuza", lalaparuza); }
          card("🔁 Lip sync de las eliminadas", `${esc(lab(w1))} sigue`, `<p>Ahora, contra <b>${esc(lab(cands[2]))}</b>. La que gane, vuelve.</p>${faces([w1, cands[2]])}`, [w1, cands[2]].includes("me") ? "💃 ¡Al escenario!" : "Ver el lip sync", () =>
            duel(w1, cands[2], "🔁 Lip sync de las eliminadas", "VUELVE UNA", (w2) => { back(w2); card("🔁 Vuelve una eliminada", w2 === "me" ? "¡Vuelves a la competición!" : `¡${esc(lab(w2))} vuelve!`, faces([w2]), "A la Lalaparuza", lalaparuza); }));
        }));
    });
    // Lalaparuza a 8 por eliminatorias (la mejor contra la peor por PPE)
    function lalaparuza() {
      // (sin guardar aquí: el torneo no se puede retomar a medias y, con la final ya marcada, al recargar se saltaría; si se recarga, se repite la final)
      let pool = [...(S.meOut ? [] : ["me"]), ...S.rivals.map(keyOf)].sort((a, b) => DFTC.ppe(Object.values(S.track[b] || {})) - DFTC.ppe(Object.values(S.track[a] || {})));
      let round = 1;
      const lost = { 1: [], 2: [] };
      const play = () => {
        if (pool.length <= 2) return crown();
        const pairs = [];
        const bye = pool.length % 2 ? pool[0] : null;
        const rest = pool.filter((k) => k !== bye);
        for (let i = 0; i < rest.length / 2; i++) pairs.push([rest[i], rest[rest.length - 1 - i]]);
        const winners = bye ? [bye] : [];
        let di = 0;
        const next = (note) => {
          if (di >= pairs.length) {
            pool = pool.filter((k) => winners.includes(k));
            round++;
            return card(`👑 Lalaparuza · fin de la ${round - 1}ª ronda`, pool.length <= 2 ? "¡Ya tenemos el top 2!" : "Siguen en pie", `${note ? `<p class="twist-note">${note}</p>` : ""}${faces(pool)}`, pool.length <= 2 ? "Lip sync por la corona" : `${round}ª ronda`, play);
          }
          const [a, b] = pairs[di++];
          card(`👑 Lalaparuza · ${round}ª ronda · duelo ${di} de ${pairs.length}`, `${esc(lab(a))} vs ${esc(lab(b))}`, `${note ? `<p class="twist-note">${note}</p>` : ""}<p class="muted">La que pierda, se va a casa.</p>${faces([a, b])}`, a === "me" || b === "me" ? "💃 Mi lip sync" : "Ver el duelo", () =>
            duel(a, b, `👑 Lalaparuza · ${round}ª ronda`, "LALAPARUZA", (w, l) => {
              winners.push(w);
              const L = round === 1 ? "LOST1" : "LOST2";
              (S.track[l] = S.track[l] || {})[S.ep] = L;
              (lost[round] = lost[round] || []).push(l);
              if (l === "me") { S.meOut = true; S.flags.myPlace = round === 1 ? 5 : 3; }
              else eliminate(qById(l));
              if (S.track[l][S.ep] !== L) S.track[l][S.ep] = L; // eliminate() pone ELIM: aquí es «pierde en la ronda»
              next(`${esc(lab(w))} gana a ${esc(lab(l))}${l === "me" ? ": te vas a casa" : ""}.`);
            }));
        };
        next("");
      };
      play();
    }
    // Las dos últimas: TOP2 en la Lalaparuza y, en la final, lip sync por la corona
    function crown() {
      const [a, b] = pool2();
      [a, b].forEach((k) => ((S.track[k] = S.track[k] || {})[S.ep] = "TOP2"));
      S.ep++;
      S.epNames[S.ep] = "Final";
      const meIn = a === "me" || b === "me";
      card("👑 Gran final", `${esc(lab(a))} vs ${esc(lab(b))}`, `<p>Un último lip sync. Una corona.</p>${faces([a, b])}`, meIn ? "👑 Lip sync por la corona" : "Ver el lip sync", () =>
        duel(a, b, "👑 Lip sync por la corona", "LIP SYNC POR LA CORONA", (w, l) => {
          if (w === "me") return theEnd(true, brQ(l), true);
          if (l === "me") return theEnd(false, brQ(w), true, `${brQ(w).name} te gana la corona en la gran final.`, 2);
          (S.track[w] = S.track[w] || {})[S.ep] = "WINNER";
          (S.track[l] = S.track[l] || {})[S.ep] = "RUNNER-UP";
          return theEnd(false, brQ(w), false, `La corona se la lleva ${brQ(w).name}.`, S.flags.myPlace || 3);
        }));
    }
    function pool2() { return [...(S.meOut ? [] : ["me"]), ...S.rivals.map(keyOf)].slice(0, 2); }
  }

  // ------------------------------ Repesca (T3) ------------------------------
  // Si te eliminan antes de la repesca, esperas en casa y vuelves a intentarlo
  function goHomeRepesca(by) {
    S.meOut = true;
    S.flags.waitRepesca = 1;
    S.flags.myPlace = S.rivals.length + 1;
    if (S.track.me && S.track.me[S.ep]) mark(S.queen, "ELIM");
    S.phase = null;
    save();
    header();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">Te vas a casa... de momento</p>
        <h3>Sashay away, ${esc(S.queen.name)}</h3>
        ${by ? `<div class="vs"><img class="gone" src="${photo(S.queen)}"><span>💔</span><img src="${photo(by)}"></div>` : ""}
        <p>${twistOf() === "makeover" ? "Pero esta temporada irse no es para siempre. Mientras esperas en casa, la competición sigue. Cuando queden seis reinas, las eliminadas volveréis al taller para un makeover: cada una hará familia drag con una reina en competición, y la eliminada que mejor lo haga vuelve." : "Pero esta temporada hay <b>Segunda Oportunidrag</b>. Mientras esperas en casa, la competición sigue. Cuando queden siete reinas, las eliminadas volveréis al taller para un stand-up en parejas: si tu pareja gana, vuelves."}</p>
        <button class="btn btn-primary" id="story-next">Ver cómo sigue</button>
      </div>`;
    $("#story-next").addEventListener("click", repescaStep);
  }
  // ---------------- Repesca del makeover (Temporada 1) ----------------
  // Cuando quedan seis vuelven las eliminadas. Cada reina en competición hace familia drag con una de ellas (las parejas
  // las decide la ganadora del minirreto). La pareja más floja manda a su reina al lip sync; aparte, la eliminada que
  // mejor lo haga vuelve a la competición a salvo.
  const MK_AT = 6;
  const rpTwist = () => twistOf() === "repesca" || twistOf() === "makeover";
  // Nota de una eliminada por su cuenta (maquillaje, moda y carisma: lo que pide un makeover) y química de la pareja
  const mkSolo = (q) => clamp(Math.round(rivalScore(q) + (attrsOf(q).carisma - 5) * 1.5 + rnd(-8, 8)), 0, 99);
  const mkQuim = (a, b) => (a === S.queen ? clamp(relOf(b) * 3, -9, 9) : b === S.queen ? clamp(relOf(a) * 3, -9, 9) : rnd(-4, 4));
  // Muestra las parejas (y cómo se han decidido) antes del reto
  function mkShowPairs(pairs, how, then) {
    const label = (q) => (q === S.queen ? "Tú" : q.name);
    body().innerHTML = `
      <div class="story-card rp-draw">
        <p class="eyebrow">💄 La repesca · las parejas</p>
        <h3>${how}</h3>
        <div class="rp-pairs">${pairs.map((p, i) => `<div class="rp-pair ${p.c === S.queen || p.o === S.queen ? "me" : ""}" style="--i:${i}"><span><i style="background-image:url('${photo(p.c)}')"></i>${esc(label(p.c))}</span><b>+</b><span class="rp-slot done">${p.o ? `<i style="background-image:url('${photo(p.o)}')"></i>${esc(label(p.o))}` : "<em>Va sola</em>"}</span></div>`).join("")}</div>
        <p class="muted">La pareja más floja manda a su reina al lip sync. La eliminada que mejor lo haga, vuelve.</p>
        <button class="btn btn-primary" id="story-next">¡A maquillar!</button>
      </div>`;
    $("#story-next").addEventListener("click", then);
  }
  // Reparte las eliminadas. pick: la que eliges tú (si has ganado el minirreto)
  function mkPairs(pick, chooser) {
    const outs = shuffle(S.out.slice()).filter((q) => q !== pick);
    let mine = pick;
    if (!mine && outs.length) {
      // Quien reparte no es neutral: a una enemiga le da la eliminada más floja; a una amiga, la mejor
      const r = chooser ? relOf(chooser) : 0;
      const bySkill = outs.slice().sort((a, b) => skillOf(b) - skillOf(a));
      mine = r <= -1 ? bySkill[bySkill.length - 1] : r >= 1 ? bySkill[0] : outs[0];
    }
    const rest = outs.filter((q) => q !== mine);
    return [{ c: S.queen, o: mine || null }, ...shuffle(S.rivals.slice()).map((c) => ({ c, o: rest.shift() || null }))];
  }
  function makeoverEpisode() {
    flowGo("reto");
    setSet("werkroom");
    const winQ = S.miniWin && S.miniWin !== "me" ? qById(S.miniWin) : null;
    const start = (pairs, how) => {
      S.mkRp = { ep: S.ep, mate: (pairs[0].o || {}).id || null, pairs: pairs.map((p) => [p.c === S.queen ? "me" : p.c.id, p.o ? p.o.id : null]) };
      mkShowPairs(pairs, how, () => {
        body().innerHTML = `<div id="story-play"></div>`;
        Music.play("reto");
        RETOS.repescaMakeover.run($("#story-play"), (raw) => {
          cleanup = null;
          if (typeof window.__forceScore === "number") raw = window.__forceScore;
          Music.stop();
          mkResults(pairs, raw);
        });
      });
    };
    if (S.miniWin === "me" && S.out.length >= 2) {
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">Has ganado el minirreto</p>
          <h3>Tú repartes las parejas: elige primero a tu familia drag</h3>
          <div class="hub-grid">${S.out.map((q, i) => `<button class="hub-q" style="--i:${i}" data-id="${q.id}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span><small>${relOf(q) >= 1 ? "Os lleváis bien" : relOf(q) <= -1 ? "Hay tensión" : "Eliminada"}</small></button>`).join("")}</div>
        </div>`;
      return body().querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => start(mkPairs(qById(b.dataset.id)), `Has elegido a ${esc(qById(b.dataset.id).name)}. El resto, a tu gusto... o casi`)));
    }
    const pairs = mkPairs(null, winQ);
    const mate = pairs[0].o;
    const r = winQ ? relOf(winQ) : 0;
    const lines = winQ && mate ? [["r1", r <= -1 ? `{yo}, para ti... ${mate.name}. A ver qué haces con ella.` : r >= 1 ? `{yo}, te doy a ${mate.name}. Hacéis buena pareja.` : `{yo}, tú con ${mate.name}.`]] : [["host", "Las parejas las he hecho yo. ¡A trabajar!"]];
    dialog(lines, ctxWith(winQ || pick1(S.rivals)), () => start(pairs, winQ ? `${esc(winQ.name)} ha ganado el minirreto y reparte las parejas` : "Las parejas de la repesca"));
  }
  function mkResults(pairs, raw) {
    const forced = typeof window.__forceScore === "number";
    const mine = forced ? raw : myDado(raw);
    // Nota de cada eliminada por su cuenta (la tuya: lo bien que la has hecho brillar)
    const solo = new Map(pairs.filter((p) => p.o).map((p) => [p.o, p.c === S.queen ? clamp(Math.round(mine * 0.5 + mkSolo(p.o) * 0.5), 0, 99) : mkSolo(p.o)]));
    pairs.forEach((p) => {
      const c = p.c === S.queen ? mine : rivalScore(p.c);
      p.s = p.o ? Math.round(c * 0.6 + solo.get(p.o) * 0.4 + mkQuim(p.c, p.o)) : c;
    });
    pairs.sort((a, b) => b.s - a.s);
    const n = pairs.length;
    pairs.forEach((p, k) => mark(p.c, k === 0 ? "WIN" : k === 1 ? "HIGH" : k >= n - 2 ? "BTM2" : "SAFE"));
    if (pairs[0].c === S.queen) { S.wins++; Confetti.burst(1500); }
    // Vuelve la eliminada con mejor nota por su cuenta
    const back = [...solo.entries()].sort((a, b) => b[1] - a[1])[0];
    const backQ = back ? back[0] : null;
    S.flags.repesca = true;
    S.mkRp = null;
    const RES = (k) => (k === 0 ? "win" : k >= n - 2 ? "btm" : "safe");
    header();
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">💄 La repesca · resultados por parejas</p>
        <h3>${pairs[0].c === S.queen ? "¡Vuestra familia gana el reto! 👑" : `Ganan ${esc(pairs[0].c.name)}${pairs[0].o ? ` y ${esc(pairs[0].o.name)}` : ""}`}</h3>
        ${pairRankHTML(pairs.map((p, k) => ({ c: p.c, o: p.o, me: p.c === S.queen, res: RES(k) })))}
        <p class="muted">${esc(pairs[n - 2].c === S.queen ? "Tú" : pairs[n - 2].c.name)} y ${esc(pairs[n - 1].c === S.queen ? "tú" : pairs[n - 1].c.name)}, al lip sync. Pero antes: ¿qué eliminada vuelve?</p>
        <button class="btn btn-primary" id="story-next">Continuar</button>
      </div>`;
    $("#story-next").addEventListener("click", () => {
      const fin = () => mkLipSync(pairs.slice(-2).map((p) => p.c));
      if (!backQ) return fin();
      S.out = S.out.filter((q) => q !== backQ);
      S.rivals.push(backQ);
      mark(backQ, "RTRN");
      logEv(`${backQ.name} vuelve a la competición en la repesca del makeover`);
      dialog(
        [["host", "Eliminadas, habéis estado todas a la altura. Pero una ha brillado más que ninguna..."], ["host", `${backQ.name}... ¡vuelves a la competición!`], ...HISTORIA.regresoVuelve],
        ctxWith(backQ),
        fin,
        [
          { txt: "¡Bienvenida de nuevo, {r1}!", rel: { r1: 1 }, reply: ["r1", "¡Gracias, reina! Esta vez voy a por todas."] },
          { txt: "Pues ya somos una más para echar...", rel: { r1: -1 }, bonus: 80, reply: ["r1", "Tranquila, que empiezo por ti."] },
        ],
      );
    });
  }
  function mkLipSync(two) {
    const [a, b] = two;
    const finish = (stay, go) => {
      if (go === S.queen) return aftermath(stay, "La repesca te ha dejado en el lip sync... y no ha salido.");
      nemEvent("elim", stay, go);
      eliminate(go);
      header();
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Lip sync for your life</p>
          <h3>${esc(stay === S.queen ? "Tú" : stay.name)}, shantay you stay</h3>
          <div class="vs"><img src="${photo(stay)}"><span>💔</span><img class="gone" src="${photo(go)}"></div>
          <p><b>${esc(go.name)}</b>, sashay away.</p>
          <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
        </div>`;
      endEpisodeBtn();
    };
    if (a !== S.queen && b !== S.queen) {
      const [w, l] = simLS(a, b);
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Lip sync for your life</p>
          <h3>${esc(a.name)} vs ${esc(b.name)}</h3>
          <div class="vs"><img src="${photo(a)}"><span>VS</span><img src="${photo(b)}"></div>
          <button class="btn btn-primary" id="story-ls">Ver el veredicto</button>
        </div>`;
      return $("#story-ls").addEventListener("click", () => finish(w, l));
    }
    const rival = a === S.queen ? b : a;
    playLS(rival, { eyebrow: "💄 Lip sync for your life", text: "Tu pareja ha sido la más floja de la repesca. Toca defenderte.", curtain: "LIP SYNC FOR YOUR LIFE" }, (won) => (won ? finish(S.queen, rival) : finish(rival, S.queen)));
  }
  // Desde casa: vuelves al taller y haces familia drag con una reina en competición
  function homeMakeover() {
    if (S.flags.repesca) return;
    store.set(EPSTART_KEY, snapshot());
    S.ep++;
    S.epNames[S.ep] = "La repesca";
    S.curTipo = "repescaMakeover";
    S.curEpTipo = S.ep;
    S.flags.waitRepesca = 0;
    setSet("werkroom");
    header();
    const comp = shuffle(S.rivals.slice());
    const outs = shuffle(S.out.slice());
    const mate = comp[0];
    const pairs = [{ c: mate, o: S.queen }, ...comp.slice(1).map((c) => ({ c, o: outs.shift() || null }))];
    dialog(
      [["host", "¡Reinas eliminadas, volvéis al taller! Ha llegado LA REPESCA."], ["host", "Cada una hará familia drag con una reina en competición: makeover completo, maquillaje y vestuario."], ["host", "La eliminada que mejor lo haga... vuelve a la competición."], ["r1", "{yo}, me ha tocado contigo. Vamos a parecer hermanas."]],
      ctxWith(mate),
      () => mkShowPairs(pairs, `Tu familia drag: ${esc(mate.name)}`, () => {
        body().innerHTML = `<div id="story-play"></div>`;
        Music.play("reto");
        // Desde casa no maquillas tú: os maquilláis la una a la otra, y lo que cuenta es cómo lo haces tú
        S.mkRp = { ep: S.ep, mate: mate.id };
        RETOS.repescaMakeover.run($("#story-play"), (raw) => {
          cleanup = null;
          if (typeof window.__forceScore === "number") raw = window.__forceScore;
          Music.stop();
          S.mkRp = null;
          S.flags.repesca = true;
          const mine = typeof window.__forceScore === "number" ? raw : myDado(raw);
          const solo = new Map(pairs.filter((p) => p.o).map((p) => [p.o, p.o === S.queen ? mine : mkSolo(p.o)]));
          pairs.forEach((p) => (p.s = p.o ? Math.round(rivalScore(p.c) * 0.6 + solo.get(p.o) * 0.4 + mkQuim(p.c, p.o)) : rivalScore(p.c)));
          pairs.sort((a, b) => b.s - a.s);
          const n = pairs.length;
          pairs.forEach((p, k) => mark(p.c, k === 0 ? "WIN" : k === 1 ? "HIGH" : k >= n - 2 ? "BTM2" : "SAFE"));
          const backQ = [...solo.entries()].sort((a, b) => b[1] - a[1])[0][0];
          const two = pairs.slice(-2).map((p) => p.c);
          const [stay, go] = simLS(two[0], two[1]);
          eliminate(go);
          const meBack = backQ === S.queen;
          if (meBack) { mark(S.queen, "RTRN"); S.meOut = false; Achievements.unlock("segunda"); Confetti.burst(2000); Toast.show("🔁 ¡Has vuelto!", "La repesca te devuelve a la competición"); }
          else { S.out = S.out.filter((q) => q !== backQ); S.rivals.push(backQ); mark(backQ, "RTRN"); }
          logEv(`${meBack ? S.queen.name : backQ.name} vuelve a la competición en la repesca del makeover`);
          header();
          body().innerHTML = `
            <div class="story-card">
              <p class="eyebrow">💄 La repesca · resultados</p>
              <h3>${meBack ? `¡${esc(S.queen.name)} vuelve a la competición!` : `${esc(backQ.name)} vuelve a la competición`}</h3>
              ${pairRankHTML(pairs.map((p, k) => ({ c: p.c, o: p.o, res: k === 0 ? "win" : k >= n - 2 ? "btm" : "safe" })))}
              <p>💄 Lip sync: <b>${esc(stay.name)}</b> se queda y <b>${esc(go.name)}</b> se va a casa.</p>
              <button class="btn btn-primary" id="story-next">${meBack ? "Volver al taller" : "Continuar"}</button>
            </div>`;
          if (meBack) return endEpisodeBtn();
          $("#story-next").addEventListener("click", () => aftermath(null, "La repesca no ha salido bien.", S.flags.myPlace));
        });
      }),
    );
  }
  // ¿Toca la Segunda Oportunidrag? Cuando quedan siete reinas en competición
  const REPESCA_AT = BALANCE.repescaCuando;
  const repescaNow = () => twistOf() === "repesca" && !S.flags.repesca && !S.meOut && S.rivals.length + 1 <= REPESCA_AT;
  // Ranking de parejas en una sola columna, con puesto, las dos caras y su resultado
  function pairRankHTML(items) {
    // items: [{c, o, me, res: "win"|"safe"|"btm"}]
    const face = (q) => (q ? `<i style="background-image:url('${photo(q)}')"></i>` : `<i class="none"></i>`);
    const RES = { win: ["👑 Ganan", "win"], safe: ["A salvo", "safe"], btm: ["💔 Bottom", "btm"] };
    return `<ol class="rp-rank">${items.map((x, k) => `<li class="${x.me ? "me" : ""} ${RES[x.res][1]}" style="--i:${k}">
      <b class="rp-pos">${k + 1}º</b>
      <span class="rp-q">${face(x.c)}<em>${esc(x.me ? "Tú" : x.c.name)}</em></span>
      <span class="rp-plus">+</span>
      <span class="rp-q">${face(x.o)}<em>${x.o ? esc(x.o.name) : "sola"}</em></span>
      <span class="rp-res">${RES[x.res][0]}${x.back ? ` · 🔁 vuelve ${esc(x.o.name)}` : ""}</span></li>`).join("")}</ol>`;
  }
  // Lip sync a tres bandas: se salva una y se van dos (la inmune, si está en el bottom, se salva siempre)
  const immuneQ = () => (S.flags.immune === "me" ? S.queen : S.flags.immune ? qById(S.flags.immune) : null);
  function tripleVerdict(three, meWon) {
    const imm = immuneQ();
    if (imm && three.includes(imm)) return imm;
    if (meWon === true) return S.queen;
    const pool = three.filter((q) => q !== S.queen || meWon == null);
    return pool.slice(1).reduce((best, q) => simLS(best, q)[0], pool[0]);
  }
  function tripleLipSync(bottomRows, winner, rows) {
    // Vuelve la eliminada de la mejor pareja que tenga una (si la ganadora iba sola, la siguiente)
    const pairKey = (r) => (r.me ? "me" : r.q.id);
    const bestPair = (rows || [winner]).find((r) => S.rp && S.rp.ep === S.ep && S.rp.pairs[pairKey(r)]) || winner;
    const back = S.rp && S.rp.ep === S.ep && bestPair ? qById(S.rp.pairs[pairKey(bestPair)]) : null;
    if (!S.flags.rpRanked) {
      // 1) Ranking por parejas  2) vuelve la eliminada de la pareja ganadora (RTRN)  3) lip sync a tres
      S.flags.rpRanked = 1;
      const list = rows || [winner, ...bottomRows];
      const partner = (r) => { const id = S.rp && S.rp.pairs[r.me ? "me" : r.q.id]; return id ? qById(id) : null; };
      const nmR = (r) => esc(r.me ? "Tú" : r.q.name);
      header();
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">🔁 Segunda Oportunidrag · ranking por parejas</p>
          <h3>${winner.me ? "¡Vuestra pareja gana el reto! 👑" : partner(winner) ? `Ganan ${nmR(winner)} y ${esc(partner(winner).name)}` : `Gana ${nmR(winner)}, que iba sola`}</h3>
          ${pairRankHTML(list.map((r, k) => ({ c: r.me ? S.queen : r.q, o: partner(r), me: r.me, res: k === 0 ? "win" : bottomRows.includes(r) ? "btm" : "safe", back: r === bestPair && back })))}
          <p class="muted">Las reinas de las tres peores parejas van al lip sync a tres bandas: se salva una y se van dos.</p>
          <button class="btn btn-primary" id="story-next">Continuar</button>
        </div>`;
      return $("#story-next").addEventListener("click", () => {
        if (!back || !S.out.includes(back)) return tripleLipSync(bottomRows, winner, rows);
        S.flags.repesca = true;
        S.out = S.out.filter((q) => q !== back);
        S.rivals.push(back);
        mark(back, "RTRN");
        logEv(`${back.name} vuelve a la competición con la Segunda Oportunidrag`);
        header();
        dialog(
          [["host", `${bestPair.me ? "{yo}" : bestPair.q.name} y ${back.name}: ¡habéis ganado las dos!`], ["host", `${back.name}, te has ganado tu SEGUNDA OPORTUNIDRAG... ¡vuelves a la competición!`], ...HISTORIA.regresoVuelve],
          ctxWith(back),
          () => tripleLipSync(bottomRows, winner, rows),
          S.meOut ? undefined : [
            { txt: "¡Bienvenida de nuevo, {r1}!", rel: { r1: 1 }, reply: ["r1", "¡Gracias, reina! Esta vez voy a por todas."] },
            { txt: "Pues ya somos una más para echar...", rel: { r1: -1 }, bonus: 80, reply: ["r1", "Tranquila, que empiezo por ti."] },
          ],
        );
      });
    }
    S.flags.rpRanked = 0;
    S.flags.repesca = true;
    const three = bottomRows.map((r) => (r.me ? S.queen : r.q));
    const imm = immuneQ();
    const finish = (stay) => {
      S.flags.immune = null;
      const gone = three.filter((q) => q !== stay);
      const meGone = gone.includes(S.queen);
      gone.filter((q) => q !== S.queen).forEach((q) => { nemEvent("elim", stay, q); eliminate(q); });
      const place = S.rivals.length + 1;
      header();
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Lip sync a tres bandas</p>
          <h3>${esc(stay === S.queen ? "Tú" : stay.name)}, shantay you stay</h3>
          <div class="vs">${three.map((q) => `<img class="${q === stay ? "" : "gone"}" src="${photo(q)}">`).join("<span>·</span>")}</div>
          <p>${imm === stay ? `🛡️ ${esc(stay === S.queen ? "Tenías" : `${stay.name} tenía`)} la inmunidad: se salva. ` : ""}<b>${gone.map((q) => esc(q === S.queen ? "Tú" : q.name)).join("</b> y <b>")}</b>, sashay away. Se van dos de golpe.</p>
          <button class="btn btn-primary" id="story-next">Continuar</button>
        </div>`;
      if (meGone) return $("#story-next").addEventListener("click", () => aftermath(stay === S.queen ? null : stay, "El lip sync a tres bandas te ha mandado a casa.", `${place}º/${place + 1}º`));
      $("#story-next").textContent = "Siguiente episodio";
      endEpisodeBtn();
    };
    const others = three.filter((q) => q !== S.queen);
    if (!three.includes(S.queen)) {
      body().innerHTML = `
        <div class="story-card">
          <p class="eyebrow">💄 Lip sync a tres bandas</p>
          <h3>${three.map((q) => esc(q.name)).join(", ")}</h3>
          <div class="vs">${three.map((q) => `<img src="${photo(q)}">`).join("<span>·</span>")}</div>
          <p>Las tres lo dan todo. Solo una se queda${imm && three.includes(imm) ? ` (y ${esc(imm.name)} tiene la inmunidad)` : ""}.</p>
          <button class="btn btn-primary" id="story-ls">Ver el veredicto</button>
        </div>`;
      return $("#story-ls").addEventListener("click", () => finish(tripleVerdict(three)));
    }
    if (imm === S.queen) {
      Toast.show("🛡️ Tienes la inmunidad", "Haces el lip sync, pero te salvas pase lo que pase");
    }
    const strong = others.slice().sort((a, b) => skillOf(b) - skillOf(a))[0];
    playLS(strong, {
      eyebrow: "💄 Lip sync a tres bandas",
      text: `Contra ${others.map((q) => esc(q.name)).join(" y ")}. Solo se queda una: las otras dos se van.${imm && imm !== S.queen && three.includes(imm) ? ` Ojo: ${esc(imm.name)} tiene la inmunidad.` : ""}`,
      curtain: "LIP SYNC A TRES BANDAS",
    }, (won) => finish(tripleVerdict(three, won)));
  }
  // Al final del episodio, por sorpresa, vuelve una de las eliminadas
  function surpriseReturn(exclude, forced, then) {
    S.flags.repesca = true;
    const pool = S.out.filter((q) => !exclude.includes(q));
    if (!pool.length) return then();
    const back = forced && pool.includes(forced) ? forced : pool.slice().sort((a, b) => skillOf(b) + rnd(-12, 12) - skillOf(a))[0];
    S.out = S.out.filter((q) => q !== back);
    S.rivals.push(back);
    logEv(`${back.name} vuelve a la competición con la Segunda Oportunidrag`);
    header();
    dialog(
      [["host", "Un momento, reinas... que esto no ha terminado."], ["host", forced === back ? `${back.name}, tu pareja y tú habéis ganado las dos. Te has ganado tu SEGUNDA OPORTUNIDRAG... ¡y vuelves a la competición!` : "Las eliminadas se han batido en la SEGUNDA OPORTUNIDRAG. Y una de ellas... ¡vuelve a la competición!"], ...HISTORIA.regresoVuelve],
      ctxWith(back),
      then,
      S.meOut || exclude.includes(S.queen) ? undefined : [
        { txt: "¡Bienvenida de nuevo, {r1}!", rel: { r1: 1 }, reply: ["r1", "¡Gracias, reina! Esta vez voy a por todas."] },
        { txt: "Pues ya somos una más para echar...", rel: { r1: -1 }, bonus: 80, reply: ["r1", "Tranquila, que empiezo por ti."] },
      ],
    );
  }
  // Tú eres la maestra de ceremonias: presentas el show, no compites y estás a salvo
  function mcEpisode() {
    flowGo("mc");
    const comp = shuffle(S.rivals.slice());
    const outs = shuffle(S.out.slice());
    const pairs = comp.map((c) => ({ c, o: outs.shift() || null }));
    S.rp = { ep: S.ep, pairs: Object.fromEntries(pairs.filter((p) => p.o).map((p) => [p.c.id, p.o.id])), ps: {} };
    mark(S.queen, "MC");
    Achievements.unlock("mc");
    dialog(
      [["host", "{yo}, esta noche el escenario es tuyo: presenta a cada pareja y que no decaiga."], ["r1", "Nos dejas en buenas manos... o eso espero."]],
      ctxWith(pick1(S.rivals)),
      () => {
        body().innerHTML = `
          <div class="story-card intro">
            <img class="story-queen" src="${sprite(S.queen)}" alt="">
            <div>
              <p class="eyebrow">🎤 Maestra de ceremonias</p>
              <h3>Presentas la Segunda Oportunidrag</h3>
              <div class="rp-pairs">${pairs.map((p) => `<div class="rp-pair"><span><i style="background-image:url('${photo(p.c)}')"></i>${esc(p.c.name)}</span><b>+</b><span>${p.o ? `<i style="background-image:url('${photo(p.o)}')"></i>${esc(p.o.name)}` : "sola"}</span></div>`).join("")}</div>
              <p>No compites esta semana y estás a salvo. Si presentas con gracia, el jurado lo tendrá en cuenta.</p>
              <button class="btn btn-primary" id="story-go">¡Al escenario!</button>
            </div>
          </div>`;
        $("#story-go").addEventListener("click", () => {
          body().innerHTML = `<div id="story-play"></div>`;
          Music.play("reto");
          runSnatch($("#story-play"), (raw) => {
            cleanup = null;
            if (typeof window.__forceScore === "number") raw = window.__forceScore;
            Music.stop();
            S.points += Math.round(raw) * 5;
            if (raw >= 70) { S.advice += 4; Toast.show("🎤 ¡Qué maestra de ceremonias!", "Vuelves al taller con el ánimo arriba"); }
            pairs.forEach((p) => (p.s = p.o ? rivalScore(p.c) * 0.6 + rivalScore(p.o) * 0.4 + rnd(-6, 6) : rivalScore(p.c) + rnd(-6, 6)));
            pairs.sort((a, b) => b.s - a.s);
            const n = pairs.length, nb = n >= 5 ? 3 : 2;
            const top = pairs[0], btm = pairs.slice(-nb);
            const bestO = pairs.find((p) => p.o);
            const back = bestO ? bestO.o : null;
            pairs.forEach((p, k) => mark(p.c, k === 0 ? "WIN" : k >= n - nb ? `BTM${nb}` : k <= 1 ? "HIGH" : "SAFE"));
            if (back) { S.out = S.out.filter((q) => q !== back); S.rivals.push(back); mark(back, "RTRN"); logEv(`${back.name} vuelve con la Segunda Oportunidrag`); }
            const three = btm.map((p) => p.c);
            const stay = three.slice(1).reduce((b, q) => simLS(b, q)[0], three[0]);
            const gone = three.filter((q) => q !== stay);
            gone.forEach((q) => eliminate(q));
            S.flags.repesca = true;
            S.flags.immune = null;
            header();
            body().innerHTML = `
              <div class="story-card">
                <p class="eyebrow">🔁 Segunda Oportunidrag · resultados</p>
                <h3>${esc(top.c.name)} gana el reto${back ? ` y ${esc(back.name)} vuelve a la competición` : ""}</h3>
                ${pairRankHTML(pairs.map((p, k) => ({ c: p.c, o: p.o, res: k === 0 ? "win" : k >= n - nb ? "btm" : "safe", back: p.o && p.o === back })))}
                <p>💄 Lip sync a tres bandas: se salva <b>${esc(stay.name)}</b>. <b>${gone.map((q) => esc(q.name)).join("</b> y <b>")}</b> se van a casa.</p>
                <button class="btn btn-primary" id="story-next">Siguiente episodio</button>
              </div>`;
            endEpisodeBtn();
          }, PREGUNTAS, "🎤 Presentas el show", "Presentación", 4);
        }, { once: true });
      },
    );
  }
  // El sorteo de las parejas de la Segunda Oportunidrag, a la vista: cada reina en competición, una a una, saca a su eliminada
  // list: [{ a: reina en competición, b: su eliminada (o null si va sola), fixed: ya elegida }]
  function repescaSorteo(list, o, then) {
    const pool = [...new Set(list.map((p) => p.b).filter(Boolean))];
    const label = (q) => (q === S.queen ? "Tú" : q.name);
    const mine = (p) => p.a === S.queen || p.b === S.queen;
    let k = 0, timer = 0;
    const host = o.el || body();
    if (!o.el) setSet("werkroom");
    host.innerHTML = `
      <div class="story-card rp-draw">
        <p class="eyebrow">🎲 Segunda Oportunidrag · el sorteo de las parejas</p>
        <h3>${esc(o.title)}</h3>
        ${o.extra || ""}
        <div class="rp-pairs">${list.map((p, i) => `<div class="rp-pair ${mine(p) ? "me" : ""}" data-i="${i}" style="--i:${i}"><span><i style="background-image:url('${photo(p.a)}')"></i>${esc(label(p.a))}</span><b>+</b><span class="rp-slot"><i></i>?</span></div>`).join("")}</div>
        <p class="muted" id="rp-note" hidden>${o.note}</p>
        <div class="row"><button class="btn btn-ghost" id="rp-skip">Saltar el sorteo</button><button class="btn btn-primary" id="story-next" hidden disabled>${esc(o.go || "¡Al escenario!")}</button></div>
      </div>`;
    const slot = (i) => host.querySelector(`[data-i="${i}"] .rp-slot`);
    const put = (el, q, done) => {
      if (!el) return;
      el.innerHTML = q ? `<i style="background-image:url('${photo(q)}')"></i>${esc(label(q))}` : done ? "<em>Va sola</em>" : "<i></i>?";
      el.classList.toggle("spin", !done);
      el.classList.toggle("done", !!done);
    };
    const finish = () => {
      clearTimeout(timer);
      cleanup = null;
      list.forEach((p, i) => put(slot(i), p.b, true));
      const sk = host.querySelector("#rp-skip"), nt = host.querySelector("#rp-note"), go = host.querySelector("#story-next");
      if (sk) sk.hidden = true;
      if (nt) nt.hidden = false;
      if (go) { go.hidden = false; go.disabled = false; }
    };
    function next() {
      if (k >= list.length) return finish();
      const el = slot(k), p = list[k];
      // La que ya está elegida (o la que va sola) no gira
      if (p.fixed || !p.b || pool.length < 2) { put(el, p.b, true); k++; timer = setTimeout(next, 450); return; }
      let n = 0;
      const tick = () => {
        if (n < 9) { put(el, pool[(n * 3 + k) % pool.length], false); n++; timer = setTimeout(tick, 60 + n * 22); return; }
        put(el, p.b, true);
        if (mine(p)) Sound.powerup && Sound.powerup(); else Sound.countdown && Sound.countdown(false);
        k++;
        timer = setTimeout(next, mine(p) ? 1100 : 650);
      };
      tick();
    }
    cleanup = () => clearTimeout(timer);
    host.querySelector("#rp-skip").addEventListener("click", finish);
    host.querySelector("#story-next").addEventListener("click", () => { clearTimeout(timer); cleanup = null; then(); });
    timer = setTimeout(next, 600);
  }
  // Parejas de la Segunda Oportunidrag: cada reina en competición con una eliminada
  function repescaPairs(then) {
    const comp = [S.queen, ...S.rivals];
    const pool = shuffle(S.out.slice());
    const pairs = {};
    const ps = {};
    const assign = (myPick) => {
      const rest = pool.filter((q) => q !== myPick);
      if (myPick) pairs.me = myPick.id;
      // Tú siempre vas con pareja; si faltan eliminadas, alguna rival va sola
      // (si sobra una, va sola la que tiene la inmunidad)
      const imm = S.flags.immune && S.flags.immune !== "me" ? qById(S.flags.immune) : null;
      [...(myPick ? [] : [S.queen]), ...shuffle(S.rivals.filter((q) => q !== imm))].forEach((q) => { const o = rest.shift(); if (o) pairs[q === S.queen ? "me" : q.id] = o.id; });
      Object.values(pairs).forEach((id) => { const q = qById(id); if (q) ps[id] = clamp(Math.round(rivalScore(q) + rnd(-8, 8)), 0, 99); });
      S.rp = { ep: S.ep, pairs, ps };
      const list = [...(pairs.me ? [{ a: S.queen, b: qById(pairs.me), fixed: !!myPick }] : [{ a: S.queen, b: null }]), ...S.rivals.filter((q) => q !== imm).map((q) => ({ a: q, b: pairs[q.id] ? qById(pairs[q.id]) : null }))];
      repescaSorteo(list, {
        title: myPick ? `Tú ya has elegido: ${myPick.name}. El resto, a sorteo` : "¿Con quién te tocará?",
        extra: imm ? `<p class="twist-note">🎤 ${esc(imm.name)} es la maestra de ceremonias: no compite esta semana.</p>` : "",
        note: `Si vuestra pareja gana, ${pairs.me ? esc(qById(pairs.me).name) : "tu compañera"} vuelve a la competición. Si quedáis entre las tres peores, lip sync a tres bandas: solo se salva una.`,
      }, then);
    };
    if (S.miniWin !== "me" || pool.length < 2) return assign(null);
    body().innerHTML = `
      <div class="story-card">
        <p class="eyebrow">Has ganado el minirreto</p>
        <h3>Elige a tu pareja de comedia</h3>
        <div class="hub-grid">${pool.map((q, i) => `<button class="hub-q" style="--i:${i}" data-id="${q.id}"><i style="background-image:url('${photo(q)}')"></i><span>${esc(q.name)}</span><small>Eliminada</small></button>`).join("")}</div>
      </div>`;
    body().querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => assign(qById(b.dataset.id))));
  }
  // Stand-up a dúo en directo
  function liveStandPair(el, done) {
    const mate = S.rp && S.rp.pairs.me ? qById(S.rp.pairs.me) : null;
    const who = mate ? `con ${mate.name}` : "en solitario";
    const after = mate ? async (v) => {
      const rep = await IA.chat(`Hablas SOLO como ${mate.name}, ${S.meOut ? "reina en competición que hace pareja con una eliminada" : "reina eliminada que vuelve al taller"} en la Segunda Oportunidrag. ${aiProfile(mate)}`, `En el monólogo a dúo, ${S.queen.name} acaba de decir: «${v}». Sigue tú el chiste en una frase muy corta (máximo 18 palabras), con tu carácter y con gracia.`, { max: 60 }).catch(() => null);
      return rep ? { who: mate.name, t: rep, cls: "rival" } : null;
    } : undefined;
    const rounds = [
      { prompt: `🎙️ Arrancáis el monólogo ${who}`, sub: "Presenta el número y engancha al público.", ctx: `Stand-up a dúo de la Segunda Oportunidrag. ${S.queen.name} actúa ${who}. Valora la gracia y el ritmo.`, after },
      { prompt: "😂 El chiste sobre volver al taller", sub: S.meOut ? "Haz gracia con tu vuelta al taller." : mate ? `Haz gracia con la vuelta de ${mate.name} a la competición.` : "Haz gracia con la vuelta de las eliminadas.", ctx: "Chiste sobre las eliminadas que vuelven al taller de Drag Race España.", after },
      { prompt: "🎤 El remate final", sub: "Cerrad por todo lo alto.", ctx: "Remate final del monólogo a dúo.", after },
    ];
    liveRounds(el, { title: "Stand-up en parejas", icon: "🎙️", kind: "stand-up (monólogo de humor a dúo)", attr: "comedia", rounds, ph: "Tu chiste..." }, done);
  }
  // Semanas sin ti hasta que quedan siete reinas: doble eliminación y te juegas volver en un lip sync
  function repescaStep() {
    if (twistOf() === "makeover") {
      if (S.rivals.length <= MK_AT) return Curtain.run(() => homeMakeover(), "LA REPESCA");
      const r = simWeek();
      S.phase = null;
      save();
      const face = (q) => `<i class="tn-face" style="background-image:url('${photo(q)}')"></i>`;
      return showTrack(repescaStep, S.rivals.length > MK_AT ? "Siguiente semana" : "Siguiente semana: ¡quedan seis!",
        `${face(r.win)} 👑 Gana <b>${esc(r.win.name)}</b> · ${face(r.go)} 💔 <b>${esc(r.go.name)}</b> pierde el lip sync contra <b>${esc(r.stay.name)}</b> y se va a casa.`);
    }
    if (S.rivals.length <= REPESCA_AT) return Curtain.run(() => homeRepesca(), "SEGUNDA OPORTUNIDRAG");
    const r = simWeek();
    S.phase = null;
    save();
    const face = (q) => `<i class="tn-face" style="background-image:url('${photo(q)}')"></i>`;
    showTrack(repescaStep, S.rivals.length > REPESCA_AT ? "Siguiente semana" : "Siguiente semana: ¡quedan siete!",
      `${face(r.win)} 👑 Gana <b>${esc(r.win.name)}</b> · ${face(r.go)} 💔 <b>${esc(r.go.name)}</b> pierde el lip sync contra <b>${esc(r.stay.name)}</b> y se va a casa.`);
  }
  // Desde casa: vuelves al taller para el stand-up en parejas con una reina en competición
  function homeRepesca() {
    if (S.flags.repesca) return;
    // Copia de antes del capítulo (para poder repetirlo con Story.repetirEpisodio())
    store.set(EPSTART_KEY, snapshot());
    S.ep++;
    S.epNames[S.ep] = "Segunda Oportunidrag";
    S.flags.repesca = true;
    S.flags.waitRepesca = 0;
    setSet("werkroom");
    header();
    const mcQ = S.flags.immune ? qById(S.flags.immune) : null;
    if (mcQ) mark(mcQ, "MC");
    const comp = shuffle(S.rivals.filter((q) => q !== mcQ));
    const outs = shuffle(S.out.slice());
    const mate = comp[0];
    const pairs = [{ c: mate, o: null, me: true }, ...comp.slice(1).map((c) => ({ c, o: outs.shift() || null }))];
    S.rp = { ep: S.ep, pairs: { me: mate.id }, ps: {}, home: true };
    // Primero el anuncio; luego el sorteo de las parejas, a la vista; y tu compañera te saluda
    const sorteo = (then) => repescaSorteo(pairs.map((p) => ({ a: p.c, b: p.me ? S.queen : p.o })), {
      title: "¿Con quién te tocará?",
      extra: mcQ ? `<p class="twist-note">🎤 ${esc(mcQ.name)} es la maestra de ceremonias: no compite esta semana.</p>` : "",
      note: "La eliminada de la pareja ganadora vuelve a la competición. Las tres peores parejas: lip sync a tres bandas.",
    }, then);
    dialog(
      [["host", "¡Reinas eliminadas, volvéis al taller! Ha llegado la SEGUNDA OPORTUNIDRAG."], ["host", "Cada una hará un monólogo a dúo con una reina en competición. La eliminada de la pareja ganadora... vuelve."], ["host", "Y las parejas... ¡las decide el sorteo!"]],
      ctxWith(mate),
      () => sorteo(() => dialog([["r1", "{yo}, me ha tocado contigo. Vamos a matarlas de risa."]], ctxWith(mate), () => {
        body().innerHTML = `
          <div class="story-card intro">
            <img class="story-queen" src="${sprite(S.queen)}" alt="">
            <div>
              <p class="eyebrow">🔁 Segunda Oportunidrag · tu pareja: ${esc(mate.name)}</p>
              <h3>${esc(RETOS.repescaStand.titulo())}</h3>
              <p>Si vuestra pareja gana, vuelves a la competición. Si quedáis entre las tres peores, ${esc(mate.name)} irá al lip sync a tres bandas.</p>
              <button class="btn btn-primary" id="story-go">¡Al escenario!</button>
            </div>
          </div>`;
        $("#story-go").addEventListener("click", () => {
          body().innerHTML = `<div id="story-play"></div>`;
          Music.play("reto");
          RETOS.repescaStand.run($("#story-play"), (raw) => {
            cleanup = null;
            if (typeof window.__forceScore === "number") raw = window.__forceScore;
            Music.stop();
            const forced = typeof window.__forceScore === "number"; // solo pruebas: la nota forzada vale para las dos de la pareja
            // Todas se puntúan por lo que pide el stand-up (Comedia y Carisma); tu nota, como cualquier semana, con el dado
            // de tus atributos, y tu pareja suma las ganas de volver (src/core/balance.ts)
            S.curTipo = "repescaStand";
            const mine = forced ? raw : myDado(raw);
            pairs.forEach((p) => (p.s = p.me ? mine * 0.6 + (forced ? raw : rivalScore(p.c)) * 0.4 + (forced ? 0 : BALANCE.repescaDesdeCasa) : p.o ? rivalScore(p.c) * 0.6 + rivalScore(p.o) * 0.4 : rivalScore(p.c)));
            pairs.sort((a, b) => b.s - a.s);
            const n = pairs.length;
            const nb = n >= 5 ? 3 : 2;
            const top = pairs[0], btm = pairs.slice(-nb);
            const three = btm.map((p) => p.c);
            const stayQ = nb === 3 ? tripleVerdict(three) : null;
            const low = btm.filter((p) => p.c !== stayQ);
            S.flags.immune = null;
            pairs.forEach((p, k) => mark(p.c, k === 0 ? "WIN" : k >= n - nb ? `BTM${nb}` : "SAFE"));
            low.forEach((p) => eliminate(p.c));
            const meBack = top.me;
            const back = meBack ? null : top.o;
            if (back) { S.out = S.out.filter((q) => q !== back); S.rivals.push(back); mark(back, "RTRN"); logEv(`${back.name} vuelve con la Segunda Oportunidrag`); }
            if (meBack) mark(S.queen, "RTRN");
            const nm = (p) => `${esc(p.c.name)} + ${p.me ? "tú" : p.o ? esc(p.o.name) : "sola"}`;
            header();
            body().innerHTML = `
              <div class="story-card">
                <p class="eyebrow">🔁 Segunda Oportunidrag · resultados</p>
                <h3>${meBack ? `¡${esc(S.queen.name)} vuelve a la competición!` : `${esc(back ? back.name : top.c.name)} ${back ? "vuelve a la competición" : "gana el reto"}`}</h3>
                ${pairRankHTML(pairs.map((p, k) => ({ c: p.c, o: p.me ? S.queen : p.o, res: k === 0 ? "win" : k >= n - nb ? "btm" : "safe", back: k === 0 && (p.me || p.o) ? true : false })))}
                <p>💄 Lip sync a tres bandas${stayQ ? `: se salva <b>${esc(stayQ.name)}</b>` : ""}. <b>${low.map((p) => esc(p.c.name)).join("</b> y <b>")}</b> se van a casa.</p>
                <button class="btn btn-primary" id="story-next">${meBack ? "Volver al taller" : "Continuar"}</button>
              </div>`;
            if (meBack) {
              Achievements.unlock("segunda");
              S.meOut = false;
              Confetti.burst(2000);
              Toast.show("🔁 ¡Has vuelto!", "Segunda oportunidad");
              return endEpisodeBtn();
            }
            $("#story-next").addEventListener("click", () => aftermath(null, "La Segunda Oportunidrag no ha salido bien.", S.flags.myPlace));
          });
        }, { once: true });
      })),
    );
  }

