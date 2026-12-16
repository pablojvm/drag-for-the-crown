  // ------------------------------ Probador visual ------------------------------
  const skinMe = () => Doll.skinOf(S.queen.id);
  // El jurado (IA) valora si el look cuenta la temática; si no hay IA, se usa la valoración interna
  function judgeFit(st, cat) {
    if (typeof IA === "undefined" || !IA.ready()) return;
    const TH = themeOf(cat);
    IA.chat(
      "Eres el jurado de un concurso drag. Valoras con criterio de moda si un look encaja con la temática de la pasarela.",
      `Temática: «${cat}»${TH ? ` (${TH.d})` : ""}. Piezas del look: ${st.pieces.map((p) => p.n).join("; ")}. La temática está abierta a interpretaciones: no busques los ejemplos de la descripción, valora si el look puede contar la temática de alguna forma reconocible. Devuelve JSON {"encaje": número de 0 a 100, "motivo": "una frase"}. 100 = una lectura clara y potente; 50 = se entiende a medias; 0 = no tiene nada que ver.`,
      { json: true, max: 200, temp: 0.4, timeout: 12000 },
    ).then((r) => { const v = r && Number(r.encaje); if (Number.isFinite(v)) { st.aiFit = clamp(v <= 10 ? v * 10 : v, 0, 100); st.aiWhy = r.motivo || ""; } }).catch(() => {});
  }
  // Probador. o.plan: preparar el look antes de la temporada · o.preset: look ya preparado (se revisa y se puede cambiar)
  function dressingRoom(el, cat, done, prefix = "", o = {}) {
    const TH = themeOf(cat);
    // Puntos de cada pieza: lo que encaje con la temática (interno) y lo espectacular que sea. Lo prestado puntúa poco
    const fitOf = (k, it) => { const f = fitScore(k, it, cat); return it.loan ? 4 + f * 5 : 4 + f * (10 + statOf(it)[0] * 2.6); };
    const IMG = pieceImg;
    const SL = [
      { k: "look", n: "El look", icon: "👗", items: TH && TH.rv ? ARMARIO.look.filter((x) => x.rv) : ARMARIO.look.filter((x) => !x.rv), base: "base-maniqui" },
      { k: "peluca", n: "La peluca", icon: "💇", items: ARMARIO.peluca, base: "base-cabeza" },
      { k: "zapatos", n: "Los tacones", icon: "👠", items: ARMARIO.zapatos, base: "base-peana" },
      { k: "acc", n: "El toque final", icon: "💄", items: ARMARIO.acc, base: "base-bandeja" },
    ];
    const pre = o.preset || {};
    const mine = pre.look && !pre.look.loan ? pre.look.id : null;
    const used = (id) => id !== mine && (S.usedLooks || []).includes(id);
    // Opciones: todo lo que tienes en tu armario (sin pistas de qué encaja) + un básico prestado por producción
    const opts = SL.map((sl) => {
      const own = sl.items.filter((x) => Closet.has(x.id) && !(sl.k === "look" && used(x.id)));
      const list = own.slice(0, 24);
      const p = pre[sl.k];
      if (p && !p.loan && Closet.has(p.id) && !list.some((x) => x.id === p.id)) list.unshift(ARMARIO[sl.k].find((x) => x.id === p.id) || p);
      let loan = p && p.loan ? ARMARIO[sl.k].find((x) => x.id === p.id) : null;
      if (!loan) {
        const loanPool = sl.items.filter((x) => !Closet.has(x.id) && !used(x.id) && statOf(x)[0] <= 2);
        loan = pick1(loanPool.length ? loanPool : sl.items.filter((x) => !Closet.has(x.id)));
      }
      if (loan) list.push({ ...loan, loan: true });
      return list;
    });
    const chosen = {};
    SL.forEach((sl, i) => { const p = pre[sl.k]; if (p) chosen[sl.k] = opts[i].find((x) => x.id === p.id && !!x.loan === !!p.loan) || null; if (!chosen[sl.k]) delete chosen[sl.k]; });
    const st = { pieces: [], prepRaw: 0 };
    let slot = 0, over = false, editing = false;
    const station = (k, tryIt) => {
      const sl = SL.find((x) => x.k === k);
      const it = tryIt || chosen[k];
      if (!tryIt && it && it.rv && !o.plan) return IMG(it.rv);
      return IMG(it ? it.id : sl.base);
    };
    function setStation(k, it) {
      const img = el.querySelector(`.at-${k} img`);
      if (img) img.src = station(k, it);
    }
    const atelier = () => `
      <div class="at-room">
        <div class="at-queen"><img src="${sprite(S.queen)}" alt=""><b>${esc(S.queen.name)}</b></div>
        <div class="at-look ${slot === 0 && !over ? "on" : ""}"><img src="${station("look")}" alt=""></div>
        <div class="at-side">
          <div class="at-peluca ${slot === 1 && !over ? "on" : ""}"><img src="${station("peluca")}" alt=""></div>
          <div class="at-zapatos ${slot === 2 && !over ? "on" : ""}"><img src="${station("zapatos")}" alt=""></div>
          <div class="at-acc ${slot === 3 && !over ? "on" : ""}"><img src="${station("acc")}" alt=""></div>
        </div>
        <div class="at-cat">${esc(prefix)}«${esc(cat)}»</div>
      </div>`;
    function render() {
      over = false;
      const sl = SL[slot];
      el.innerHTML = `
        <div class="at">
          ${atelier()}
          <div class="at-rack">
            ${editing ? `<p class="muted">Cambiando ${sl.n.toLowerCase()}</p>` : `<div class="dr-steps">${SL.map((s2, i) => `<span class="${i < slot ? "done" : i === slot ? "on" : ""}">${s2.icon}</span>`).join("")}</div>`}
            <h4>${sl.icon} ${sl.n}</h4>
            <div class="at-opts ${opts[slot].length > 4 ? "many" : opts[slot].length > 3 ? "four" : ""}">${opts[slot].map((it, i) => `<button class="dr-opt at-opt ${it.rv ? "has-rv" : ""} ${it.loan ? "loan" : ""} ${chosen[sl.k] === it ? "sel" : ""}" data-i="${i}" style="--i:${i}"><img src="${IMG(it.id)}" alt="">${it.rv ? `<img class="at-rv" src="${IMG(it.rv)}" alt="">` : ""}<span>${esc(it.n)}</span><small class="at-st">${it.loan ? "🔁 Prestado" : `👣${statOf(it)[1]}`}</small></button>`).join("")}</div>
            ${editing ? `<button class="btn btn-ghost" id="dr-keep">↩️ Dejarlo como estaba</button>` : ""}
          </div>
        </div>`;
      const keep = el.querySelector("#dr-keep");
      if (keep) keep.addEventListener("click", () => { editing = false; review(); });
      el.querySelectorAll(".at-opt").forEach((b) => {
        const it = opts[slot][+b.dataset.i];
        b.addEventListener("mouseenter", () => setStation(sl.k, it));
        b.addEventListener("mouseleave", () => setStation(sl.k));
        b.addEventListener("click", () => choose(+b.dataset.i));
      });
    }
    function choose(i) {
      if (over) return;
      const it = opts[slot][i];
      if (!it) return;
      chosen[SL[slot].k] = it;
      if (editing) { editing = false; return review(); }
      if (SL[slot].k === "look" && it.rv && !o.plan) {
        // Prueba del reveal en el maniquí: antes → después
        slot++;
        render();
        const img = el.querySelector(".at-look img");
        if (img) { img.src = IMG(it.id); setTimeout(() => { img.classList.add("rv-flip"); img.src = IMG(it.rv); Confetti.burst(700); }, 700); }
        return;
      }
      Sound.countdown(false);
      slot++;
      if (slot < SL.length) return render();
      o.preset ? review() : finish();
    }
    // Reserva el look (ningún look se repite en la temporada)
    function reserve() {
      const ids = (S.usedLooks || []).filter((x) => x !== mine);
      if (chosen.look && !chosen.look.loan) ids.push(chosen.look.id);
      S.usedLooks = ids;
    }
    const plain = () => { const r = {}; SL.forEach((sl) => { const it = chosen[sl.k]; if (it) r[sl.k] = { id: it.id, loan: !!it.loan }; }); return r; };
    function build() {
      st.pieces = SL.map((sl) => chosen[sl.k]).filter(Boolean);
      st.prepRaw = SL.reduce((t, sl) => t + (chosen[sl.k] ? fitOf(sl.k, chosen[sl.k]) : 0), 0) * (3 / Math.max(3, st.pieces.length));
      st.onTheme = chosen.look ? fitScore("look", chosen.look, cat) >= 0.6 : false;
      st.revealImg = chosen.look && chosen.look.rv ? IMG(chosen.look.rv) : null;
      closeHome(st);
      // Espectacularidad de las piezas (sin mirar si encajan con la temática)
      const own = st.pieces.filter((it) => !it.loan);
      st.impact = clamp(((own.reduce((t, it) => t + statOf(it)[0], 0) + (st.pieces.length - own.length) * 1.5) / Math.max(1, st.pieces.length)) * 16 + (st.cohesion > 1 ? 12 : 0), 0, 100);
    }
    // Look ya preparado: te lo enseñan y puedes cambiar lo que quieras
    function review() {
      over = true;
      el.innerHTML = `
        <div class="at done">
          ${atelier()}
          <div class="at-rack">
            <h4>👗 Tu look es este</h4>
            <p class="dr-msg">«${esc(cat)}»: ${SL.map((sl) => (chosen[sl.k] ? esc(chosen[sl.k].n) : "")).filter(Boolean).join(" · ")}</p>
            ${TH && TH.rv && chosen.look && !chosen.look.rv ? `<p class="twist-note">🎁 Esta pasarela pide un reveal y tu look no se transforma. Cambia el look para tener tu momento.</p>` : TH && TH.rv && chosen.look ? `<p class="gold">🎁 Reveal preparado: ${esc(chosen.look.n)}</p>` : ""}
            <p class="muted">¿Quieres cambiar algo antes de salir?</p>
            <div class="at-edit">${SL.map((sl, i) => `<button class="btn btn-ghost at-chg" data-i="${i}">${sl.icon} ${sl.n}</button>`).join("")}</div>
            <button class="btn btn-primary" id="dr-go">${o.plan ? "✅ Listo" : "👠 ¡A la pasarela!"}</button>
          </div>
        </div>`;
      el.querySelectorAll(".at-chg").forEach((b) => b.addEventListener("click", () => { slot = +b.dataset.i; editing = true; render(); }));
      $("#dr-go").addEventListener("click", () => {
        docOff("keydown", onKey);
        reserve();
        if (o.plan) return done(plain());
        build();
        judgeFit(st, cat);
        done(st, { pieces: { ...chosen } }, plain());
      });
    }
    function finish() {
      over = true;
      docOff("keydown", onKey);
      reserve();
      if (o.plan) {
        el.innerHTML = `
          <div class="at done">
            ${atelier()}
            <div class="at-rack">
              <h4>¡Look preparado!</h4>
              <p class="dr-msg">«${esc(cat)}»: ${SL.map((sl) => (chosen[sl.k] ? esc(chosen[sl.k].n) : "")).filter(Boolean).join(" · ")}</p>
              <button class="btn btn-primary" id="dr-go">${esc(o.next || "Siguiente")}</button>
            </div>
          </div>`;
        Confetti.burst(600);
        $("#dr-go").addEventListener("click", () => done(plain()));
        return;
      }
      build();
      judgeFit(st, cat);
      const msg = `«${esc(cat)}»: ${st.pieces.map((p) => esc(p.n)).join(" · ")}<br><small class="muted">Ahora le toca al jurado decidir si cuenta la temática.</small>`;
      el.innerHTML = `
        <div class="at done">
          ${atelier()}
          <div class="at-rack">
            <h4>¡Look listo!</h4>
            <p class="dr-msg">${msg}</p>
            <button class="btn btn-primary" id="dr-go">👠 ¡A la pasarela!</button>
          </div>
        </div>`;
      Confetti.burst(900);
      $("#dr-go").addEventListener("click", () => done(st, { pieces: { ...chosen } }, plain()));
    }
    const onKey = (e) => { const m = /^Digit([1-8])$/.exec(e.code); if (m) choose(+m[1] - 1); };
    docOn("keydown", onKey);
    cleanup = () => docOff("keydown", onKey);
    if (o.preset && SL.every((sl) => chosen[sl.k])) review();
    else { o.preset = null; render(); }
  }
  // Look para retos de costura (sin probador): sale de la categoría
  function sewnSpec(cat, tint) {
    S.walkMov = 3;
    const main = CAT_TAG[cat] || "Camp";
    const pick = (items) => items.find((x) => TAG_OF_STYLE[x.s] === main) || items[0];
    const sp = { skin: skinMe(), look: Doll.visualOf(pick(ESTILO_PIEZAS.look.items), "look"), wig: Doll.visualOf(pick(ESTILO_PIEZAS.peluca.items), "peluca"), extra: Doll.visualOf(pick(ESTILO_PIEZAS.accesorio.items), "acc") };
    if (tint) sp.look = { ...sp.look, color: tint.color || sp.look.color, pat: tint.pat || sp.look.pat, shape: tint.shape || sp.look.shape };
    return sp;
  }

  // ------------------------------ Pasarela visual ------------------------------
  // En la pasarela sale tu reina; si llevas un look cosido por ti, sale también la foto del look
  function rwFigure(spec) {
    const p = spec && spec.pieces;
    const card = p && isHecho(p.look) ? `<div class="rw-lookcard"><img class="${photoOf(p.look.id) || renderOf(p.look.id) ? "" : "sk"}" src="${pieceImg(p.look.id)}" alt=""><b>${esc(p.look.n)}</b></div>` : "";
    return card +  `<div class="rw-doll rw-queen pos0" id="rw-doll"><img class="doll-fig" src="${sprite(S.queen)}" alt=""></div>`;
  }
  function runwayWalk(el, cat, lookSpec, lookTag, done) {
    // Dentro de la versión nueva: la pasarela se desfila en su escena (Phaser), con lo que llevas puesto
    if (window.__dftcAwait) {
      const a = attrsOf(S.queen);
      const pieces = S.curPieces && S.curPieces.length ? S.curPieces : [];
      S.curPieces = null;
      el.innerHTML = `<div class="story-card"><p class="eyebrow">👠 Pasarela</p><h3>«${esc(cat)}»</h3><p class="muted">Sales a desfilar...</p></div>`;
      // La categoría tal cual (también las del Ball, que no son temáticas): su descripción y su estilo
      const TH = (typeof TEMAS_PASARELA !== "undefined" ? TEMAS_PASARELA : []).find((t) => t.n === cat);
      const bc = BALLS.flatMap((b) => b.c).find((x) => x[0] === cat);
      const catDesc = TH ? TH.d : bc ? bc[2] : "";
      const catTag = TH ? TH.tag : bc ? bc[1] : CAT_TAG[cat] || lookTag;
      return window.__dftcAwait("runway", { cat, catDesc, catTag, tag: lookTag, pieces, queen: S.queen.id, concept: IA.ready() && !S.meOut, attrs: DFTC.stageAttrs(a) }, (r) => {
        const flags = {};
        if (r.concept) flags.concepto = r.concept;
        if (r.reveal) flags.reveal = true;
        if (r.critica) flags.critica = r.critica;
        if (r.voiceGood) flags.voiceGood = true;
        done(typeof window.__forceScore === "number" ? window.__forceScore : Math.round(r.score || 50), flags, lookSpec);
      });
    }
    if (IA.ready() && !S.meOut) return conceptRunway(el, cat, lookSpec, lookTag, done);
    return classicWalk(el, cat, lookSpec, lookTag, done);
  }
  // Pasarela con concepto: escribes la idea de tu look y eliges tres momentos; el jurado valora concepto y coherencia
  function conceptRunway(el, cat, lookSpec, lookTag, done) {
    const pieces = S.curPieces && S.curPieces.length ? S.curPieces : ["un look cosido en el taller"];
    let qa = null, anaBonus = 0, anaAnswer = "";
    S.curPieces = null;
    const TH = themeOf(cat);
    const flags = {};
    const timers = [];
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    cleanup = () => timers.forEach(clearTimeout);
    const stage = (inner) => `
      <div class="rw">
        <div class="rw-floor"></div>
        <div class="rw-lights">${"<i></i>".repeat(7)}</div>
        ${rwFigure(lookSpec)}
        <div class="rw-cat">«${esc(cat)}»</div>
        <div class="rw-panel">${inner}</div>
      </div>`;
    el.innerHTML = stage(`
      <h4>💭 ¿Cuál es el concepto de tu look?</h4>
      <p class="muted">${TH ? `${esc(TH.d)} · ` : ""}Llevas: ${pieces.map(esc).join(" · ")}</p>
      <form class="ft-form"><input id="rw-cp" maxlength="140" autocomplete="off" placeholder="Ej.: una sirena atrapada en una red de pesca de lujo"><button class="btn btn-primary">Salir a la pasarela</button></form>`);
    el.querySelector("#rw-cp").focus({ preventScroll: true });
    el.querySelector(".ft-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const c = el.querySelector("#rw-cp").value.trim();
      if (c) moments(c);
    });
    async function moments(concept) {
      flags.concepto = concept;
      el.querySelector(".rw-panel").innerHTML = `<div class="ia-dots"><i></i><i></i><i></i></div>`;
      const ctx = { cat, theme: TH ? TH.d : "", ballCtx: S.ballCtx || "", pieces };
      const P = DFTC.momentsPrompt({ ...ctx, concept });
      const r = await IA.chat(P.system, P.user, P.opts);
      const got = DFTC.parseMoments(r, { clean: IA.clean, shuffle, reveal: !!S.revealImg });
      qa = got.qa;
      const M = got.moments;
      const picks = [];
      const NAMES = DFTC.MOMENT_NAMES;
      const CLS = ["pos1", "pos2", "pos2"];
      const step = (i) => {
        if (i >= M.length) return qa ? askAna(concept, picks) : judge(concept, picks);
        const m = M[i];
        el.querySelector(".rw-panel").innerHTML = `<h4>${NAMES[m.k]}</h4><div class="choice-col">${m.opts.map((o, j) => `<button class="btn btn-ghost rwc" data-j="${j}">${esc(o)}</button>`).join("")}</div>`;
        el.querySelectorAll("[data-j]").forEach((b) => b.addEventListener("click", () => {
          const o = m.opts[+b.dataset.j];
          picks.push(`${m.k}: ${o}`);
          const doll = el.querySelector("#rw-doll");
          doll.className = `rw-doll rw-queen ${CLS[i]} ${i === 0 ? `walk-${WALK_OF_TAG[lookTag] || "fuerte"}` : i === 2 ? "pose" : ""}`;
          if (o === DFTC.REVEAL_OPT) {
            flags.reveal = true;
            doll.classList.add("spin");
            later(() => {
              doll.classList.add("revealed");
              const card = document.createElement("div");
              card.className = "rw-rvcard";
              card.innerHTML = `<img src="${S.revealImg}" alt=""><b>¡REVEAL!</b>`;
              el.querySelector(".rw").append(card);
              Confetti.burst(1600);
            }, 600);
          }
          el.querySelector(".rw-panel").innerHTML = `<p class="rw-quote">${esc(o)}</p>`;
          later(() => step(i + 1), 1500);
        }));
      };
      step(0);
    }
    // Ana te pregunta por el look: defender bien la moda cuenta
    function askAna(concept, picks) {
      el.querySelector(".rw-panel").innerHTML = `<h4>👓 Ana Locking te pregunta</h4><p class="rw-quote">${esc(qa.q)}</p><div class="choice-col">${qa.a.map((x, j) => `<button class="btn btn-ghost rwc" data-qa="${j}">${esc(x.t)}</button>`).join("")}</div>`;
      el.querySelectorAll("[data-qa]").forEach((b) => b.addEventListener("click", () => {
        const x = qa.a[+b.dataset.qa];
        anaBonus = DFTC.anaBonus(x.k);
        anaAnswer = `Ana le preguntó «${qa.q}» y respondió: «${x.t}».`;
        judge(concept, picks);
      }));
    }
    async function judge(concept, picks) {
      el.querySelector(".rw-panel").innerHTML = `<h4>El jurado toma nota...</h4><div class="ia-dots"><i></i><i></i><i></i></div>`;
      const P = DFTC.judgePrompt({ cat, theme: TH ? TH.d : "", ballCtx: S.ballCtx || "", pieces, concept, picks, reveal: !!flags.reveal, anaAnswer });
      const r = await IA.chat(P.system, P.user, P.opts);
      const v = DFTC.parseVerdict(r);
      const score = DFTC.conceptScore({ v, moda: A("moda"), carisma: A("carisma"), reveal: !!flags.reveal, cat, ana: anaBonus });
      flags.critica = r ? `${v.supreme} ${v.ana}` : null;
      // El jurado no dice nada todavía: su opinión llega en las valoraciones
      el.querySelector(".rw-panel").innerHTML = `
        <h4>⚖️ Fin de tu pasarela</h4>
        <p class="muted jury-wait">El jurado ha tomado nota. Lo sabrás en las valoraciones.</p>
        <button class="btn btn-primary" id="rw-done">Continuar</button>`;
      logEv(`Pasarela «${cat}»: ${S.queen.name} defiende el concepto «${concept}» (nota ${score})`);
      el.querySelector("#rw-done").addEventListener("click", () => { cleanup = null; done(score, flags, lookSpec); });
    }
  }
  function classicWalk(el, cat, lookSpec, lookTag, done) {
    const flags = {};
    const timers = [];
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    cleanup = () => timers.forEach(clearTimeout);
    let phase = 0, tot = 0, n = 0, busy = false, spec = lookSpec;
    const WALKS = [["fuerte", "💥", "Fuerte"], ["flotado", "🕊️", "Flotado"], ["comico", "🤪", "Cómico"], ["provocador", "🔥", "Provocador"]];
    el.innerHTML = `
      <div class="rw">
        <div class="rw-floor"></div>
        <div class="rw-lights">${"<i></i>".repeat(7)}</div>
        ${rwFigure(lookSpec)}
        <div class="rw-cat">«${esc(cat)}»</div>
        <div class="rw-sub" id="rw-sub"></div>
        <div class="rw-choices" id="rw-ch"></div>
      </div>`;
    const doll = $("#rw-doll"), sub = $("#rw-sub"), ch = $("#rw-ch");
    const add = (p) => { tot += p; n++; };
    const say = (t, cls = "") => { sub.className = `rw-sub show ${cls}`; sub.innerHTML = t; };
    const ask = (q, list) => {
      busy = false;
      say(q, "q");
      ch.innerHTML = list.map((o, i) => `<button class="rw-opt ${o.wide ? "wide" : ""}" data-i="${i}" style="--i:${i}">${o.ico ? `<i>${o.ico}</i>` : ""}<span>${o.t}</span></button>`).join("");
      ch.querySelectorAll(".rw-opt").forEach((b) => b.addEventListener("click", () => { if (busy) return; busy = true; ch.innerHTML = ""; list[+b.dataset.i].go(); }));
    };
    function step0() {
      const best = WALK_OF_TAG[lookTag] || "fuerte";
      ask("¿Cómo sales a la pasarela?", WALKS.map(([k, ico, t]) => ({ ico, t, go: () => {
        doll.className = `rw-doll pos1 walk-${k}`;
        const ok = k === best;
        // Puntos: reglas compartidas con el motor nuevo (src/core/runway.ts); sin estilo conocido, se camina fuerte
        add(DFTC.walkPoints(k, WALK_OF_TAG[lookTag] ? lookTag : "Edgy", S.walkMov || 3));
        later(() => say(ok ? "✨ El paso y el look van de la mano" : "Bien caminado... pero no pega con lo que llevas", ok ? "good" : "meh"), 900);
        later(step1, 2600);
      } })));
    }
    function step1() {
      ask("Final de pasarela. ¡Es tu momento!", [
        { ico: "🖼️", t: "Pose", go: () => { flash(); doll.classList.add("pose"); add(DFTC.momentPoints({ moment: "pose", cat, look: lookTag })); if (/reveal/i.test(cat)) { say("📸 Pose bonita... pero esta pasarela era de REVEAL", "meh"); } else { say("📸 Pose limpia. El fotógrafo, contento.", "good"); } later(step2, 2200); } },
        { ico: "🤡", t: "Comedia", go: () => { doll.classList.add("funny"); const ok = lookTag === "Camp" && !/reveal/i.test(cat); add(DFTC.momentPoints({ moment: "comedia", cat, look: lookTag })); say(ok ? "😂 ¡Carcajada en el jurado!" : "El gesto no casaba con el look...", ok ? "good" : "meh"); later(step2, 2200); } },
        { ico: "🎁", t: "Reveal", go: () => {
          const c = check(["costura", "carisma"], 60);
          const rvTheme = /reveal/i.test(cat);
          if (c.ok || (rvTheme && S.revealImg && Math.random() < 0.85)) {
            doll.classList.add("spin");
            later(() => {
              doll.classList.add("revealed");
              if (S.revealImg) {
                const card = document.createElement("div");
                card.className = "rw-rvcard";
                card.innerHTML = `<img src="${S.revealImg}" alt=""><b>¡REVEAL!</b>`;
                el.querySelector(".rw").append(card);
              }
              Confetti.burst(1600);
              Sound.powerup && Sound.powerup();
            }, 600);
            add(100);
            say(`🎁 ¡REVEAL! El público se viene arriba<br><small>${c.txt}</small>`, "good");
          } else {
            flags.atascado = true;
            doll.classList.add("stuck");
            Sound.impact();
            add(15);
            say(`😱 ¡Traje atascado! El reveal no se abre...<br><small>${c.txt}</small>`, "bad");
          }
          later(step2, 2800);
        } },
      ]);
    }
    function step2() {
      doll.className = "rw-doll pos2";
      const key = CAT_TAG[cat] || lookTag;
      const good = pick1(VOICEOVERS[key] || VOICEOVERS.Glamour);
      const other = pick1(VOICEOVERS[pick1(TAGS.filter((t) => t !== key))]);
      ask("🎙️ Tu voz en off...", shuffle([
        { wide: true, t: good, go: () => { flags.voiceGood = true; add(DFTC.voicePoints("buena")); caption(good, "El jurado asiente: esa frase lo resume todo", "good"); } },
        { wide: true, t: other, go: () => { add(DFTC.voicePoints("otra")); caption(other, "Bonita frase... para otra categoría", "meh"); } },
        { wide: true, t: pick1(VOICE_OFF), go: () => { add(DFTC.voicePoints("mala")); caption("…", "Silencio en la mesa del jurado", "bad"); } },
      ]));
    }
    function caption(t, verdict, cls) {
      say(`<span class="rw-quote">${t}</span><br><small>${verdict}</small>`, cls);
      later(() => done(tot / Math.max(1, n), flags, spec), 2600);
    }
    function flash() {
      const f = document.createElement("div");
      f.className = "rw-flash";
      el.querySelector(".rw").append(f);
      later(() => f.remove(), 500);
    }
    later(step0, 700);
  }

  // ------------------------------ Lip sync (energía) ------------------------------
  // Cada truco tira de algo distinto: la revelación del look (Estilo), la caída (Performance, difícil) y el split (Performance, más seguro)
  // Las reglas del lip sync (trucos, energía, repetir, fuerza de la rival) viven en src/core/lipsync.ts
  const EMOTES = DFTC.EMOTES;
  const REPITE = DFTC.REPITE;
  function runLipsync(el, rival, done, songPick, bonus = 0, extras = []) {
    // Dentro de la versión nueva: el lip sync se baila en su escena (Phaser), con tus atributos y la misma rival
    if (window.__dftcAwait) {
      const a = attrsOf(S.queen);
      const strength = DFTC.rivalStrength(attrsOf(rival), { form: S.form[rival.id] || 0, boost: seasonBoost(), noise: rnd(-12, 12) });
      el.innerHTML = `<div class="story-card"><p class="eyebrow">💋 Lip sync</p><h3>${esc(S.queen.name)} vs ${esc(rival.name)}</h3><p class="muted">En el escenario...</p></div>`;
      Music.stop();
      return window.__dftcAwait("lipsync", { rival: rival.id, queen: S.queen.id, strength, attrs: DFTC.stageAttrs(a), extras: extras.map((x) => x.id) }, (r) => {
        const mine = (r.mine || 0) + bonus;
        done(mine >= strength, Math.round(Math.min(100, (mine / Math.max(1, strength)) * 60)), mine / Math.max(1, strength));
      });
    }
    const ra = attrsOf(rival);
    const song = songPick || null;
    // Escala pensada para que, con atributos iguales, la jugadora gane algo más de la mitad de las veces
    // Calibrado con simulación: con atributos parecidos, jugando bien (alternando y guardando un truco para el clímax) ganas ~3 de cada 4;
    // repitiendo siempre lo mismo o al azar, casi nunca. La racha de la rival y la dificultad de la temporada pesan, pero menos que antes
    let rival_ = DFTC.rivalStrength(ra, { form: S.form[rival.id] || 0, boost: seasonBoost(), noise: rnd(-12, 12) });
    const PH = ["Inicio", "Puente", "Clímax"];
    let cfgTop = null;
    const steps = [];
    PH.forEach((ph, pi) => {
      [0, 1].forEach((j) => steps.push((st) => {
        const clim = pi === 2;
        const opts = [
          ...EMOTES.map(([k, t, at], ei) => ({
            t: `${t}`, d: `Energía −45 · ${ATTR_NAMES[at]}${clim ? " · ¡Momento perfecto!" : " · Mejor en el clímax"}`, tag: "Emote",
            go: (s) => {
              s.lastTag = "Emote";
              const m = DFTC.lsMove({ kind: "Emote", emote: ei, clim, energy: s.energy, lastTag: "", attrs: attrsOf(S.queen), roll: Math.random() });
              s.energy = m.energy;
              s.mine += m.imp;
              if (m.imp === 4) return { pts: 20, msg: "Sin fuelle: el truco se queda a medias." };
              const txt = `🎲 ${ATTR_NAMES[at]} → ${m.ok ? "✅ te sale" : "❌ no te sale"}`;
              return { pts: m.ok ? (clim ? 100 : 70) : 20, msg: `${txt}<br>${m.ok ? (clim ? "¡El público se levanta!" : "Impresiona... aunque era pronto.") : "¡Uf! Se te va el truco."}` };
            },
          })),
          { t: "💗 Conexión emocional", d: `Energía −10 · Carisma y Lipsync ${Math.round((A("carisma") + A("lipsync")) / 2)}${st.lastTag === "Cara" ? " · ⚠️ ya lo has hecho" : ""}`, tag: "Cara", go: (s) => { const rep = s.lastTag === "Cara"; const m = DFTC.lsMove({ kind: "Cara", emote: 0, clim, energy: s.energy, lastTag: s.lastTag, attrs: attrsOf(S.queen), roll: 0 }); s.lastTag = "Cara"; s.energy = m.energy; s.mine += m.imp; if (!m.ok) return { pts: 20, msg: "Estás agotada: ni la cara te responde." }; return { pts: rep ? 35 : 55 + (A("carisma") + A("lipsync")) * 2, msg: rep ? "Otra vez la misma cara... el público ya lo ha visto." : "Cada palabra la sientes. Se te ve en los ojos." }; } },
          { t: "🌀 Uso del espacio", d: `Energía −15 · Baile y Lipsync ${Math.round((A("baile") + A("lipsync")) / 2)}${st.lastTag === "Escenario" ? " · ⚠️ ya lo has hecho" : ""}`, tag: "Escenario", go: (s) => { const rep = s.lastTag === "Escenario"; const m = DFTC.lsMove({ kind: "Escenario", emote: 0, clim, energy: s.energy, lastTag: s.lastTag, attrs: attrsOf(S.queen), roll: 0 }); s.lastTag = "Escenario"; s.energy = m.energy; s.mine += m.imp; if (!m.ok) return { pts: 20, msg: "Sin energía para moverte." }; return { pts: rep ? 35 : 55 + (A("baile") + A("lipsync")) * 2, msg: rep ? "Otra vuelta por el escenario... el público se empieza a aburrir." : "Te comes el escenario de punta a punta." }; } },
        ];
        // Solo un emote al azar por turno para que haya que pensar
        const em = pick1(opts.slice(0, 3));
        return {
          q: `🎵 ${ph} de la canción · ${j + 1}/2`,
          sub: `${song ? `Canción: <b>${esc(song)}</b> · ` : ""}${rivalMove(rival, pi, j)}${pi === 0 && j === 0 ? "<br><small>💡 Alterna movimientos (repetir aburre al público) y guarda 45 de energía para un truco en el clímax.</small>" : ""}`,
          opts: [em, opts[3], opts[4]],
        };
      }));
    });
    runSteps(el, {
      title: `Lip sync: ${S.queen.name} vs ${rival.name}`, icon: "💋", meters: ["energy"], init: { mine: 0, songBonus: bonus, step: 0 },
      top: (cfgTop = (st) => {
        const mx = Math.max(rival_, st.mine, 120);
        const rv = rival_ * (st.step / 6);
        return `<div class="ls-stage${extras.length ? " ls-multi" : ""}">
          <div class="ls-q me ${st.anim || ""}"><img src="${sprite(S.queen)}" alt=""><b>Tú</b></div>
          <div class="ls-vs">VS</div>
          <div class="ls-q rival ${st.ranim || ""}"><img src="${sprite(rival)}" alt=""><b>${esc(rival.name)}</b></div>
          ${extras.map((x) => `<div class="ls-q rival extra ${st.ranim || ""}"><img src="${sprite(x)}" alt=""><b>${esc(x.name)}</b></div>`).join("")}
        </div>
        <div class="ls-crowd"><span>👏 Público</span><div class="ls-bar"><i class="me" style="width:${(st.mine / mx) * 100}%"></i></div><div class="ls-bar"><i class="rv" style="width:${(rv / mx) * 100}%"></i></div></div>`;
      }),
      onPick: (st, o) => {
        st.step++;
        st.anim = o.tag === "Emote" ? "emote" : o.tag === "Cara" ? "feel" : "move";
        st.ranim = pick1(["emote", "feel", "move"]);
        const t = $("#dc-top");
        if (t) t.innerHTML = cfgTop(st);
      },
      steps,
      finish: (st, base) => {
        st.mine += st.songBonus || 0;
        st.won = st.mine >= rival_;
        return base;
      },
    }, (score, st) => done(st.won, score, st.mine / Math.max(1, rival_)));
  }
  const RIVAL_MOVES = [
    ["{r} arranca muy segura, mirando a cámara.", "{r} empieza con calma, guardándose algo."],
    ["{r} se marca unas vueltas por todo el escenario.", "{r} baja al suelo y el público grita."],
    ["¡{r} se tira un death drop!", "{r} se quita la peluca y la lanza al aire."],
  ];
  const rivalMove = (r, pi, j) => (j === 0 ? pick1(RIVAL_MOVES[pi]).replace("{r}", esc(r.name)) : "¿Cuál es tu siguiente movimiento?");
  // Sustituye al juego de arcade en el modo historia: misma forma de respuesta
  function lsGame(rival, cb) {
    UI.show("story");
    setSet("stage");
    header();
    body().innerHTML = `<div id="story-play"></div>`;
    Music.play("reto");
    const lsb = S.lsBonus || 0;
    S.lsBonus = 0;
    // ratio: lo que has conectado con el público frente a tu rival (1 = empate)
    runLipsync($("#story-play"), rival, (won, score, ratio) => {
      cleanup = null;
      Music.stop();
      if (typeof window.__forceScore === "number") won = window.__forceScore >= 50;
      cb({ won, score: Math.round(score * 10), ratio: ratio || 0 });
    }, undefined, lsb);
  }

