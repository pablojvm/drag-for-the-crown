  // ------------------------------ Maxi retos ------------------------------
  function mxSnatch(el, done) {
    if (IA.ready() && !mxSnatch.classic) return aiOrClassic(el, "Snatch Game", "🎭", () => liveSnatch(el, done), () => { mxSnatch.classic = true; mxSnatch(el, (sc) => { mxSnatch.classic = false; done(sc); }); });
    if (!jgCalm()) return jgSnatch(el, done);
    const chars = shuffle(SNATCH_PERSONAJES).slice(0, 3);
    const qs = shuffle(SNATCH_PREGUNTAS).slice(0, 5);
    // En el plató cada rival es su personaje: se la nombra así, nunca por su nombre drag
    const rc = (st, r) => {
      st.rc = st.rc || {};
      if (!st.rc[r.id]) {
        const taken = [st.char, ...Object.values(st.rc)];
        const c = shuffle(SNATCH_PERSONAJES).find((x) => !taken.includes(x)) || pick1(SNATCH_PERSONAJES);
        st.rc[r.id] = c;
      }
      return st.rc[r.id].name;
    };
    const steps = [
      () => ({
        q: "🎭 ¿A quién imitas?",
        sub: "Elige tu personaje para el plató de Supremme.",
        opts: chars.map((c) => ({ t: `${c.icon} ${esc(c.name)}`, d: `Tono ${esc(c.tono)}`, go: (st) => { st.char = c; return {}; } })),
      }),
    ];
    qs.forEach((qq, n) => {
      if (n > 0 && Math.random() < 0.45)
        steps.push((st) => {
          const r = pick1(S.rivals);
          return {
            q: `😶 ${esc(rc(st, r))} se queda en blanco...`,
            sub: "Hay un silencio incómodo en el plató. ¿Aprovechas?",
            opts: [
              { t: "🎯 Robar la atención y rematar el chiste", d: "Improvisación + Comedia", go: (s) => { s.focus += 18; const c = check(["improvisacion", "comedia"], 58); if (c.ok) changeRel(r, -1); return res(c, 100, 22, "¡Remate perfecto! Te llevas la risa.", "Intentas rematar... y la pisas. Nadie se ríe."); } },
              { t: "🤫 Dejarla respirar", d: "Sin riesgo", go: (s) => { s.focus -= 6; return { pts: 55, msg: "Discreta. Nadie se fija en ti." }; } },
            ],
          };
        });
      steps.push((st) => {
        const r = pick1(S.rivals);
        const ch = st.char || chars[0];
        return {
          q: `🎤 Supremme: «${esc(qq)}»`,
          sub: `Eres <b>${esc(ch.name)}</b>. Pregunta ${n + 1}/5.`,
          opts: [
            { t: `😂 «${esc(pick1(ch.frases))}»`, d: "Comedia absurda", tag: "Comedia", go: (s) => { s.focus += 14; return res(check(["comedia"], 52), 90, 30, "¡Carcajada general!", "Nadie lo pilla. Grillos."); } },
            { t: `⚡ Replicar a ${esc(rc(st, r))}`, d: "Improvisación · sube mucho el foco y crea drama", tag: "Carisma", go: (s) => { s.focus += 24; s.drama = (s.drama || 0) + 1; changeRel(r, -1); return res(check(["improvisacion"], 55), 94, 34, `¡Le has dado un zasca a ${esc(rc(st, r))} y el plató explota!`, "La réplica suena a ataque. Tensión, no risas."); } },
            { t: `🛡️ «${esc(pick1(SNATCH_PLANAS))}»`, d: "Respuesta segura", tag: "Segura", go: (s) => { s.focus -= 12; return { pts: 48, msg: "Correcta. Poco memorable." }; } },
          ],
        };
      });
      // El foco se gestiona tras cada pregunta
      steps.push((st) => {
        st.focus -= 6;
        if (st.focus > 80) { st.total += 25 * 0.5; st.wsum += 0.5; Toast.show("🔦 ¡Estás interrumpiendo!", "Demasiado foco: le quitas el plano a las demás"); }
        else if (st.focus < 30) { st.total += 25 * 0.5; st.wsum += 0.5; Toast.show("🔦 Pasas desapercibida", "Nadie se acuerda de ti"); }
        st.focus = clamp(st.focus, 0, 100);
        return null;
      });
    });
    runSteps(el, { title: "Snatch Game", icon: "🎭", meters: ["focus"], steps }, (sc) => done(sc));
  }

  function mxBall(el, done) {
    const B = currentBall();
    S.ballIdx = (S.ballIdx || 0) + 2;
    const cats = B.c.map((x) => x[0]);
    S.ballCtx = `Es ${B.n}: tres pasarelas conectadas (${B.c.map((x) => `${x[0]}: ${x[2]}`).join("; ")}). Las tres tienen que contar una historia entre sí.`;
    // Presentación de cada categoría del Ball
    const intro = (k, then) => {
      el.innerHTML = `
        <div class="story-card">
          <p class="eyebrow">👑 ${esc(B.n)} · categoría ${k + 1} de 3</p>
          <div class="ball-steps">${B.c.map((x, i) => `<span class="${i === k ? "on" : i < k ? "done" : ""}">${esc(x[0])}</span>`).join("<i>→</i>")}</div>
          <h3>«${esc(B.c[k][0])}»</h3>
          <p>${esc(B.c[k][2])}.</p>
          <p class="muted">${k < 2 ? "Este look lo traes de casa." : "Este lo coses desde cero en el taller."} Que se note que los tres cuentan la misma historia.</p>
          <button class="btn btn-primary" id="ball-go">${k < 2 ? "👗 Elegir el look" : "🧵 Al taller"}</button>
        </div>`;
      el.querySelector("#ball-go").addEventListener("click", then);
    };
    const end = (sc) => { S.ballCtx = null; done(sc); };
    if (IA.ready() && !S.meOut) return liveBall(el, end, B, intro);
    const scores = [];
    const home = (k) => intro(k, () => {
      el.innerHTML = "";
      runRunwayNew(el, cats[k], (sc) => { scores.push(sc); k === 0 ? home(1) : sewn(); }, `${B.n} ${k + 1}/3 · `);
    });
    const sewn = () => intro(2, () => {
      el.innerHTML = "";
      prepSew(el, `${B.n} · «${cats[2]}» (hecho en el taller)`, 0, (sc, info) => {
        el.innerHTML = "";
        runwayWalk(el, cats[2], sewnSpec(cats[2], info.descosido ? { pat: "solid" } : { pat: "sequins" }), CAT_TAG[cats[2]] || "Glamour", (walk) => {
          S.lastLook = { cat: cats[2], best: "look hecho en el taller", worst: info.descosido ? "traje descosido" : "look hecho en el taller" };
          end(scores[0] * 0.25 + scores[1] * 0.25 + (sc * 0.6 + walk * 0.4) * 0.5);
        });
      });
    });
    home(0);
  }

  function mxMateriales(el, done) {
    if (IA.ready() && !mxMateriales.classic) return aiOrClassic(el, "Materiales imposibles", "🧰", () => liveMateriales(el, done), () => { mxMateriales.classic = true; mxMateriales(el, (sc) => { mxMateriales.classic = false; done(sc); }); });
    const LOTS = [
      { k: "flex", t: "🛍️ Lote flexible", d: "Bolsas de patatas, cortinas, globos. Fácil de coser.", diff: 0, aud: 0 },
      { k: "rig", t: "🪣 Lote rígido", d: "Tapones, tornillos, macetas. +Audacia, más difícil.", diff: 12, aud: 10 },
      { k: "abs", t: "🍝 Lote absurdo", d: "Espaguetis, peluches, esponjas. ¡Máxima Audacia!", diff: 24, aud: 22 },
    ];
    runSteps(el, {
      title: "Reto de materiales imposibles", icon: "🧰",
      steps: [() => ({ q: "📦 Reclama tu lote de materiales", sub: "Cuanto más raro, más te lo premian... si consigues que no se rompa.", opts: LOTS.map((l) => ({ t: l.t, d: l.d, go: (s) => { s.lot = l; return {}; } })) })],
      finish: () => 0,
    }, (_, st) => {
      const lot = st.lot || LOTS[0];
      prepSew(el, `Materiales imposibles · ${lot.t}`, lot.diff, (sc, info) => {
        el.innerHTML = "";
        runSteps(el, {
          title: "Desfile del look imposible", icon: "🧰",
          steps: [
            ...(lot.aud && info.descosido ? [() => ({ q: "💥 ¡El vestido se rompe a mitad de pasarela!", sub: "El material era demasiado difícil y las costuras no aguantan.", opts: [{ t: "Seguir como si nada", go: () => ({ pts: 20, w: 2, msg: "Lo das todo... con medio vestido." }) }, { t: "Convertirlo en parte del show", d: "Carisma", go: () => ({ ...res(check(["carisma"], 60), 70, 15, "¡Parece que era a propósito!", "No cuela."), w: 2 }) }] })] : []),
          ],
          finish: (st2, base) => base,
        }, (brk) => runwayWalk(el, "Materiales imposibles", sewnSpec("Camp absoluto", { color: pick1(["#ffb800", "#6ad06a", "#ff5fa2", "#6ee7ff"]), pat: lot.k === "abs" ? "flowers" : lot.k === "rig" ? "metal" : "sequins" }), "Camp", (walk0) => { const walk = info.descosido && lot.aud ? (walk0 + brk) / 2 : walk0;
          S.lastLook = { cat: "materiales imposibles", best: lot.t.slice(3).toLowerCase(), worst: info.descosido ? "traje descosido" : lot.t.slice(3).toLowerCase() };
          done(clamp(sc * 0.6 + walk * 0.4 + lot.aud * (info.descosido ? 0 : 1), 0, 100));
        }));
      });
    });
  }

  function mxRusical(el, done) {
    const tema = pick1(["la revista de los 70", "la movida madrileña", "una diva de la copla", "el destape", "las verbenas de agosto"]);
    if (IA.ready() && !mxRusical.classic) return aiOrClassic(el, "El Rusical", "🎭", () => liveRusical(el, done, (S.curTitulo || "").split(": ")[1] || tema), () => { mxRusical.classic = true; mxRusical(el, (sc) => { mxRusical.classic = false; done(sc); }); });
    if (!jgCalm()) return jgRusical(el, done, tema);
    const MOODS = [["dramatica", "🎭 Dramática"], ["alegre", "🌈 Alegre"], ["agresiva", "🔥 Agresiva"]];
    const STANZAS = [
      ["«Me dejaste en la estación con la maleta y el corazón…»", "dramatica"],
      ["«¡Que suenen las castañuelas, que hoy me caso con la verbena!»", "alegre"],
      ["«A mí nadie me pisa el escenario, cariño, ni aunque lleves tacones de diario»", "agresiva"],
      ["«Bajo la luna de Cádiz lloré por un marinero…»", "dramatica"],
      ["«Brilla, brilla, lentejuela, que la noche es pa' la abuela»", "alegre"],
    ];
    const st2 = shuffle(STANZAS).slice(0, 2);
    // Los papeles los reparte la ganadora del minirreto: si no eres tú, puede no darte el que pides
    const giver = S.miniWin && S.miniWin !== "me" ? qById(S.miniWin) : null;
    const askRole = (s, role, msg) => {
      if (giver && S.rivals.includes(giver) && relOf(giver) < 1 && Math.random() < 0.45) {
        s.role = pick1(["main", "comic", "sec"].filter((r) => r !== role));
        return { msg: `${giver.name} reparte y no te da ese papel. Te toca ${{ main: "el principal", comic: "el cómico", sec: "un secundario" }[s.role]}.` };
      }
      s.role = role;
      return { msg: giver ? `${giver.name} te lo da. ${msg}` : msg };
    };
    const steps = [
      () => ({
        q: `🎬 Reparto de papeles: Rusical sobre ${tema}`,
        opts: [
          { t: "👑 Pedir el principal", d: "Alto riesgo, alta recompensa", go: (s) => askRole(s, "main", "Toda la presión es tuya.") },
          { t: "🤡 Pedir el cómico", d: "Tira de Comedia", go: (s) => askRole(s, "comic", "A hacer reír.") },
          { t: "🙂 Pedir un secundario", d: "Poco riesgo, pero con techo", go: (s) => askRole(s, "sec", "Discreta, pero segura.") },
        ],
      }),
    ];
    [0, 1].forEach((n) => {
      steps.push((st) => ({
        q: `🕺 Número ${n + 1}: llega tu momento de baile`,
        opts: [
          { t: "✅ Paso limpio", d: "Seguro", go: () => ({ pts: st.role === "sec" ? 65 : 60, msg: "Limpio y a tiempo." }) },
          { t: "🌀 Truco arriesgado (split / pirueta)", d: st.role === "comic" ? "Comedia" : "Baile", go: () => { const dif = st.role === "main" ? 55 : 60; const c = check([st.role === "comic" ? "comedia" : "baile"], dif); return res(c, st.role === "main" ? 100 : 88, st.role === "main" ? 10 : 25, "¡El público enloquece!", "¡Te caes de culo! (y no era parte del número)"); } },
        ],
      }));
      steps.push((st) => {
        const [line, mood] = st2[n];
        return {
          q: `🎶 Estrofa: ${line}`,
          sub: "¿Con qué intención haces el playback?",
          opts: MOODS.map(([k, t]) => ({ t, go: () => (k === mood ? { pts: st.role === "comic" ? 85 + A("comedia") : 82 + A("interpretacion"), msg: "Intención perfecta: se te cree cada palabra." } : { pts: 40, msg: "La cara dice una cosa y la letra otra." }) })),
        };
      });
    });
    runSteps(el, { title: `El Rusical: ${tema}`, icon: "🎭", steps, finish: (st, base) => (st.role === "sec" ? Math.min(base, 72) : st.role === "main" ? base * 1.08 : base) }, (sc) => done(sc));
  }

  function mxGirlGroups(el, done) {
    if (IA.ready() && !mxGirlGroups.classic) return aiOrClassic(el, "Girl Groups", "🎤", () => liveGirlGroups(el, done), () => { mxGirlGroups.classic = true; mxGirlGroups(el, (sc) => { mxGirlGroups.classic = false; done(sc); }); });
    if (!jgCalm()) return jgGirl(el, done);
    ensureTeam();
    const mate = pick1(S.team) || pick1(S.rivals);
    const named = S.gg && S.gg.ep === S.ep && S.gg.band;
    const steps = [
      ...(named ? [] : [() => ({
        q: "🎀 ¿Cómo se llama vuestra banda?",
        sub: "Así os llamará el jurado.",
        opts: shuffle(GG_BANDAS.slice()).slice(0, 3).map((b) => ({ t: `«${esc(b)}»`, go: () => { S.gg = { ep: S.ep, band: b }; return {}; } })),
      })]),
      () => ({
        q: "✍️ Escribe tu estrofa del himno",
        sub: "¿Qué tono le das?",
        opts: [
          { t: "💪 Empoderada", d: "Carisma", go: () => res(check(["carisma"], 52), 90, 35, "«¡Nadie me apaga la luz!» Suena a himno.", "Suena a frase de taza.") },
          { t: "🤪 Cómica / absurda", d: "Comedia", go: () => res(check(["comedia"], 52), 92, 30, "El estudio entero se ríe.", "Nadie pilla la rima.") },
          { t: "😎 Chula (chulapa)", d: "Carisma + Comedia", go: () => res(check(["carisma", "comedia"], 58), 96, 28, "¡Con dos ovarios! Estrofa redonda.", "Se queda en chulería sin gracia.") },
        ],
      }),
      () => ({
        q: "🎧 Grabación en el estudio",
        opts: [
          { t: "🎤 Hacer voces y armonías", d: "Canto", go: () => res(check(["canto"], 55), 85, 40, "La productora aplaude.", "Desafinas un poco...") },
          { t: "🗣️ Recitado con actitud", d: "Carisma", go: () => res(check(["carisma"], 50), 80, 45, "Actitud de sobra.", "Monótono.") },
        ],
      }),
      () => ({
        q: "📍 Coreografía en directo: ¿dónde te colocas?",
        opts: [
          { t: "⭐ En el centro", d: "Robas miradas · exige mucho Baile", go: () => res(check(["baile"], 64), 98, 25, "Todas las cámaras son para ti.", "En el centro... y fuera de ritmo.") },
          { t: "↔️ A los lados", d: "Más seguro", go: () => ({ pts: 64, msg: "Cumples sin riesgos." }) },
        ],
      }),
      () => ({
        q: `😱 ¡${esc(mate.name)} se equivoca de paso!`,
        opts: [
          { t: "🤝 Corregir la formación", d: "Ayudas al grupo", go: () => { changeRel(mate, 1); return { pts: 74, msg: "Lo disimuláis entre las dos. Equipo." }; } },
          { t: "💃 Aprovechar para destacar", d: "Carisma · a costa de ella", go: () => { changeRel(mate, -1); return res(check(["carisma"], 55), 95, 35, "Todo el mundo te mira a ti.", "Se nota que la has dejado tirada."); } },
        ],
      }),
    ];
    runSteps(el, { title: "Girl Groups: el himno de la temporada", icon: "🎤", steps }, (sc) => done(sc));
  }

  function mxActing(el, done) {
    if (IA.ready() && !mxActing.classic) return aiOrClassic(el, "Interpretación", "🎬", () => liveActing(el, done), () => { mxActing.classic = true; mxActing(el, (sc) => { mxActing.classic = false; done(sc); }); });
    ensureTeam();
    // El género sale del título anunciado: si Supremme dijo teletienda, se rueda una teletienda
    const GENEROS = {
      telenovela: [["telenovela", "sobre"], ["«¡Tú no eres mi madre! ¡Mi madre es la de la peluca rubia!»", "«Esta herencia es mía, y el cortijo también.»", "«No me mires así, que me derrito como un helado en agosto.»"]],
      teletienda: [["anuncio de teletienda", "sobre"], [`«¡Llame ya! ${S.weekProd ? `Solo hoy, ${S.weekProd}` : "Solo hoy, dos por uno"}!»`, "«¿Que se le corre el rímel? ¡Con esto, nunca más!»", "«Y si llama en los próximos diez minutos... ¡le regalamos otro!»"]],
      serie: [["parodia de serie juvenil", "absurdo"], ["«¿Que me has dejado por mensaje? ¿En el recreo?»", "«Esta fiesta va a ser la mejor de todo el instituto.»", "«No es lo que parece. Bueno, sí. Pero no.»"]],
    };
    const tt = (S.curTitulo || "").toLowerCase();
    const gk = /teletienda/.test(tt) ? "teletienda" : /serie/.test(tt) ? "serie" : /telenovela/.test(tt) ? "telenovela" : pick1(Object.keys(GENEROS));
    if (gk === "teletienda" && !S.weekProd) S.weekProd = nextProducto();
    if (gk === "teletienda") logEv(`En la teletienda se anuncia ${S.weekProd}`);
    const genero = GENEROS[gk][0];
    const partner = pick1(S.team) || pick1(S.rivals);
    const INT = [["sobre", "🎭 Sobreactuado"], ["drama", "😢 Dramático"], ["absurdo", "🤪 Absurdo"]];
    const beats = gk === "teletienda" ? [`«¡Llame ya! Solo hoy: ${S.weekProd}!»`, GENEROS.teletienda[1][1], GENEROS.teletienda[1][2]] : GENEROS[gk][1];
    if (!jgCalm()) return jgActing(el, done, { nombre: genero[0], emo: genero[1], frases: beats, mate: partner });
    const steps = beats.map((b, n) => () => ({
      q: `🎬 Escena ${n + 1}: ${b}`,
      sub: `Es ${/^(telenovela|parodia)/.test(genero[0]) ? "una" : "un"} ${genero[0]}. ¿Con qué intención lo dices?`,
      opts: INT.map(([k, t]) => ({ t, go: () => (k === genero[1] || (n === 2 && k === "absurdo") ? { pts: 88 + A("interpretacion"), msg: "¡Corten! Toma buena." } : { pts: 48, msg: "La directora frunce el ceño." }) })),
    }));
    steps.splice(2, 0, () => ({
      q: `😶 ${esc(partner.name)} olvida su frase en mitad de la toma`,
      opts: [
        { t: "💡 Salvar la escena improvisando", d: "Improvisación + Interpretación (bonus si sale)", go: () => { const c = check(["improvisacion", "interpretacion"], 55); if (c.ok) changeRel(partner, 1); return { ...res(c, 100, 28, "¡Lo que has improvisado es mejor que el guion!", "Te lías tú también. Escena perdida."), w: 1.5 }; } },
        { t: "📜 Mantener el guion", d: "Neutro", go: () => ({ pts: 58, msg: "Esperas... y seguís. Correcto." }) },
      ],
    }));
    runSteps(el, { title: `Reto de interpretación: ${genero[0]}`, icon: "🎬", steps }, (sc) => done(sc));
  }

  function mxRoast(el, done) {
    if (IA.ready() && !mxRoast.classic) return aiOrClassic(el, "El Roast", "🔥", () => liveRoast(el, done), () => { mxRoast.classic = true; mxRoast(el, (sc) => { mxRoast.classic = false; done(sc); }); });
    if (!jgCalm()) return jgRoast(el, done);
    const T = { jurado: { t: "⚖️ Al jurado", d: "Alto riesgo, alta recompensa", diff: 62, cap: 100 }, comp: { t: "👯 A las compañeras", d: "Crea drama", diff: 55, cap: 96 }, auto: { t: "🪞 A ti misma", d: "Autohumor: seguro, con techo", diff: 42, cap: 82 } };
    const bank = shuffle([...ROAST, ...COMEDIA]).slice(0, 4);
    const steps = [
      () => ({ q: "🎯 ¿Quién es la diana de tus chistes?", opts: Object.entries(T).map(([k, v]) => ({ t: v.t, d: v.d, go: (s) => { s.target = k; return {}; } })) }),
      ...bank.map(([setup, [best, mid, flat]], n) => (st) => {
        const tg = T[st.target || "comp"];
        return {
          q: `🎙️ Chiste ${n + 1}/4: ${esc(setup)}`,
          sub: "¿Cuánta caña le das al remate?",
          opts: [
            { t: `🍬 Suave: «${esc(flat)}»`, d: "No falla, pero no da risa", go: () => ({ pts: 52, msg: "Risas educadas." }) },
            { t: `🌶️ Picante: «${esc(mid)}»`, d: "Comedia", go: () => res(check(["comedia"], tg.diff - 8), Math.min(tg.cap, 86), 28, "¡Buena risa!", "Tibio. Se oye toser a alguien.") },
            { t: `💣 Salvaje: «${esc(best)}»`, d: "Comedia · si falla, silencio incómodo", go: (s) => { const c = check(["comedia"], tg.diff + 10); if (st.target === "comp" && c.ok) changeRel(pick1(S.rivals), -1); return res(c, tg.cap, 5, "¡El público llora de risa!", "🥶 Silencio incómodo. Se oye una tos al fondo."); } },
          ],
        };
      }),
    ];
    runSteps(el, { title: "El Roast (rapapolvos)", icon: "🔥", steps }, (sc) => done(sc));
  }

  function mxMakeover(el, done) {
    // Repesca de la Temporada 1: la modelo es tu eliminada (su carisma dice cuánto se suelta delante de la cámara)
    const RP = S.mkRp && S.mkRp.ep === S.ep && S.mkRp.mate ? qById(S.mkRp.mate) : null;
    if (RP) return mkRepescaGame(el, done, RP);
    if (IA.ready() && !mxMakeover.classic) return aiOrClassic(el, "Makeover", "💄", () => liveMakeover(el, done, S.curTitulo || "Makeover: tu hermana drag"), () => { mxMakeover.classic = true; mxMakeover(el, (sc) => { mxMakeover.classic = false; done(sc); }); });
    // La invitada sale del título anunciado: familia o amigas con muchas ganas de hacer drag
    const tt = (S.curTitulo || "").toLowerCase();
    const who = /madre/.test(tt) ? "Tu madre" : /hermana/.test(tt) ? "Tu hermana" : /amiga/.test(tt) ? "Tu mejor amiga" : /rugby/.test(tt) ? "Un jugador de rugby" : /barrender/.test(tt) ? "Una barrendera del barrio" : /pueblo/.test(tt) ? "Una vecina de tu pueblo" : pick1(["Tu madre", "Tu hermana", "Tu mejor amiga"]);
    const MODELS = [
      { d: "Con muchísimas ganas, aunque delante de la cámara se corta un poco. Espalda ancha", comfort: "baja", body: "grande" },
      { d: "Ilusionadísima, pero nunca se ha subido a unos tacones. Espalda ancha", comfort: "media", body: "grande" },
      { d: "Se deja hacer de todo y lo está deseando. Cuerpo menudo", comfort: "alta", body: "menudo" },
      { d: "Viene a comerse el escenario. Muy bajita", comfort: "alta", body: "menudo" },
    ];
    const model = { ...pick1(MODELS), n: who };
    logEv(`Makeover: ${S.queen.name} transforma a ${who.toLowerCase()}`);
    const steps = [
      () => ({
        q: `👥 Tu modelo: ${model.n}`,
        sub: `${model.d}. Tu Maquillaje: <b>${A("maquillaje")}</b>. ¿Cómo adaptas tu maquillaje?`,
        opts: [
          { t: "🪞 Copia exacta de mi cara", d: "Máximo parecido", go: () => (model.comfort === "alta" ? { pts: 94, msg: "¡Sois dos gotas de agua!" } : { pts: 42, msg: "Tanta pintura le pesa y se le nota en la cara." }) },
          { t: "🎨 Mi paleta, adaptada a su cara", d: "Equilibrado", go: () => ({ pts: 78, msg: "Se ve el parecido sin forzar." }) },
          { t: "🌸 Suavizado: que brille ella", d: "Para quien se corta ante la cámara", go: () => (model.comfort === "baja" ? { pts: 92, msg: "Se siente cómoda y le brillan los ojos." } : { pts: 55, msg: "Queda mono, pero no parecéis familia." }) },
        ],
      }),
      () => ({
        q: "👗 La ropa",
        opts: [
          { t: "👯 Looks gemelos", d: "Mismo vestido para las dos", go: () => (model.body === "menudo" ? { pts: 90, msg: "Parecéis muñecas rusas. ¡Precioso!" } : { pts: 45, msg: "El vestido le queda... raro." }) },
          { t: "🎨 Misma paleta, distinto corte", d: "Adaptado a su cuerpo", go: () => ({ pts: model.body === "grande" ? 92 : 76, msg: "Familia, pero cada una con su silueta." }) },
          { t: "🙈 Que lleve algo discreto", d: "No le opacas... ni se os parece", go: () => ({ pts: 40, msg: "¿Seguro que sois familia?" }) },
        ],
      }),
      () => ({
        q: "🎤 Presentación en pareja en la pasarela",
        opts: [
          { t: "💃 Coreografía juntas", d: "Baile + Carisma", go: () => res(check(["baile", "carisma"], 55), 96, 35, "¡Family resemblance total!", "Os descoordináis.") },
          { t: "🫶 Dejar que se luzca", d: "Carisma", go: () => res(check(["carisma"], 48), 85, 45, "El público se enamora de tu invitada.", "Le pueden los nervios y se queda quieta.") },
        ],
      }),
    ];
    const finMk = (sc) => { S.lastLook = { cat: "makeover: el look de familia", best: "el look de familia", worst: "el look de familia" }; done(sc); };
    if (!jgCalm()) return jgMakeover(el, { n: model.n, comfort: model.comfort, ropa: steps[1]() }, finMk);
    runSteps(el, { title: `Makeover: ${model.n}`, icon: "💄", steps, finish: (st, base) => base + (A("maquillaje") - 5) * 1.2 + (A("moda") - 5) * 0.8 }, finMk);
  }

  function mxImpro(el, done) {
    if (IA.ready() && !mxImpro.classic) return aiOrClassic(el, "Improvisación", "📺", () => liveImpro(el, done), () => { mxImpro.classic = true; mxImpro(el, (sc) => { mxImpro.classic = false; done(sc); }); });
    const COMUNES = ["Se cae un decorado detrás de ti.", "La regidora te hace señas de que te quedan 10 segundos.", "Se va la luz del plató tres segundos."];
    const POR_SEC = {
      noticias: ["El teleprompter se apaga en mitad de la noticia.", "Te pasan una noticia de última hora escrita a boli."],
      entrevista: ["La invitada solo contesta con monosílabos.", "La invitada se levanta y se va del plató."],
      teletienda: ["El producto se rompe en directo.", "Entra una llamada en directo de una clienta muy enfadada."],
    };
    const prodC = nextProducto();
    if (!jgCalm()) return jgImpro(el, done, prodC);
    const evFor = (s) => { if (!s.evs) { s.evs = shuffle([...(POR_SEC[s.sec] || []), ...COMUNES]).slice(0, 4); if (s.sec === "teletienda") logEv(`Teletienda: ${S.queen.name} vende ${prodC}`); } return s.evs; };
    const steps = [
      () => ({
        q: `📺 ¿Qué sección del programa conduces?`,
        opts: [
          { t: "🗞️ Noticias", d: "Seriedad con retranca", go: (s) => { s.sec = "noticias"; return {}; } },
          { t: "🎙️ Entrevista", d: "Todo depende del invitado", go: (s) => { s.sec = "entrevista"; return {}; } },
          { t: "🛒 Teletienda", d: `Vendes ${prodC}`, go: (s) => { s.sec = "teletienda"; return {}; } },
        ],
      }),
      ...[0, 1, 2, 3].map((n) => (s) => ({
        q: `🔴 En directo · imprevisto ${n + 1}/4`,
        sub: evFor(s)[n],
        opts: [
          { t: "😂 Aceptar el caos y hacer broma", d: "Improvisación + Comedia", go: () => { const c = check(["improvisacion", "comedia"], 52); return res(c, 90, 35, "¡Lo conviertes en el mejor momento del programa!", "La broma no llega."); } },
          { t: "💎 Recomponerse con elegancia", d: "Improvisación + Carisma", go: () => { const c = check(["improvisacion", "carisma"], 50); return res(c, 86, 40, "Profesional como una presentadora de toda la vida.", "Se te nota el apuro."); } },
        ],
      })),
    ];
    runSteps(el, { title: `${S.curTitulo || "Improvisación"} · en directo`, icon: "📺", steps }, (sc, st) => { if (sc >= 80) growAttr(sc > 90 ? "improvisacion" : "comedia"); done(sc); });
  }

  function mxPublicidad(el, done) {
    if (IA.ready() && !mxPublicidad.classic) return aiOrClassic(el, "Publicidad", "📺", () => livePublicidad(el, done), () => { mxPublicidad.classic = true; mxPublicidad(el, (sc) => { mxPublicidad.classic = false; done(sc); }); });
    const P = {
      perfume: { t: "💎 Perfume absurdamente caro", slogans: ["«Huele a dinero que no tienes»", "«Un perfume muy bueno»", "«Fragancia con notas de... cosas»"] },
      aparato: { t: "🔌 Aparato inútil", slogans: ["«Para lo que nunca te hizo falta»", "«Es un aparato que hace cosas»", "«Cómpralo, está bien»"] },
      bebida: { t: "🍹 Bebida extravagante", slogans: ["«Burbujas, purpurina y cero arrepentimiento»", "«Una bebida con sabor»", "«Se puede beber»"] },
    };
    const steps = [
      () => ({ q: "💡 Diseña tu producto", opts: Object.entries(P).map(([k, v]) => ({ t: v.t, go: (s) => { s.prod = k; return {}; } })) }),
      (st) => {
        const p = P[st.prod || "perfume"];
        return { q: "📣 Elige el eslogan", sub: "Se valora lo camp.", opts: shuffle([{ t: p.slogans[0], go: () => ({ pts: 95, msg: "¡Eso es camp puro!" }) }, { t: p.slogans[1], go: () => ({ pts: 45, msg: "Correcto. Aburrido." }) }, { t: p.slogans[2], go: () => ({ pts: 25, msg: "El director de marketing llora." }) }]) };
      },
      () => ({
        q: "🎬 Grabación del anuncio: toma 1",
        opts: [
          { t: "🧠 Decirlo de memoria", d: "Interpretación", go: () => res(check(["interpretacion"], 55), 92, 30, "Ni una trabada. ¡Toma buena!", "Te trabas tres veces...") },
          { t: "📋 Leer el cartón", d: "Seguro", go: () => ({ pts: 60, msg: "Se nota que lees, pero sale." }) },
        ],
      }),
      () => ({
        q: "🎬 Toma 2: el remate",
        opts: [
          { t: "🌟 Guiño a cámara exagerado", d: "Camp · Interpretación + Carisma", go: () => res(check(["interpretacion", "carisma"], 50), 94, 40, "¡Campísimo!", "Parece un tic.") },
          { t: "🤪 Improvisar un chiste final", d: "Improvisación + Comedia", go: () => res(check(["improvisacion", "comedia"], 55), 96, 30, "¡El equipo técnico se ríe!", "Nadie lo entiende.") },
          { t: "🙂 Sonrisa y fuera", d: "Seguro", go: () => ({ pts: 55, msg: "Correcto." }) },
        ],
      }),
    ];
    if (!jgCalm()) return jgMarca(el, "Publicidad: el anuncio falso", "📺", steps.slice(0, 2), (st) => ({ perfume: "💎", aparato: "🔌", bebida: "🍹" })[st.prod] || "💎", ["interpretacion", "carisma"], (sc) => done(sc));
    runSteps(el, { title: "Publicidad: el anuncio falso", icon: "📺", steps }, (sc) => done(sc));
  }

  // Lalaparuza: torneo de lip syncs (sin taller)
  // Lalaparuza: cuadro de eliminatorias con todo el reparto. Cada duelo es un lip sync;
  // tú bailas los tuyos y el resto se resuelve en el escenario. La clasificación sale del cuadro.
  // ------------------------- Talk show: tu propio programa -------------------------
  function mxTalkshow(el, done) {
    if (!jgCalm()) return jgTalkshow(el, done);
    const F = {
      noche: { t: "🌙 Late night con banda en directo", d: "Comedia: chistes y ritmo", attr: "comedia" },
      tarde: { t: "☕ Magacín de tarde con sofá", d: "Carisma: cercanía con la invitada", attr: "carisma" },
      salseo: { t: "🔥 Programa de salseo", d: "Improvisación: tirar de la lengua sin pasarse", attr: "improvisacion" },
    };
    const guests = shuffle(S.rivals).slice(0, 3);
    const steps = [
      () => ({ q: "📺 ¿Qué programa presentas?", opts: Object.entries(F).map(([k, v]) => ({ t: v.t, d: v.d, go: (s) => { s.fmt = k; return {}; } })) }),
      () => ({
        q: "🛋️ ¿A quién sientas en el sofá?",
        sub: "Con una amiga la charla fluye; con una rival puede salir chispa... o un silencio incómodo.",
        opts: guests.map((q) => ({ t: q.name, d: relOf(q) >= 2 ? "Os lleváis bien" : relOf(q) <= -2 ? "Hay tensión" : "Ni fu ni fa", go: (s) => { s.guest = q; return {}; } })),
      }),
      (st) => {
        const g = st.guest ? st.guest.name : "tu invitada";
        const a = F[st.fmt || "noche"].attr;
        return {
          q: `🎤 Arranca el programa: presentas a ${esc(g)}`,
          opts: [
            { t: "😂 Monólogo de entrada", d: "Comedia", go: () => res(check(["comedia"], a === "comedia" ? 50 : 58), 90, 35, "¡El público ya está de tu parte!", "El chiste de entrada no arranca.") },
            { t: "🤗 Entrada cálida, directa al sofá", d: "Carisma", go: () => res(check(["carisma"], a === "carisma" ? 48 : 56), 86, 40, "Se nota que la invitada está a gusto.", "Demasiado formal: parece un telediario.") },
          ],
        };
      },
      (st) => {
        const g = st.guest;
        const friend = g && relOf(g) >= 2, enemy = g && relOf(g) <= -2;
        return {
          q: "❓ Llega la pregunta incómoda",
          sub: `${g ? esc(g.name) : "La invitada"} se te queda mirando. ${enemy ? "Y no con buena cara." : friend ? "Confía en ti." : ""}`,
          opts: [
            { t: "🌶️ Ir a por el titular", d: "Improvisación + Comedia · arriesgado", go: () => { const c = check(["improvisacion", "comedia"], enemy ? 64 : 56); if (g && c.ok && enemy) changeRel(g, -1); return res(c, 96, 25, "¡Titular de la semana! El plató se viene abajo.", "Se ha pasado de rosca. Silencio."); } },
            { t: "🎀 Darle la vuelta con cariño", d: "Carisma", go: () => { const c = check(["carisma"], friend ? 46 : 54); if (g && c.ok) changeRel(g, 1); return res(c, 84, 45, "Elegante: la invitada se luce gracias a ti.", "Se queda en nada."); } },
            { t: "🙂 Pasar a otro tema", d: "Seguro", go: () => ({ pts: 55, msg: "Sin riesgo... y sin momento." }) },
          ],
        };
      },
      () => ({
        q: "🚨 Imprevisto en directo",
        sub: pick1(["Se cae el decorado del fondo.", "La invitada se queda en blanco a mitad de anécdota.", "El regidor te hace señas: quedan diez segundos."]),
        opts: [
          { t: "😂 Convertirlo en el chiste del programa", d: "Improvisación + Comedia", go: () => res(check(["improvisacion", "comedia"], 54), 92, 35, "¡Lo mejor del programa ha sido el desastre!", "La broma no llega y se nota el apuro.") },
          { t: "💎 Seguir como si nada", d: "Improvisación + Carisma", go: () => res(check(["improvisacion", "carisma"], 52), 84, 42, "Tablas de presentadora de toda la vida.", "Se te ve nerviosa.") },
        ],
      }),
      () => ({
        q: "👋 La despedida",
        opts: [
          { t: "🎶 Cierre con la banda y baile", d: "Baile", go: () => res(check(["baile"], 52), 90, 40, "¡Final por todo lo alto!", "El baile no estaba ensayado.") },
          { t: "💬 Frase final para la historia", d: "Carisma", go: () => res(check(["carisma"], 55), 92, 40, "Esa frase va a salir en todos los resúmenes.", "La frase se queda a medias.") },
          { t: "🙂 «Hasta la semana que viene»", d: "Seguro", go: () => ({ pts: 55, msg: "Correcto." }) },
        ],
      }),
    ];
    runSteps(el, { title: "Talk show: tu propio programa", icon: "🛋️", steps }, (sc) => { if (sc >= 85) growAttr("improvisacion"); done(sc); });
  }

  // ------------------------- Talent show (src/core/maxi.ts) -------------------------
  function mxTalento(el, done) {
    const nivel = (q, t) => t.attrs.reduce((x, k) => x + attrsOf(q)[k], 0) / t.attrs.length;
    const rivales = S.rivals.map((q) => { const t = DFTC.talentoDe(attrsOf(q)); return { name: esc(q.name), tal: t.k, nivel: nivel(q, t) }; });
    const M = DFTC.talento({ attrs: attrsOf(S.queen), rnd: Math.random, mates: S.rivals.map((q) => ({ key: keyOf(q), name: q.name })), rivales });
    // Mismos pasos que el motor nuevo; los mensajes llevan salto de línea en HTML
    const br = (r) => (r && r.msg ? { ...r, msg: r.msg.replace(/\n/g, "<br>") } : r);
    const steps = M.steps.map((f) => (st) => { const x = f(st); return x && { ...x, opts: x.opts.map((o) => ({ ...o, go: (s) => br(o.go(s)) })) }; });
    const finT = (sc, st) => {
      const t = DFTC.talentoPorClave((st && st.tal) || DFTC.talentoDe(attrsOf(S.queen)).k);
      S.talento = { ep: S.ep, k: t.k };
      logEv(`En el talent show, ${S.queen.name} hace ${t.t.replace(/^\S+\s/, "").toLowerCase()}`);
      S.rivals.slice(0, 4).forEach((q) => logEv(`${q.name} enseña: ${DFTC.talentoDe(attrsOf(q)).t.replace(/^\S+\s/, "").toLowerCase()}`));
      if (sc >= 85) growAttr(t.attrs[0]);
      done(sc);
    };
    if (!jgCalm()) return jgTalento(el, finT);
    runSteps(el, { title: "Talent show", icon: "🌟", steps, finish: M.finish }, finT);
  }

  // ------------------------- Branding: tu propia marca -------------------------
  function mxBranding(el, done) {
    const P = {
      pintalabios: { t: "💄 Línea de pintalabios", attr: "maquillaje", names: ["«Boca de Escándalo»", "«Labios Bonitos»", "«Barra Roja Nº 3»"] },
      perfume: { t: "🌸 Perfume", attr: "carisma", names: ["«Eau de Taller a las 4 de la mañana»", "«Esencia de Reina»", "«Perfume Fresco»"] },
      pelucas: { t: "💇 Pelucas", attr: "moda", names: ["«Cardado de Emergencia»", "«Pelo Divino»", "«Pelucas Modelo B»"] },
    };
    const steps = [
      () => ({ q: "🛍️ ¿Qué lanzas al mercado?", opts: Object.entries(P).map(([k, v]) => ({ t: v.t, d: `Tira de ${ATTR_NAMES[v.attr]} (tienes ${A(v.attr)})`, go: (s) => { s.prod = k; return {}; } })) }),
      (st) => {
        const p = P[st.prod || "pintalabios"];
        return { q: "🏷️ El nombre de la marca", sub: "Tiene que sonar a ti y quedarse en la cabeza.", opts: shuffle([{ t: p.names[0], go: () => ({ pts: 95, msg: "¡Ese nombre se vende solo!" }) }, { t: p.names[1], go: () => ({ pts: 55, msg: "Bonito, pero lo tiene media competencia." }) }, { t: p.names[2], go: () => ({ pts: 25, msg: "Suena a referencia de almacén." }) }]) };
      },
      () => ({
        q: "📸 La foto de campaña",
        opts: [
          { t: "✨ Look de alta costura con el producto", d: "Moda", go: () => res(check(["moda"], 54), 92, 40, "Parece una campaña de revista.", "El look se come al producto.") },
          { t: "💋 Primerísimo plano y maquillaje perfecto", d: "Maquillaje", go: () => res(check(["maquillaje"], 54), 90, 40, "Ese primer plano vende cualquier cosa.", "En el primer plano se ve todo... lo malo también.") },
          { t: "🤪 Foto camp y exagerada", d: "Comedia", go: () => res(check(["comedia"], 56), 94, 30, "¡Camp total! Nadie la va a olvidar.", "No se entiende si es un anuncio o una broma.") },
        ],
      }),
      () => ({
        q: "🎤 Presentas la marca al jurado",
        opts: [
          { t: "🌟 Discurso con mucha actitud", d: "Carisma", go: () => res(check(["carisma"], 55), 92, 38, "Supremme ya está sacando la cartera.", "Mucha actitud y poco producto.") },
          { t: "😂 Presentación en clave de humor", d: "Comedia", go: () => res(check(["comedia"], 55), 90, 35, "Se ríen y encima se lo comprarían.", "El chiste tapa el producto.") },
          { t: "📊 Explicar el producto, sin más", d: "Seguro", go: () => ({ pts: 58, msg: "Claro, pero sin chispa." }) },
        ],
      }),
      () => ({
        q: "👓 Ana te pregunta: «¿Y por qué alguien compraría esto?»",
        opts: [
          { t: "💎 «Porque es lo que yo soy, en un frasco»", d: "Carisma", go: () => res(check(["carisma"], 52), 90, 42, "Ana asiente. Eso es una marca.", "Suena a frase hecha.") },
          { t: "🤑 «Porque es barato... más o menos»", d: "Comedia", go: () => res(check(["comedia"], 58), 86, 30, "Se ríe hasta Ana.", "Ana no se ríe.") },
          { t: "😶 Quedarte en blanco", d: "", go: () => ({ pts: 15, msg: "Silencio. Muy largo." }) },
        ],
      }),
    ];
    const finB = (sc, st) => { if (sc >= 85) growAttr(P[(st && st.prod) || "pintalabios"].attr); done(sc); };
    if (!jgCalm()) return jgMarca(el, "Branding: tu propia marca", "🛍️", steps.slice(0, 2), (st) => ({ pintalabios: "💄", perfume: "🌸", pelucas: "💇" })[st.prod] || "💄", ["carisma", "moda"], finB, (st) => (A(P[st.prod || "pintalabios"].attr) - 5) * 1.2);
    runSteps(el, { title: "Branding: tu propia marca", icon: "🛍️", steps, finish: (st, base) => base + (A(P[st.prod || "pintalabios"].attr) - 5) * 1.5 }, finB);
  }

  function mkRepescaGame(el, done, P) {
    const a = attrsOf(P);
    const model = { n: P.name, comfort: a.carisma >= 7 ? "alta" : a.carisma >= 5 ? "media" : "baja", body: hashN(P.id, "mk") % 2 ? "grande" : "menudo" };
    const sobre = { alta: "Se deja hacer de todo y viene a comerse el escenario", media: "Tiene ganas, pero vuelve con los nervios de la eliminación", baja: "Está nerviosa: lo de irse a casa todavía le pesa" }[model.comfort];
    const est = Object.entries(RASGOS.fort).find(([k]) => k === traitsOf(P).fort);
    const steps = [
      () => ({
        q: `👥 Tu familia drag: ${esc(P.name)}`,
        sub: `${sobre}. ${est ? `Su fuerte: ${esc(est[1].n.toLowerCase())}. ` : ""}Tu Maquillaje: <b>${A("maquillaje")}</b>. ¿Cómo adaptas el maquillaje a su cara?`,
        opts: [
          { t: "🪞 Mi cara calcada en la suya", d: "Máximo parecido", go: () => (model.comfort === "alta" ? { pts: 94, msg: "¡Sois dos gotas de agua!" } : { pts: 44, msg: "Tanta pintura la tapa: no se reconoce ni ella." }) },
          { t: "🎨 Mi paleta, adaptada a sus facciones", d: "Equilibrado", go: () => ({ pts: 80, msg: "Se ve la familia sin borrarla a ella." }) },
          { t: "🌸 Suavizar y que brille ella", d: "Para quien vuelve con nervios", go: () => (model.comfort === "baja" ? { pts: 92, msg: "Se siente guapa y se le nota en la cara." } : { pts: 58, msg: "Bonita, pero no parecéis familia." }) },
        ],
      }),
      () => ({
        q: "👗 El vestuario",
        opts: [
          { t: "👯 Looks gemelos", d: "Mismo vestido para las dos", go: () => (model.body === "menudo" ? { pts: 90, msg: "Parecéis muñecas rusas. ¡Precioso!" } : { pts: 46, msg: "El mismo patrón no le sienta igual: se nota." }) },
          { t: "🎨 Misma paleta, distinto corte", d: "Adaptado a su cuerpo", go: () => ({ pts: model.body === "grande" ? 92 : 78, msg: "Familia, pero cada una con su silueta." }) },
          { t: "✨ Su estilo de siempre, con tus colores", d: "Respetar quién es", go: () => ({ pts: 74 + (relOf(P) > 0 ? 10 : 0), msg: relOf(P) > 0 ? "Se nota que la conoces: está encantada." : "Correcto, aunque le falta algo tuyo." }) },
        ],
      }),
      () => ({
        q: "🎭 La presentación en pareja",
        opts: [
          { t: "💃 Coreografía juntas", d: "Baile", go: () => res(check(["baile"], 54), 90, 40, "¡Sincronizadas como hermanas!", "Ella va por un lado y tú por otro.") },
          { t: "🎤 Que hable ella: su segunda oportunidad", d: "Carisma de las dos", go: () => (model.comfort !== "baja" ? { pts: 92, msg: "El jurado se emociona con su vuelta." } : { pts: 50, msg: "Se queda en blanco con el micro." }) },
          { t: "🙂 Desfilar y ya", d: "Seguro", go: () => ({ pts: 60, msg: "Correcto, sin más." }) },
        ],
      }),
    ];
    if (!jgCalm()) return jgMakeover(el, { n: P.name, comfort: model.comfort, ropa: steps[1]() }, (sc) => { if (sc >= 85) growAttr("maquillaje"); done(sc); });
    runSteps(el, { title: "La repesca: makeover de familia drag", icon: "💄", steps, finish: (st, base) => base + (A("maquillaje") - 5) * 1.2 + (A("moda") - 5) * 0.8 }, (sc) => { if (sc >= 85) growAttr("maquillaje"); done(sc); });
  }
  // Lalaparuza, como en el programa (src/core/lala.ts): la que gana su duelo se salva y se va al camerino;
  // las que pierden siguen luchando entre ellas. Las dos últimas se juegan la permanencia en el último duelo.
  function mxLalaparuza(el, done) {
    const SONGS = [["balada", "🎹 Balada emocional", "carisma"], ["pop", "🎵 Pop up-tempo", "lipsync"], ["dance", "🔊 Dance / urbano", "baile"]];
    const profile = (q) => { const a = attrsOf(q); return a.carisma > Math.max(a.baile, a.lipsync) ? "balada" : a.baile > a.lipsync + 1 ? "dance" : "pop"; };
    const ME = S.queen;
    const LZ = DFTC.lala;
    // Cruces: el resultado del minirreto (y si no lo hay, el track record), la mejor contra la peor
    const keyQ = (k) => (k === "me" ? ME : qById(k));
    const field = [ME, ...S.rivals];
    const mini = (S.miniRank || []).map(keyQ).filter((q) => q && field.includes(q));
    const rest = field.filter((q) => !mini.includes(q)).sort((a, b) => (S.record[keyOf(b)] || 0) - (S.record[keyOf(a)] || 0));
    const all = [...mini, ...rest];
    const byKey = new Map(all.map((q) => [keyOf(q), q]));
    let L = LZ.lalaStart(all.map(keyOf));
    S.lalaRes = { ep: S.ep, done: false };
    const nm = (q) => (q === ME ? "Tú" : q.name);
    const face = (k, cls = "") => { const q = byKey.get(k); return `<span class="lz-f ${k === "me" ? "me" : ""} ${cls}"><i style="background-image:url('${photo(q)}')"></i>${esc(nm(q))}</span>`; };
    const meSaved = () => !!L.saved.me;
    function roundsHTML() {
      return L.rounds.map((ms, r) => `<div class="lz-round ${r === L.round && !L.done ? "now" : ""}"><b class="lz-rn">Ronda ${r + 1}</b>${ms.map((m) => `<div class="lz-duel">${face(m.a, m.w ? (m.w === m.a ? "win" : "lose") : "")}<em>vs</em>${face(m.b, m.w ? (m.w === m.b ? "win" : "lose") : "")}</div>`).join("")}${r === L.round && L.bye && !L.done ? `<div class="lz-duel bye">${face(L.bye)}<em>descansa</em></div>` : ""}</div>`).join("");
    }
    const savedHTML = () => { const ks = Object.keys(L.saved).sort((a, b) => L.saved[a] - L.saved[b]); return ks.length ? `<div class="lz-pool safe"><b>💺 A salvo en el camerino</b>${ks.map((k) => face(k)).join("")}</div>` : ""; };
    const dangerHTML = () => `<div class="lz-pool danger"><b>${L.done ? (lalaDirecta() ? "💔 Al último duelo" : "💔 En el bottom") : "🔥 Siguen en peligro"}</b>${(L.done ? L.bottom : L.pool.filter((k) => !L.saved[k])).map((k) => face(k)).join("")}</div>`;
    const nextMatch = () => LZ.lalaPending(L)[0] || null;
    function board(note = "") {
      const nx = nextMatch();
      const mine = nx && (nx.a === "me" || nx.b === "me");
      el.innerHTML = `
        <div class="story-card lz-card">
          <p class="eyebrow">🏆 Lalaparuza · ${L.done ? "resultado" : `ronda ${L.round + 1}`}</p>
          <h3>${L.done ? `${L.bottom.map((k) => esc(nm(byKey.get(k)))).join(" y ")}: ${lalaDirecta() ? "último duelo. La que pierda se va a casa" : "habéis perdido todos vuestros duelos"}` : nx ? `${esc(nm(byKey.get(nx.a)))} vs ${esc(nm(byKey.get(nx.b)))}` : ""}</h3>
          ${note ? `<p class="twist-note">${note}</p>` : ""}
          <div class="lz-rounds">${roundsHTML()}</div>
          ${savedHTML()}${dangerHTML()}
          <div class="row"><button class="btn btn-primary" id="lz-go">${L.done ? "Continuar" : mine ? "💃 Mi lip sync" : "Ver el duelo"}</button>${meSaved() && !L.done ? `<button class="btn btn-ghost" id="lz-skip">⏩ Resolver el resto</button>` : ""}</div>
        </div>`;
      el.querySelector("#lz-go").addEventListener("click", () => (L.done ? finish() : play(nx)));
      const sk = el.querySelector("#lz-skip");
      if (sk) sk.addEventListener("click", () => { let x; while (!L.done && (x = nextMatch())) L = LZ.lalaResolve(L, x.a, x.b, keyOf(simLS(byKey.get(x.a), byKey.get(x.b))[0])); board(); });
    }
    function play(m) {
      const qa = byKey.get(m.a), qb = byKey.get(m.b);
      if (qa !== ME && qb !== ME) {
        const [w, l] = simLS(qa, qb);
        L = LZ.lalaResolve(L, m.a, m.b, keyOf(w));
        return board(`💃 ${esc(w.name)} gana a ${esc(l.name)} y se salva. ${esc(l.name)} sigue en peligro.`);
      }
      const rival = qa === ME ? qb : qa;
      el.innerHTML = "";
      runSteps(el, {
        title: `Lalaparuza · ronda ${L.round + 1}`, icon: "🏆",
        steps: [() => ({
          q: `🥊 Te enfrentas a ${esc(rival.name)}`,
          sub: `Si ganas, te salvas y te vas al camerino. Si pierdes, sigues en peligro. Su punto fuerte parece: <b>${SONGS.find((x) => x[0] === profile(rival))[1]}</b>. Tus habilidades: ${attrChips(["carisma", "lipsync", "baile"])}`,
          opts: SONGS.map(([k, t, at]) => ({ t, d: `Tira de ${ATTR_NAMES[at]}`, go: (st) => { st.song = t; st.bonus = (A(at) - 5) * 3 + (k === profile(rival) ? (A(at) >= 7 ? 12 : -8) : 4); return { msg: k === profile(rival) ? "Es justo su terreno... valiente." : "Buena elección: le sacas de su zona." }; } })),
        })],
        finish: () => 0,
      }, (_, st) => {
        el.innerHTML = "";
        const duelo = !jgCalm() && !window.__dftcAwait ? (cb) => jgDuelo(el, rival, st.song, st.bonus || 0, cb) : (cb) => runLipsync(el, rival, cb, st.song, st.bonus || 0);
        duelo((won) => {
          L = LZ.lalaResolve(L, m.a, m.b, won ? "me" : keyOf(rival));
          board(won ? `💃 ¡Ganas a ${esc(rival.name)}! Estás a salvo: al camerino.` : `💔 ${esc(rival.name)} te gana y se salva. Tú sigues en peligro: te toca otro duelo.`);
        });
      });
    }
    function finish() {
      const score = {};
      all.forEach((q) => { if (q !== ME) score[q.id] = LZ.lalaScoreDe(L.saved[q.id], rivalScore(q) - 55); });
      score.me = LZ.lalaScoreDe(L.saved.me, 0);
      S.lalaRes = { ep: S.ep, done: true, score, bottom: L.bottom.slice() };
      logEv(`Lalaparuza: ${L.bottom.map((k) => byKey.get(k).name).join(" y ")} pierden todos sus duelos${L.saved.me ? `; ${S.queen.name} se salva en la ronda ${L.saved.me}` : ""}`);
      done(score.me);
    }
    board(`Sin taller: duelos de lip sync con todo el reparto, la mejor del ${mini.length >= field.length - 1 ? "minirreto" : "track record"} contra la peor. <b>La que gana su duelo se salva</b> y se va al camerino; las que pierden siguen luchando entre ellas. ${lalaDirecta() ? "Las dos que lo pierdan todo se la juegan en el último duelo: <b>la que pierda se va a casa</b>." : "Las dos que pierdan todos sus duelos quedan en el bottom."}`);
  }
  // Solo para pruebas automatizadas: lanza un reto concreto
  const _test = (tipo, cb) => {
    if (cleanup) cleanup();
    body().innerHTML = `<div id="story-play"></div>`;
    RETOS[tipo].run($("#story-play"), (sc) => { cleanup = null; cb && cb(sc); window.__lastScore = sc; });
  };
  // Para las pruebas: la repesca del makeover (home: desde casa)
  const _mkTest = (home = false) => {
    if (cleanup) cleanup();
    while (S.rivals.length > (home ? 7 : 5)) eliminate(S.rivals[S.rivals.length - 1]);
    if (home) { S.meOut = true; S.flags.waitRepesca = 1; S.out.push(S.rivals.pop()); return homeMakeover(); }
    S.ep++;
    S.curTipo = "repescaMakeover"; S.curEpTipo = S.ep; S.epNames[S.ep] = "La repesca"; S.miniWin = null;
    makeoverEpisode();
  };
  // Para las pruebas: salta a la gran final con una forma concreta (out: verla desde el público)
  const _finalTest = (fmt, out = false) => {
    if (cleanup) cleanup();
    while (S.rivals.length > (out ? 4 : 3)) eliminate(S.rivals[S.rivals.length - 1]);
    S.flags.reunion = true;
    S.flags.finalFmt = fmt;
    finalRun = -1;
    if (out) { S.meOut = true; S.flags.myPlace = 6; S.flags.outEp = S.ep; return afterFinal(); }
    S.ep++;
    finale();
  };
  // Simulador de equilibrio (sin pantalla): juega N temporadas solo con rivales y cuenta wins, bottoms y coronas.
  // En la consola: DFTC_SIM("es1", 500)
  function simulate(seasonId, n = 300) {
    const season = seasonById(seasonId);
    if (!season) return null;
    const keep = S;
    const t = {};
    const row = (q) => (t[q.id] = t[q.id] || { reina: q.name, wins: 0, bottoms: 0, coronas: 0, final: 0, puestoMedio: 0 });
    for (let i = 0; i < n; i++) {
      const qs = season.cast.map(qById).filter(Boolean);
      S = { ...blankState({ id: "__sim" }, season, qs), rng: newSeed(), order: shuffle(ORDEN_RETOS) };
      let alive = qs.slice();
      while (alive.length > 1) {
        S.ep++;
        S.curTipo = S.order[(S.ep - 1) % S.order.length];
        S.curEpTipo = S.ep;
        const rows = alive.map((q) => ({ q, s: rivalScore(q) })).sort((a, b) => b.s - a.s);
        const k = rows.length;
        row(rows[0].q).wins++;
        if (k > 2) { row(rows[k - 1].q).bottoms++; row(rows[k - 2].q).bottoms++; }
        const [stay, go] = k > 2 ? simLS(rows[k - 2].q, rows[k - 1].q) : simLS(rows[0].q, rows[1].q);
        row(go).puestoMedio += alive.length;
        if (alive.length <= 4) row(go).final++;
        alive = alive.filter((q) => q !== go);
      }
      row(alive[0]).coronas++;
      row(alive[0]).final++;
      row(alive[0]).puestoMedio += 1;
    }
    S = keep;
    const out = Object.values(t).map((r) => ({ ...r, wins: +(r.wins / n).toFixed(2), bottoms: +(r.bottoms / n).toFixed(2), coronas: Math.round((r.coronas / n) * 100) + "%", final: Math.round((r.final / n) * 100) + "%", puestoMedio: +(r.puestoMedio / n).toFixed(1) }));
    out.sort((a, b) => a.puestoMedio - b.puestoMedio);
    return out;
  }
  window.DFTC_SIM = (sid = "es1", n = 300) => { const r = simulate(sid, n); if (r) console.table(r); return r; };
  return { start, abandon, menu, exitToMenu, openShopModal, openBoard: () => S && openBoard(), preview, _test, _finalTest, _mkTest, simulate, repetirEpisodio: repeatEpisode, mp: mpApi, lastEntryId: null, baseAttrs: (q) => statsBase(q) };
})();
