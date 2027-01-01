/* 11.88 (Bart/Popitin 28-12): actieve plaatsing = end_ms leeg; anders de nieuwste */
const plEnd = (x) => { const a = x?.additionalInfo || {}, v = x?.end_ms ?? a.end_ms ?? a.endMs ?? (Number(x?.endTimeMs) > 0 ? x.endTimeMs : null); return v === "" || v == null || Number(v) === 0 ? 0 : (Number(v) || 1); };
const plStart = (x) => { const a = x?.additionalInfo || {}; return Number(x?.start_ms ?? a.start_ms ?? a.startMs ?? (Number(x?.startTimeMs) > 0 ? x.startTimeMs : 0)) || Number(x?.createdTime) || 0; };
const plVerrijk = async (l, get) => { await Promise.all((l || []).slice(0, 10).map(async (x) => { const id = x?.id?.id; if (!id) return; const p = "/api/plugins/telemetry/ENTITY_VIEW/" + id + "/values/"; const [a, t] = await Promise.all([get(p + "attributes").catch(() => null), get(p + "timeseries").catch(() => null)]); const z = (re) => { const q = Array.isArray(a) ? a.find((k) => re.test(String(k?.key || ""))) : null; if (q) return ["attr", q.value]; const k = t && typeof t === "object" ? Object.keys(t).find((k) => re.test(k)) : null; return k ? ["ts", (t[k] || [])[0]?.value] : null; }; const e = z(/end_?ms$/i), s = z(/start_?ms$/i); if (e) { x.end_ms = e[1] ?? ""; x._bron = e[0]; } if (s && Number(s[1]) > 0) x.start_ms = s[1]; })); return l; };
const plKies = (l) => { const s = (a, b) => plStart(b) - plStart(a) || String(b.name || "").localeCompare(String(a.name || "")), act = l.some(plEnd) ? l.filter((x) => !plEnd(x)).sort(s) : []; return act[0] ? Object.assign({}, act[0], { _act: 1 }) : (l.slice().sort(s)[0] || null); };
// Brood Opzet – pushmelding versturen (Supabase Edge Function "stuur-push")
// 10.0: per winkel. Materiaal bijna op (beheerder), herinnering levering (iedereen die de levering mag invullen) en weekoverzicht op maandag (beheerder).
// 10.24: per soort melding aan/uit (beheerder: prive:push.uit, medewerker: profielen[uid].pushUit).
// 10.17: te betalen (vervaldatum, maandag-overzicht), vergeten uit te klokken, checklist niet af.
// 10.10: berichten (chat): privé, teamchat, mededelingen, @naam, dempen, ingeplande berichten en herinnering bij open meldingen.
// Gaat automatisch live via .github/workflows/functies.yml (supabase/functions/stuur-push/index.ts). 10.57: soort update (nieuwe versie) en controle.
export function start(webpush, createClient) {
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const antwoord = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
    const PUBLIEK = "BMq2CTiL_Zpze43M7a5Ik1nZwFyB-xYRLeXAt4R6s7w_WBebpQvP_uHXS8QsH-0g1vkqTBVmEg3eaRe5NtTLj9o";
    const prive = String(Deno.env.get("VAPID_PRIVATE") || "").replace(/[^A-Za-z0-9_-]/g, "");
    webpush.setVapidDetails("mailto:winkel@coopvogelenzang.nl", PUBLIEK, prive);
    let body = {};
    try { body = await req.json(); } catch (_) { /* leeg */ }
    if (body.soort === "controle") return antwoord({ ok: true, controle: true }); // controle na live zetten: niets versturen
    if (body.soort === "ba") return antwoord(await vanBesteladvies(sb, req, body));
    // 10.59: op slot. Testmelding alleen voor een ingelogde beheerder; "Nieuwe versie" alleen als die versie echt live staat.
    if (body.test) {
      const tk = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const u = tk.split(".").length === 3 ? (await sb.auth.getUser(tk)).data?.user : null;
      const ok = u && (await sb.from("beheerders").select("user_id").eq("user_id", u.id).maybeSingle()).data;
      if (!ok) return antwoord({ ok: false, fout: "alleen voor de beheerder" }, 403);
    }
    if (body.soort === "update") {
      const live = await fetch("https://winkelapp.coopvogelenzang.nl/index.html?t=" + Date.now()).then((r) => r.text()).catch(() => "");
      if (!live.includes(`APP_BOUW='${String(body.versie || "")}'`)) return antwoord({ ok: false, fout: "deze versie staat niet live" }, 400);
    }

    // 10.62: de ronde alleen met de cron-sleutel (Supabase-cron) of vanaf een gekoppeld toestel (dan alleen de eigen winkel(s)).
    const CRON = Deno.env.get("CRON_SLEUTEL") || "", isCron = !!CRON && req.headers.get("x-cron-sleutel") === CRON;
    let mijn = null;
    if (CRON && !isCron && body.soort !== "update") {
      const tk = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const u = tk.split(".").length === 3 ? (await sb.auth.getUser(tk)).data?.user : null;
      if (!u) return antwoord({ ok: false, fout: "niet gekoppeld" }, 401);
      mijn = new Set(((await createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: "Bearer " + tk } } }).rpc("mijn_winkels")).data || []).map((x) => x.id));
    }

    // 10.0: elke winkel apart (alleen winkels met pushmeldingen in hun pakket)
    const OUD = { basis: [], plus: ["scan", "push", "rapport"], compleet: ["scan", "push", "rapport", "advies", "euro", "cadeau", "deeg"] };
    let PAKKET = OUD, PAKKET_B = []; try { const pd = await sb.from("pakket_def").select("data").eq("id", 1).maybeSingle(); if (pd.data?.data?.p) { PAKKET = pd.data.data.p; PAKKET_B = pd.data.data.buiten; } } catch (_) { /* 11.08: pakketten uit pakket_def */ }
    const inPakket = (x) => Object.values(PAKKET).some((l) => Array.isArray(l) && l.includes(x));
    const vandaagNL = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
    const functies = (w) => {
      const f = new Set([...(PAKKET[w.pakket] || []), ...(w.extra || [])]);
      /* 11.10: push niet in een pakket = alleen de aanbieder */
      if (w.proef_pakket && w.proef_tot && w.proef_tot >= vandaagNL) for (const x of PAKKET[w.proef_pakket] || []) f.add(x);
      return f;
    };
    let winkels = [{ id: null, naam: "", meer: false }];
    const wr = await sb.from("winkels").select("id,naam,ondernemer,pakket,extra,proef_pakket,proef_tot,slot");
    if (!wr.error) {
      const perOnd = {};
      for (const w of wr.data || []) perOnd[w.ondernemer] = (perOnd[w.ondernemer] || 0) + 1;
      winkels = (wr.data || []).filter((w) => !w.slot && functies(w).has("push")).filter((w) => !body.winkel || w.id === body.winkel).filter((w) => !mijn || mijn.has(w.id))
        .map((w) => ({ id: w.id, naam: w.naam, meer: perOnd[w.ondernemer] > 1 }));
    }
    let n = 0, aangemeld = 0, teMelden = 0, mis = 0; // 11.35: eerlijke reden als er niets verstuurd is
    const perWinkel = [];
    for (const winkel of winkels) {
      try { const x = await doeWinkel(winkel); n += x; perWinkel.push({ verstuurd: x }); }
      catch (e) { console.log("winkel mislukt", winkel.naam, e); perWinkel.push({ fout: true }); }
    }
    return antwoord({ ok: true, verstuurd: n, mislukt: perWinkel.filter((x) => x.fout).length || undefined, reden: n ? undefined : !winkels.length ? "pushmeldingen zitten niet in het pakket van deze winkel" : !aangemeld ? "geen toestellen aangemeld" : !teMelden ? "niets te melden" : mis ? `afleveren mislukt (${mis}×)` : "niemand wil deze melding (uitgezet)" });

    async function doeWinkel(winkel) {
      const metW = (q) => winkel.id ? q.eq("winkel", winkel.id) : q;
      const { data: rijen, error } = await metW(sb.from("app_data").select("sleutel,waarde"))
        .in("sleutel", ["prive:push", "materiaal", "prive:pushlog", "pushteam", "instellingen", "beheer:gebruikers", "berichten", "prive:chat", "prive:betalen", "uren", "checklists", "profielen", "rvarchief", "rvlog"]);
      if (error) throw error;
      const haal = (k) => (rijen.find((r) => r.sleutel === k) || {}).waarde || {};
      const push = haal("prive:push"), mat = haal("materiaal"), plog = haal("prive:pushlog");
      const team = haal("pushteam"), inst = haal("instellingen"), gebr = (haal("beheer:gebruikers").lijst || []);
      const toestellen = push.subs || [];
      // medewerkers met het recht 'levering invullen' (afvinken) + de beheerder
      const magLevering = (uid) => { const g = gebr.find((x) => x.id === uid); return !!g && (g.rol === "admin" || (g.actief !== false && !!(g.rechten || {}).vinken)); };
      const teamToestellen = (team.subs || []).filter((t) => magLevering(t.uid));
      if (!toestellen.length && !(team.subs || []).length) return 0;
      aangemeld++;

      const verstuurd = { ...(plog.verstuurd || {}) };
      const nieuw = [];
      let berichten = []; // { titel, tekst, tag, url, aan: "beheer" | "levering" | "uid:<id>" }

      if (body.test) {
        berichten = [body.rv ? { titel: "♻️ Statiegeld-automaat", tekst: "⚠️ Testmelding: zo ziet een melding van de automaat eruit", tag: "rvm-test", url: "./#rvm", aan: "beheer" } : { titel: "Brood Opzet", tekst: "✓ Pushmeldingen werken!", tag: "test", url: "./#materiaal", aan: "beheer" }];
      } else if (body.soort === "rvinstr") { // 11.97: instructie van de beheerder naar wie Statiegeld-meldingen krijgt
        const t = String(body.t || "").replace(/\s+/g, " ").trim().slice(0, 180); if (t) berichten = [{ titel: "♻️ Statiegeld-automaat", tekst: "📣 " + t, tag: "rvm-instr", url: "./#rvm", aan: "rvm", soort: "rvm-storing" }];
      } else if (body.soort === "update") { // 10.57: nieuwe versie (vanuit GitHub), per versie één keer, alleen naar wie Updates tonen aan heeft
        const v = String(body.versie || "");
        if (/^\d+\.\d+$/.test(v) && !verstuurd["upd:" + v]) { berichten = [{ titel: "📲 Nieuwe versie", tekst: `Versie ${v} staat klaar · tik om bij te werken`, tag: "update", url: "./?update=1", aan: "upd", soort: "update" }]; nieuw.push("upd:" + v); }
      } else {
        const uur = Number(new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "numeric", hourCycle: "h23" }).format(new Date()));
        const stil = push.stil || { van: 21, tot: 7 };
        const inStil = stil.van === stil.tot ? false
          : stil.van > stil.tot ? (uur >= stil.van || uur < stil.tot) : (uur >= stil.van && uur < stil.tot);
        const naam = (id) => ((mat.lijst || []).find((x) => x.id === id) || {}).naam || ((mat.los || {})[id] || {}).naam || "Materiaal";
        const gemeld = [
          ...Object.entries(mat.meld || {}).map(([id, x]) => ({ id, ...x })),
          ...Object.values(mat.los || {}),
        ].filter((x) => x.staat === "bijna" || x.staat === "op");
        const open = gemeld
          .filter((x) => !verstuurd[`${x.id}:${x.staat}:${x.t}`])
          .filter((x) => !inStil || x.staat === "op");
        const matUit = open.filter((x) => (push.uit || {})[x.staat === "op" ? "mat-op" : "mat-bijna"]);
        for (const x of matUit) nieuw.push(`${x.id}:${x.staat}:${x.t}`);
        open.splice(0, open.length, ...open.filter((x) => !matUit.includes(x)));
        if (open.length) {
          const titel = open.some((x) => x.staat === "op") ? "📦 Materiaal op!" : "📦 Materiaal bijna op";
          const tekst = open.length === 1
            ? `${naam(open[0].id)} ${open[0].staat === "op" ? "is op" : "bijna op"} – gemeld door ${open[0].wie || "?"}`
            : open.map((x) => `${naam(x.id)}${x.staat === "op" ? " (op!)" : ""}`).join(", ");
          berichten.push({ titel, tekst, tag: "materiaal", url: "./#materiaal", aan: "beheer", soort: open.some((x) => x.staat === "op") ? "mat-op" : "mat-bijna" });
          for (const x of open) nieuw.push(`${x.id}:${x.staat}:${x.t}`);
        }
        // ---- 10.10 berichten (chat): privé, teamchat, mededelingen, @naam, dempen, ingepland, herinnering ----
        const { _rev: _pr, ...pchat } = haal("prive:chat"), ber = { ...(haal("berichten") || {}), ...pchat }, nuMs = Date.now(), cinst = (ber && ber._inst) || {};
        const zoekUid = (naam) => (gebr.find((g) => g.naam === naam) || {}).id || "";
        const adminIds = new Set(gebr.filter((g) => g.rol === "admin").map((g) => g.id));
        const medewerkers = gebr.filter((g) => g.rol !== "admin" && g.actief !== false).map((g) => g.id);
        const msgsVan = (b) => [
          ...(b.tekst ? [{ id: "0", beheer: !!b.vanBeheer, uid: b.vanBeheer ? "" : (b.uid || ""), van: b.vanBeheer ? (b.wie || "Beheerder") : b.van, tekst: b.tekst, t: b.t || 0 }] : []),
          ...Object.entries(b.r || {}).map(([id, r]) => ({ id, ...(r || {}) })),
        ];
        const gedempt = (b, k) => !!(b.demp && b.demp[k]);
        for (const b of Object.values(ber || {})) {
          if (!b || typeof b !== "object" || !b.id) continue;
          const soort = b.type === "team" ? "team" : b.type === "med" ? "med" : "prive";
          if (soort === "team" && cinst.team === false) continue;
          const url = "./#chat-" + encodeURIComponent(b.id), tag = "chat-" + b.id;
          const lijst = msgsVan(b);
          for (const x of lijst) {
            const tm = x.op || x.t || 0, sleutel = `chat:${b.id}:${x.id}`;
            if (x.auto || x.weg || verstuurd[sleutel] || tm > nuMs || nuMs - tm > 12 * 3600e3) continue;
            if (inStil) continue; // na de stille uren alsnog (binnen 12 uur)
            const inhoud = x.tekst ? String(x.tekst) : x.foto ? "📷 Foto" : x.audio ? "🎤 Spraakbericht" : x.peil ? "📊 " + x.peil.vraag : x.link ? "📎 Bijlage" : "";
            const kort = inhoud.length > 120 ? inhoud.slice(0, 117) + "…" : inhoud;
            const afz = x.beheer ? "beheer" : (x.uid || zoekUid(x.van));
            if (soort === "prive") {
              if (x.beheer) {
                const uid = b.uid || zoekUid(b.van);
                if (uid && !gedempt(b, uid)) berichten.push({ titel: "💬 Bericht van de beheerder", tekst: kort, tag, url, aan: "uid:" + uid, soort: "chat-beheer" });
              } else if (!gedempt(b, "beheer")) berichten.push({ titel: `💬 ${x.van || "Medewerker"}`, tekst: kort, tag, url, aan: "beheer", soort: "chat-prive" });
            } else {
              const titel = soort === "med" ? "📢 Mededeling" : `👥 ${x.van || "Teamchat"}`;
              const noem = new Set(x.noem || []);
              for (const u of medewerkers) {
                if (u === afz) continue;
                if (gedempt(b, u) && !noem.has(u)) continue;
                berichten.push({ titel: noem.has(u) ? titel + " – noemt jou" : titel, tekst: kort, tag, url, aan: "uid:" + u, soort: soort === "med" ? "chat-med" : "chat-team" });
              }
              if (!x.beheer && (!gedempt(b, "beheer") || [...noem].some((u) => adminIds.has(u)))) berichten.push({ titel, tekst: kort, tag, url, aan: "beheer", soort: "chat-team" });
            }
            nieuw.push(sleutel);
          }
          // herinnering: melding van een medewerker staat na x uur nog open en is niet beantwoord
          const uren = Number(cinst.herinner ?? 4);
          if (soort === "prive" && uren > 0 && !inStil) {
            const mw = lijst.filter((m) => !m.beheer && !m.auto && !m.weg).sort((a, c) => (a.t || 0) - (c.t || 0));
            const laatste = mw[mw.length - 1];
            if (laatste && !(b.af && b.af.t >= laatste.t) && !(b.arch && b.arch >= laatste.t) && !gedempt(b, "beheer")) {
              const beantwoord = lijst.some((m) => m.beheer && (m.t || 0) > (laatste.t || 0));
              const k = `her:${b.id}:${laatste.id}`, oud = nuMs - (laatste.t || 0);
              if (!beantwoord && !verstuurd[k] && oud > uren * 3600e3 && oud < 48 * 3600e3) {
                berichten.push({ titel: "⏰ Melding staat nog open", tekst: `${laatste.van || "Medewerker"}: ${String(laatste.tekst || "").slice(0, 100)}`, tag: "her-" + b.id, url, aan: "beheer" });
                nieuw.push(k);
              }
            }
          }
        }
        // ---- herinnering levering ----
        const vandaag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date()); // JJJJ-MM-DD
        const minuut = Number(new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", minute: "numeric" }).format(new Date()));
        const dow = new Date(vandaag + "T12:00:00Z").getUTCDay();
        const her = inst.herinnering || { aan: true, uur: 10, min: 0 };
        const versUitz = inst.versUitz || {};
        const versVandaag = vandaag in versUitz ? !!versUitz[vandaag] : (inst.versDagen || [1, 2, 3, 4, 5, 6]).includes(dow);
        const heeftVers = (inst.soorten || []).some((x) => x.type === "vers" && String(x.naam || "").trim());
        if (her.aan !== false && heeftVers && versVandaag && uur * 60 + minuut >= (her.uur ?? 10) * 60 + (her.min || 0) && uur < 20 && !verstuurd[`lev:${vandaag}`]) {
          const { data: dag } = await metW(sb.from("app_data").select("waarde")).eq("sleutel", "dag:" + vandaag).maybeSingle();
          if (!(dag && dag.waarde && dag.waarde.levering)) {
            berichten.push({ titel: "🥖 Levering nog invullen", tekst: "De levering van vandaag is nog niet ingevuld. Scan de pakbon en tel de levering.", tag: "levering", url: "./#levering", aan: "levering" });
            nieuw.push(`lev:${vandaag}`);
          }
        }
        // ---- weekoverzicht op maandag 9:00 ----
        if (dow === 1 && uur >= 9 && uur < 21 && !verstuurd[`week:${vandaag}`]) {
          berichten.push({ titel: "📊 Weekoverzicht", tekst: "Derving, verschillen met de bakker en bestel-advies van vorige week staan klaar.", tag: "week", url: "./#weekoverzicht", aan: "beheer" });
          nieuw.push(`week:${vandaag}`);
        }
        // ---- 10.17 hulpjes ----
        const plusD = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
        const dmj = (d) => String(d || "").split("-").reverse().join("-");
        const eur = (c) => "€ " + (Math.round(c) / 100).toFixed(2).replace(".", ",");
        const amsDag = (t) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date(t));
        const amsTijd = (t) => new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(new Date(t));
        const amsMs = (d, hm) => {
          const [y, mo, dd] = d.split("-").map(Number), [h, mi] = String(hm).split(":").map(Number), g = Date.UTC(y, mo - 1, dd, h, mi);
          const off = Date.parse(new Date(g).toLocaleString("en-US", { timeZone: "Europe/Amsterdam" })) - Date.parse(new Date(g).toLocaleString("en-US", { timeZone: "UTC" }));
          return g - off;
        };
        // ---- 10.17 te betalen ----
        const bet = haal("prive:betalen"), binst = bet.inst || {};
        if (binst.push !== false && uur >= 8 && uur < 21) {
          const incK = (x) => (x.inc && x.inc.aan !== false ? Number(x.inc.kosten) || 0 : 0);
          const rest = (x) => Math.max(0, (Number(x.tot) || 0) + incK(x) - Object.values(x.bet || {}).reduce((t, p) => t + (Number(p && p.b) || 0), 0));
          const open = Object.values(bet.f || {}).filter((x) => x && typeof x === "object" && !x.betaald && rest(x) > 0);
          const tekstVan = (l) => l.length === 1 ? `${l[0].lev || "?"} ${l[0].nr || ""} · ${eur(rest(l[0]))}` : `${l.length} facturen · ${eur(l.reduce((t, x) => t + rest(x), 0))}`;
          const voor = Number(binst.voor ?? 3), doel = plusD(vandaag, voor);
          const binnen = voor > 0 ? open.filter((x) => x.verval === doel) : [];
          if (binnen.length && !verstuurd[`tb-voor:${vandaag}`]) {
            berichten.push({ titel: `💶 Vervalt over ${voor} ${voor === 1 ? "dag" : "dagen"}`, tekst: `${tekstVan(binnen)} · vervaldatum ${dmj(doel)}`, tag: "tb-voor", url: "./#tebetalen", aan: "beheer" });
            nieuw.push(`tb-voor:${vandaag}`);
          }
          const nu0 = open.filter((x) => x.verval === vandaag);
          if (nu0.length && !verstuurd[`tb-dag:${vandaag}`]) {
            berichten.push({ titel: "💶 Vervalt vandaag", tekst: tekstVan(nu0), tag: "tb-dag", url: "./#tebetalen", aan: "beheer" });
            nieuw.push(`tb-dag:${vandaag}`);
          }
          if (dow === 1 && !verstuurd[`tb-week:${vandaag}`]) {
            const eind = plusD(vandaag, 6), wk = open.filter((x) => (x.plan || x.verval) && (x.plan || x.verval) <= eind), laat = wk.filter((x) => (x.plan || x.verval) < vandaag);
            if (wk.length) {
              berichten.push({ titel: "💶 Deze week te betalen", tekst: `${wk.length} ${wk.length === 1 ? "factuur" : "facturen"} · ${eur(wk.reduce((t, x) => t + rest(x), 0))}${laat.length ? ` (waarvan ${laat.length} te laat)` : ""}`, tag: "tb-week", url: "./#tebetalen", aan: "beheer" });
              nieuw.push(`tb-week:${vandaag}`);
            }
          }
        }
        // ---- 10.17 vergeten uit te klokken ----
        const uren = haal("uren"), rooster = Object.values(uren.rooster || {}).filter((r) => r && r.uid && r.d && r.van && r.tot);
        const urenNaam = (uid) => String(uid).startsWith("n_") ? (((uren.namen || {})[String(uid).slice(2)] || {}).naam || "?") : ((gebr.find((g) => g.id === uid) || {}).naam || "?");
        for (const [uid, ds] of Object.entries(uren.d || {})) {
          for (const x of Object.values(ds || {})) {
            if (!x || typeof x !== "object" || !x.in || x.uit) continue;
            if (nuMs - x.in > 3 * 864e5) continue;
            const d = amsDag(x.in), r = rooster.filter((y) => y.uid === uid && y.d === d).sort((a, c) => String(c.tot).localeCompare(String(a.tot)))[0];
            let eind = x.in + 10 * 3600e3;
            if (r) { eind = amsMs(r.d, r.tot); if (eind <= amsMs(r.d, r.van)) eind += 864e5; }
            const extern = String(uid).startsWith("n_");
            if (!extern && nuMs > eind + 30 * 60e3 && !verstuurd[`uit-mw:${x.id}`]) {
              berichten.push({ titel: "⏰ Vergeten uit te klokken?", tekst: `Je bent sinds ${amsTijd(x.in)} ingeklokt${r ? ` (dienst tot ${r.tot})` : ""}. Klok uit in de app.`, tag: "uit-" + x.id, url: "./#uren", aan: "uid:" + uid });
              nieuw.push(`uit-mw:${x.id}`);
            }
            if (nuMs > eind + 90 * 60e3 && !inStil && !verstuurd[`uit-bh:${x.id}`]) {
              berichten.push({ titel: `⏰ ${urenNaam(uid)} nog ingeklokt`, tekst: `Sinds ${amsTijd(x.in)}${r ? ` · dienst tot ${r.tot}` : ""}. Vergeten uit te klokken?`, tag: "uitb-" + x.id, url: "./#uren", aan: "beheer" });
              nieuw.push(`uit-bh:${x.id}`);
            }
          }
        }
        // ---- 10.17 checklist niet af ----
        const cl = haal("checklists");
        for (const l of Object.values(cl.lijsten || {})) {
          if (!l || typeof l !== "object" || l.weg || !l.tijd) continue;
          const [ch, cm] = String(l.tijd).split(":").map(Number);
          if (!(uur * 60 + minuut >= ch * 60 + cm) || uur >= 23) continue;
          const taken = (l.taken || []).filter((t) => t && t.id), af = ((cl.dag || {})[vandaag] || {})[l.id] || {};
          const mis = taken.filter((t) => !af[t.id]);
          if (taken.length && mis.length && !verstuurd[`cl:${l.id}:${vandaag}`]) {
            berichten.push({ titel: `✅ ${l.naam || "Checklist"} nog niet af`, tekst: `${taken.length - mis.length} van ${taken.length} gedaan · nog: ${mis.slice(0, 3).map((t) => t.t).join(", ")}${mis.length > 3 ? " …" : ""}`, tag: "cl-" + l.id, url: "./#checklists", aan: "beheer" });
            nieuw.push(`cl:${l.id}:${vandaag}`);
          }
        }
      }

      // 11.02: nieuwe Versunie-facturen (workflow vu-mail → bucket retour vu/lijst.json), alleen BROOD_WINKEL, naar de beheerder; de app controleert de bonnen bij openen
      const VW = Deno.env.get("BROOD_WINKEL") || "";
      if (!body.test && body.soort !== "update" && VW && winkel.id === VW) {
        try {
          const { data } = await sb.storage.from("retour").download("vu/lijst.json"), n = data ? (JSON.parse(await data.text()).f || []).length : 0;
          const ks = Object.keys(verstuurd).filter((k) => k.startsWith("vun:")), oud = ks.length ? Math.max(...ks.map((k) => +k.slice(4))) : -1;
          if (n > 0 && n !== oud) { if (oud >= 0 && n > oud) berichten.push({ titel: "🧾 Versunie", tekst: `${n - oud} ${n - oud === 1 ? "nieuwe factuur" : "nieuwe facturen"} binnen · tik om de retourbonnen te controleren`, tag: "vu", url: "./#vuretour", aan: "beheer", soort: "vu" }); nieuw.push("vun:" + n); }
          else if (n > 0 && Date.now() - verstuurd["vun:" + n] > 7 * 864e5) nieuw.push("vun:" + n); // vasthouden: oude sleutels verdwijnen na 14 dagen
        } catch (_) { /* nog geen lijst */ }
      }
      // 10.107/10.125: statiegeld-automaat: bak (BiB) 80% en 95% vol, storing en offline, alleen BROOD_WINKEL, alleen lezen bij Popitin (TB_SLEUTEL). Opnieuw na legen (< 50%).
      const TBK = Deno.env.get("TB_SLEUTEL"), VASTW = Deno.env.get("BROOD_WINKEL") || "";
      /* 11.68: niet twee rondes tegelijk (gaf dubbele meldingen): rij rvmlock alleen bijwerken als de vorige > 90 s oud is */
      const rvLock = async () => { const nu = Date.now(), w = winkel.id, f = (q) => (w ? q.eq("winkel", w) : q); const { data, error: e1 } = await f(sb.from("app_data").update({ waarde: { t: nu } }).eq("sleutel", "rvmlock").lt("waarde->>t", String(nu - 9e4))).select("sleutel"); if (e1 || (data && data.length)) return true; /* fout = gewoon doorgaan, nooit meldingen kwijt */ const { data: d2 } = await f(sb.from("app_data").select("sleutel").eq("sleutel", "rvmlock")); if (d2 && d2.length) return false; const { error } = await sb.from("app_data").insert(w ? { winkel: w, sleutel: "rvmlock", waarde: { t: nu } } : { sleutel: "rvmlock", waarde: { t: nu } }); return !error; };
      if (TBK && !body.test && body.soort !== "update" && (!VASTW || winkel.id === VASTW) && await rvLock()) {
        try {
          const tb = async (p) => { const r = await fetch("https://dashboard.popitin.nl" + p, { method: "GET", headers: { "X-Authorization": "ApiKey " + TBK.trim() }, redirect: "manual" }); if (!r.ok) throw new Error("popitin " + r.status); return await r.json(); };
          const pl = plKies(await plVerrijk(((await tb("/api/user/entityViews?type=popitin-placement-history&pageSize=100&page=0&sortProperty=createdTime&sortOrder=DESC")).data || []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x?.id?.id || ""))), tb));
          if (pl) {
            const L = (await tb("/api/plugins/telemetry/ENTITY_VIEW/" + pl.id.id + "/values/timeseries")) || {};
            const k = Object.keys(L).find((x) => !/^kpi_|master_change|_live_faults$/i.test(x.replace(/^popitin_placement_[0-9a-f]+_?/i, "")) && /^live_fill$|bib|vul/i.test(x.replace(/^popitin_placement_[0-9a-f]+_?/i, ""))), v = k ? parseFloat(L[k]?.[0]?.value) : NaN;
            const RM = (haal("rvlog") || {}).m || {}, gn = (x, d, a, b) => { const y = Number(x); return y >= a && y <= b ? y : d; }, B1 = gn(RM.b1, 80, 30, 99), B2 = Math.max(B1, gn(RM.b2, 95, 30, 100)); // 11.37: drempels uit Statiegeld › Meldingen instellen
            if (!isNaN(v)) {
              if (v >= 80 && !verstuurd.rvmh) nieuw.push("rvmh"); // 11.32: legen = van ≥80% naar ≤10% → moment in rvarchief.lg (app telt stuks vanaf dan)
              else if (v <= 10 && verstuurd.rvmh) { delete verstuurd.rvmh; nieuw.push("rvm-geleegd"); const AR = haal("rvarchief"); AR.lg = [...(Array.isArray(AR.lg) ? AR.lg : []), { ts: Date.now() }].slice(-60); AR._rev = (Number(AR._rev) || 0) + 1;
                await sb.from("app_data").upsert(winkel.id ? { winkel: winkel.id, sleutel: "rvarchief", waarde: AR } : { sleutel: "rvarchief", waarde: AR }, { onConflict: winkel.id ? "winkel,sleutel" : "sleutel" }); }
              if (v < Math.min(50, B1 - 10) && (verstuurd.rvm80 || verstuurd.rvm95)) { delete verstuurd.rvm80; delete verstuurd.rvm95; nieuw.push("rvm-leeg"); }
              const m = (t) => berichten.push({ titel: "♻️ Statiegeld-automaat", tekst: t, tag: "rvm-bak", url: "./#rvm", aan: "rvm", soort: "rvm-bak" });
              if (v >= B2 && !verstuurd.rvm95) { m(`Bak is ${Math.round(v)}% vol – bijna helemaal vol, nu legen`); nieuw.push("rvm95", "rvm80"); }
              else if (v >= B1 && !verstuurd.rvm80) { m(`Bak is ${Math.round(v)}% vol – plan het legen`); nieuw.push("rvm80"); }
            }
            { const kb = Object.keys(L).find((x) => /^live_battery$/i.test(x.replace(/^popitin_placement_[0-9a-f]+_?/i, ""))), b = kb ? parseFloat(L[kb]?.[0]?.value) : NaN; // 11.30: batterij opladen
              if (!isNaN(b)) { if (b <= gn(RM.bat, 20, 5, 90) && !verstuurd.rvmbat) { berichten.push({ titel: "♻️ Statiegeld-automaat", tekst: `🔋 Batterij van de automaat is ${Math.round(b)}% – sluit de lader aan`, tag: "rvm-bat", url: "./#rvm", aan: "rvm", soort: "rvm-storing" }); nieuw.push("rvmbat"); } else if (b >= Math.max(50, gn(RM.bat, 20, 5, 90) + 10) && verstuurd.rvmbat) { delete verstuurd.rvmbat; nieuw.push("rvm-bat-ok"); } } }
            // 10.125: storing (live_faults) en offline (geen heartbeat > 30 min): één keer melden, en melden als het weer goed is
            const ms = (t, x) => berichten.push({ titel: "♻️ Statiegeld-automaat", tekst: t, tag: "rvm-" + x, url: "./#rvm", aan: "rvm", soort: "rvm-storing" });
            const rvOps = (() => { const b = ((haal("rvlog") || {}).b || [])[0], k = Object.keys(L).find((x) => /_live_heartbeat$/.test(x)), h = k ? Number(L[k]?.[0]?.value) || Number(L[k]?.[0]?.ts) : 0; const od = ((haal("rvlog") || {}).od || []).slice(-5).map(Number).filter((x) => x > 0), g = Math.min(30, Math.max(15, Math.ceil(Math.max(0, ...od)) + 2)); return !!(b && b.o === "herstart" && b.ok && Date.now() - b.t < g * 6e4 && !(h > b.t + 6e4)); })(); /* 11.95/11.96: grens = max(15, langste opstart + 2) */
            const fk = Object.keys(L).find((x) => /_live_faults$/.test(x)), code = fk ? String(L[fk]?.[0]?.value ?? "").toUpperCase().split(/[^A-Z0-9_-]+/).filter((c) => c && c !== "PS01").join(",").slice(0, 40) : null; /* 11.97: PS01 = deur open, geen storing */
            const cs = code ? code.toUpperCase().split(/[^A-Z0-9_-]+/).filter(Boolean) : [], cm = (c) => (RM.c || {})[c] || {}, mc = cs.filter((c) => !cm(c).uit), wacht0 = Math.max(0, ...mc.map((c) => cm(c).w != null && cm(c).w !== "" ? Number(cm(c).w) || 0 : gn(RM.sw, 2, 0, 30))) * 6e4; /* 11.68: standaard 2 min wachten */
            /* 11.62: wie lost het op – handmatig (RM.c[c].wie) of automatisch zoals in de app; alleen klant-codes = pas melden na RM.kt min */
            const dur = {}; { const D0 = (haal("rvarchief") || {}).d || {}; for (const dg in D0) for (const x of D0[dg].f || []) for (const c of String(x[0] || "").toUpperCase().split(/[^A-Z0-9_-]+/).filter(Boolean)) (dur[c] = dur[c] || []).push(Number(x[2]) || 0); }
            const ADV = (haal("rvlog") || {}).adv || {}, wie = (c) => /^[kdhmp]$/.test(cm(c).wie || "") ? cm(c).wie : /^[kdhmp]$/.test(ADV[c] || "") ? ADV[c] : ["IL01", "IS03", "IW05", "IX01"].includes(c) ? "h" : /^(IB|PM)/.test(c) ? "m" : (dur[c] || []).length >= 3 ? ((d) => d[Math.floor(d.length / 2)] <= 2 ? "k" : "d")([...dur[c]].sort((a, b) => a - b)) : /^I/.test(c) ? "k" : "d"; /* 11.97: stappen k/d/h/m/p, advies van de app in rvlog.adv */
            const hst = ((haal("rvlog") || {}).b || []).find((x) => x.o === "herstart" && x.ok), terug = (cd) => !!(hst && Date.now() - hst.t < 36e5 && (verstuurd["rvm0:" + cd] || Date.now()) > hst.t + 6e4), stap = (cd) => terug(cd) ? "p" : cd.split(/[^A-Z0-9_-]+/).filter(Boolean).map(wie).sort((a, b) => "kdhmp".indexOf(b) - "kdhmp".indexOf(a))[0] || "k";
            const klant = mc.length > 0 && mc.every((c) => wie(c) === "k"), wacht = klant ? Math.max(wacht0, gn(RM.kt, 5, 1, 30) * 6e4) : wacht0; // 11.37: per code aan/uit en pas melden na
            { const CD = { ...haal("rvcodes") }, cc = (s) => String(s || "").toUpperCase().split(/[^A-Z0-9_-]+/).filter((c) => /^[A-Z0-9_-]{2,12}$/.test(c)), tel = (c, t) => { const o = CD[c] = { ...(CD[c] || { n: 0, ts: 0 }) }; o.n++; o.ts = Math.max(o.ts || 0, t); }; let ch = 0; // 11.51: codelijst vult zichzelf (rvcodes {CODE:{n,ts}})
              if (!CD._v) { const D = (haal("rvarchief") || {}).d || {}; for (const dg in D) for (const x of D[dg].f || []) for (const c of cc(x[0])) tel(c, Date.parse(dg + "T12:00:00Z")); CD._v = 1; ch = 1; }
              if (code && !verstuurd["rvmf:" + code] && !verstuurd["rvm0:" + code]) { for (const c of cc(code)) tel(c, Date.now()); ch = 1; }
              if (ch) { CD._rev = (Number(CD._rev) || 0) + 1; } if (ch) await sb.from("app_data").upsert(winkel.id ? { winkel: winkel.id, sleutel: "rvcodes", waarde: CD } : { sleutel: "rvcodes", waarde: CD }, { onConflict: winkel.id ? "winkel,sleutel" : "sleutel" }); }
            if (code && !verstuurd["rvmf:" + code] && !verstuurd["rvm0:" + code]) nieuw.push("rvm0:" + code);
            if (code && !verstuurd["rvmf:" + code] && !mc.length) nieuw.push("rvmf:" + code, "rvmq:" + code);
            else if (code && !verstuurd["rvmf:" + code] && (rvOps || Date.now() - (verstuurd["rvm0:" + code] || Date.now()) < wacht)) { /* nog even wachten; 11.95: of automaat start op na herstart */ }
            else if (code) { if (!verstuurd["rvmf:" + code]) { const C = (haal("rvlog") || {}).c?.[code.toUpperCase()] || {}; berichten.push({ titel: "♻️ Statiegeld-automaat", tekst: (klant ? `🙋 Storing ${code} staat al ${Math.round((Date.now() - (verstuurd["rvm0:" + code] || Date.now())) / 6e4)} min – de klant krijgt het niet opgelost, kijk even${C.t ? " – " + C.t : ""}` : `⚠️ Storing ${code}${/^IS/i.test(code) ? " (scanner)" : /^IW/i.test(code) ? " (weging)" : /^I/i.test(code) ? " (inworp)" : /^P/i.test(code) ? " (pers)" : ""}${C.t ? " – " + C.t : ""}${(() => { const s = stap(code.toUpperCase()); return s === "p" ? (terug(code.toUpperCase()) ? " · kwam terug na herstart: bel Popitin" : " · niet zelf oplossen: bel Popitin") : C.w ? " · Wat te doen: " + C.w : s === "h" ? " · herstart de automaat via de app" : s === "d" ? " · deur open en dicht doen" : s === "m" ? " · medewerker nodig" : " · zelf oplossen"; })()} · tik voor foto van het scherm`).slice(0, 230), tag: "rvm-storing", url: "./#rvmeld:" + encodeURIComponent(code), aan: "rvm", soort: "rvm-storing" }); nieuw.push("rvmf:" + code); } }
            if (code !== null) { const oud = Object.keys(verstuurd).filter((x) => /^rvm[f0q]:/.test(x) && x.slice(5) !== code); if (oud.length) { const ok = oud.filter((x) => x.startsWith("rvmf:") && !verstuurd["rvmq:" + x.slice(5)]).map((x) => x.slice(5)).filter((c) => c.split(/[^A-Z0-9_-]+/i).some((y) => cm(y.toUpperCase()).ok !== false && !cm(y.toUpperCase()).uit)); const okm = gn(RM.okm, 10, 0, 240) * 6e4, ok2 = RM.ok === 0 ? [] : ok.filter((c) => Date.now() - (verstuurd["rvm0:" + c] || Date.now()) >= okm), dmin = Math.round(Math.max(...ok2.map((c) => Date.now() - (verstuurd["rvm0:" + c] || Date.now()))) / 6e4); for (const x of oud) delete verstuurd[x]; if (ok2.length) ms(`✅ Storing ${ok2.join(", ")} opgelost na ${dmin} min`, "storing"); /* 11.68: alleen na lange storing, uit te zetten */ nieuw.push("rvm-ok"); } }
            const hk = Object.keys(L).find((x) => /_live_heartbeat$/.test(x)), hb = hk ? Number(L[hk]?.[0]?.value) || Number(L[hk]?.[0]?.ts) : 0;
            if (hb) { const weg = Date.now() - hb > gn(RM.off, 30, 10, 240) * 6e4;
              if (weg && !verstuurd.rvmoff) { ms(`📴 Geen signaal sinds ${new Date(hb).toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" })} – staat de automaat aan en heeft hij bereik?`, "offline"); nieuw.push("rvmoff"); }
              else if (!weg && verstuurd.rvmoff) { delete verstuurd.rvmoff; ms("✅ Weer online", "offline"); nieuw.push("rvm-on"); } }
            { const RL = haal("rvlog") || {}, nu = Date.now(), dg = rvDag(nu), u = rvUur(nu), n = Array.isArray(RL.ds) && RL.ds.length ? RL.ds.length : 4, D = (RL.d || {})[dg] || {}; // 11.17: dagstart om 10:00 nog niet af (optie)
              if (RL.o?.ds && rvOpen(RM, nu) && Object.keys(D).length < n && !verstuurd["rvds:" + dg]) { berichten.push({ titel: "♻️ Statiegeld-automaat", tekst: `☀️ De dagstart bij de automaat is nog niet afgevinkt (${Object.keys(D).length}/${n})`, tag: "rvm-ds", url: "./#rvm", aan: "rvm", soort: "rvm-slim" }); nieuw.push("rvds:" + dg); } }
            await rvmExtra({ sb, tb, pl, L, hb, verstuurd, nieuw, berichten, winkel, archief: haal("rvarchief"), RM, gn });
          }
        } catch (e) { console.log("rvm controle mislukt", String(e?.message || e)); }
      }

      let n = 0;
      const dood = new Set();
      const uitB = push.uit || {}, profs = haal("profielen");
      const soortVan = (tag) => { const t = String(tag || ""); return t.startsWith("her-") ? "chat-her" : t === "levering" ? "levering" : t === "week" ? "week" : t.startsWith("tb-") ? t : t.startsWith("uitb-") ? "uit-bh" : t.startsWith("uit-") ? "uitklok" : t.startsWith("cl-") ? "checklist" : ""; };
      const magNaar = (t, soort) => { if (!soort) return true; if (toestellen.includes(t)) return !uitB[soort]; return !(((profs[t.uid] || {}).pushUit) || {})[soort]; }; // aanmeldingen die niet meer bestaan (app verwijderd, nieuwe telefoon)
      teMelden += berichten.length;
      for (const b of berichten) {
        const wil = (uid) => !!(profs[uid] || {}).updates;
        const isBh = (uid) => gebr.some((g) => g.id === uid && g.rol === "admin"); // 10.71: updatemelding alleen naar beheerders
        const doel = b.aan === "upd" ? [...(gebr.some((g) => g.rol === "admin" && wil(g.id)) ? toestellen : []), ...(team.subs || []).filter((t) => isBh(t.uid) && wil(t.uid))]
          : b.aan === "levering" ? [...toestellen, ...teamToestellen]
          : String(b.aan).startsWith("uid:") ? (team.subs || []).filter((t) => t.uid === String(b.aan).slice(4))
          : b.aan === "rvm" ? [...toestellen, ...(team.subs || []).filter((t) => gebr.some((g) => g.id === t.uid && (g.rol === "admin" || (g.actief !== false && !!(g.rechten || {}).rvm && (b.soort !== "rvm-bak" || !(haal("rvlog") || {}).o?.rooster || rvWerkt(haal("uren"), t.uid))))))] // 10.128: ook medewerkers met recht Statiegeld; 11.17: bak legen evt. alleen naar wie volgens het rooster werkt
          : toestellen;
        const gezien = new Set(), srt = b.soort || soortVan(b.tag);
        for (const t of doel) {
          if (gezien.has(t.endpoint)) continue; gezien.add(t.endpoint);
          if (!body.test && !magNaar(t, srt)) continue;
          try { await webpush.sendNotification({ endpoint: t.endpoint, keys: t.keys }, JSON.stringify({ titel: winkel.meer ? `${b.titel} – ${winkel.naam}` : b.titel, tekst: b.tekst, tag: b.tag, url: b.url }), { TTL: 3600 }); n++; }
          catch (e) { mis++; console.log("push mislukt", e?.statusCode || e); if (e?.statusCode === 404 || e?.statusCode === 410) dood.add(t.endpoint); }
        }
      }
      if (dood.size) {
        const ruim = async (sleutel, rij) => {
          if (!(rij.subs || []).some((x) => dood.has(x.endpoint))) return;
          const w = { ...rij, subs: rij.subs.filter((x) => !dood.has(x.endpoint)), _rev: (Number(rij._rev) || 0) + 1 };
          await metW(sb.from("app_data").update({ waarde: w, bijgewerkt: new Date().toISOString() })).eq("sleutel", sleutel);
        };
        await ruim("prive:push", push); await ruim("pushteam", team);
        console.log("opgeruimd:", dood.size);
      }
      if (nieuw.length) {
        const nu = Date.now();
        for (const k of nieuw) verstuurd[k] = nu;
        for (const [k, t] of Object.entries(verstuurd)) if (nu - t > 14 * 864e5) delete verstuurd[k];
        await sb.from("app_data").upsert(winkel.id ? { winkel: winkel.id, sleutel: "prive:pushlog", waarde: { verstuurd } } : { sleutel: "prive:pushlog", waarde: { verstuurd } }, { onConflict: winkel.id ? "winkel,sleutel" : "sleutel" });
      }
      return n;
    }
  } catch (e) {
    console.log("stuur-push fout", e);
    return antwoord({ ok: false, fout: "er ging iets mis" }, 500);
  }
});
  // 10.74: melding van Besteladvies (deel Bestellen) doorsturen naar de Winkelapp-toestellen van die personen. Alleen met geheim BA_SLEUTEL (in beide projecten).
  async function vanBesteladvies(sb, req, body) {
    const sl = Deno.env.get("BA_SLEUTEL") || "", h = String(req.headers.get("x-ba-sleutel") || "");
    let d = sl.length ^ h.length; for (let i = 0; i < sl.length; i++) d |= sl.charCodeAt(i) ^ (h.charCodeAt(i) || 0);
    if (!sl || d) return { ok: false, fout: "geen toegang" };
    const w = String(body.w || ""), bw = Deno.env.get("BROOD_WINKEL") || "", uids = (Array.isArray(body.uids) ? body.uids : []).map(String).slice(0, 50), b = body.bericht || {};
    if (!/^[\w-]{1,64}$/.test(w) || (bw && w !== bw) || !uids.length) return { ok: false, fout: "onbekend" };
    const { data: rijen } = await sb.from("app_data").select("sleutel,waarde").eq("winkel", w).in("sleutel", ["prive:push", "pushteam", "beheer:gebruikers"]);
    const haal = (k) => ((rijen || []).find((r) => r.sleutel === k) || {}).waarde || {};
    const gebr = haal("beheer:gebruikers").lijst || [], bh = uids.some((u) => gebr.some((g) => g.id === u && g.rol === "admin"));
    const doel = [...(bh ? haal("prive:push").subs || [] : []), ...(haal("pushteam").subs || []).filter((t) => uids.includes(t.uid))], gezien = new Set();
    const tekst = { titel: String(b.titel || "Bestellen").slice(0, 80), tekst: String(b.tekst || "").slice(0, 300), tag: "ba-" + String(b.tag || "").slice(0, 40), url: b.tag === "tht" ? "./?deel=tht" : "./?deel=bestellen" };
    let n = 0;
    for (const t of doel) { if (!t || !t.endpoint || gezien.has(t.endpoint)) continue; gezien.add(t.endpoint);
      try { await webpush.sendNotification({ endpoint: t.endpoint, keys: t.keys }, JSON.stringify(tekst), { TTL: 3600 }); n++; } catch (e) { console.log("ba push mislukt", e?.statusCode || e); } }
    return { ok: true, verstuurd: n };
  }
}

// 10.128: statiegeld – dagarchief (app_data rvarchief, per dag: klanten, stuks per soort/uur, bedragen, storingen), dagrapport 22:00, weekrapport maandag, open saldo en stil (op proef)
const AMS = "Europe/Amsterdam", rvDag = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: AMS }), rvUur = (t) => Number(new Date(t).toLocaleString("en-GB", { timeZone: AMS, hour: "2-digit", hourCycle: "h23" }));
const rvWerkt = (uren, uid) => { const n = Date.now(), d = rvDag(n), hm = new Date(n).toLocaleTimeString("en-GB", { timeZone: AMS, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); return Object.values((uren || {}).rooster || {}).some((r) => r && r.uid === uid && r.d === d && String(r.van) <= hm && String(r.tot) >= hm); };
const rvWd = (t) => new Date(t).toLocaleDateString("en-GB", { timeZone: AMS, weekday: "short" });
// 10.136: ook offline (gaten in hartslag > 30 min: o [[startminuut, min]], omin), stil door volle bak (bin, min) en geweigerd (rej) per dag; f = [code, uur, min, startminuut]
const rvOpen = (RM, t) => { const o = ((RM || {}).ot || {})[new Date(rvDag(t) + "T12:00:00Z").getUTCDay()] || [], g = (x, d) => { const y = Number(x); return x != null && y >= 0 && y <= 24 ? y : d; }, h = rvMin(t) / 60; return !o[2] && h >= g(o[0], 8) && h < g(o[1], 19); }; // 11.38: openingstijden per dag (rvlog.m.ot)
const rvMin = (t) => rvUur(t) * 60 + new Date(t).getUTCMinutes();
const rvOpenMs = (RM, a, b) => { let m = 0; for (let t = Math.max(a, b - 14 * 864e5); t < b; t += 3e5) if (rvOpen(RM, t)) m += Math.min(3e5, b - t); return m; }; /* 11.56: alleen open tijd tellen */
function rvKpiDag(serie) { const D = {}, g = {}; for (const x of serie.sort((a, b) => a.ts - b.ts)) (g[rvDag(x.ts)] ||= []).push(Number(x.value) || 0); let vorig = null;
  for (const k of Object.keys(g).sort()) { const v = g[k], mn = Math.min(...v), mx = Math.max(...v); D[k] = Math.max(0, vorig != null && vorig <= mn ? mx - vorig : vorig == null ? mx - mn : mx); vorig = v[v.length - 1]; } return D; }
function rvTel(ev, fl, hart = [], bin = [], rej = []) { // ev: [{ts,value}] gebeurtenissen, fl: [{ts,value}] storingscodes (oud → nieuw) → { dag: totalen }
  const D = {}, d = (t) => D[typeof t === "string" ? t : rvDag(t)] ||= { k: 0, n: { b: 0, s: 0, g: 0 }, eur: 0, uit: 0, mis: 0, u: Array(24).fill(0), f: [], stmin: 0, o: [], omin: 0, bin: 0, rej: 0, sd: 0, si: 0, sn: 0, h: { b: Array(24).fill(0), s: Array(24).fill(0), g: Array(24).fill(0) } };
  let ses = null; // 11.16: klantsessie = eerste inworp tot uitbetaling (sd seconden, si stuks, sn klanten); h = stuks per soort per uur
  for (const x of ev) { let o; try { o = JSON.parse(x.value); } catch (_) { continue; } const t = Number(x.ts), r = d(t), c = Number(o?.value_cents) || 0;
    if (o?.kind === "credit") { const s = o.type === "can" ? "b" : o.type === "small" ? "s" : o.type === "large" ? "g" : null; if (s) { r.n[s]++; r.h[s][rvUur(t)]++; } r.eur += c; r.u[rvUur(t)]++; if (!ses || t - ses.l > 6e5) ses = { s: t, n: 0 }; ses.n++; ses.l = t; }
    else if (/payment/.test(String(o?.kind))) { if (/success/.test(String(o.status))) { r.k++; r.uit += c; if (ses && t - ses.l < 6e5) { r.sd += Math.min(1200, Math.max(1, (t - ses.s) / 1000)); r.si += ses.n; r.sn++; } ses = null; } else { ses = null; r.mis++; (r.m ||= []).push([rvMin(t), c, String(o.status || o.reason || o.error || "").slice(0, 40)]); } } }
  let open = null; for (const x of fl) { const c = String(x.value || "").trim().toUpperCase(), t = Number(x.ts); if (open && c === open.c) continue;
    if (open) { const m = Math.max(0, Math.round((t - open.t) / 6e4)), r = d(open.t); r.f.push([open.c, rvUur(open.t), m, rvMin(open.t)]); r.stmin += m; open = null; } if (c) open = { c, t }; }
  const H = hart.map((x) => Number(x.ts)).sort((a, b) => a - b); for (let i = 1; i < H.length; i++) { const gat = H[i] - H[i - 1] - 3e5; if (gat > 30 * 6e4) { const r = d(H[i - 1] + 3e5), m = Math.round(gat / 6e4); r.o.push([rvMin(H[i - 1] + 3e5), m]); r.omin += m; } }
  for (const [k, v] of Object.entries(rvKpiDag(bin))) d(k).bin = Math.round(v); for (const [k, v] of Object.entries(rvKpiDag(rej))) d(k).rej = Math.round(v);
  return D; }
async function rvmExtra({ sb, tb, pl, L, hb, verstuurd, nieuw, berichten, winkel, archief, RM = {}, gn = (x, d) => d }) {
  const nu = Date.now(), vandaag = rvDag(nu), uur = rvUur(nu), eur = (c) => "€ " + (c / 100).toFixed(2).replace(".", ","), dag0 = (dg) => { const t = Date.parse(dg + "T12:00:00Z"); return t - 12 * 36e5 - (rvUur(t) - 12) * 36e5; };
  const r = (t, tag, soort, url = "./#rvm") => berichten.push({ titel: "♻️ Statiegeld-automaat", tekst: t, tag, url, aan: "beheer", soort });
  // open saldo: geld staat open zonder afrekening (> 15 min na de laatste inworp)
  const ek = Object.keys(L).find((x) => /^popitin_placement_[0-9a-f]+$/i.test(x)), last = ek ? Number(L[ek]?.[0]?.ts) || 0 : 0, ck = Object.keys(L).find((x) => /_live_credit_cents$/.test(x)), open = ck ? Number(L[ck]?.[0]?.value) || 0 : 0, online = hb && nu - hb < 30 * 6e4;
  if (open > 0 && last && nu - last > gn(RM.open, 15, 5, 240) * 6e4 && !verstuurd["rvq:" + last]) { r(`💶 ${eur(open)} staat al ${Math.round((nu - last) / 6e4)} min open zonder afrekening – is er een klant vastgelopen?`, "rvm-slim", "rvm-slim"); nieuw.push("rvq:" + last); }
  const stilMs = online && last && rvOpen(RM, nu) ? rvOpenMs(RM, last, nu) : 0;
  if (stilMs > gn(RM.stil, 3, 1, 9) * 36e5 && !verstuurd["rvstil:" + last]) { r(`🤫 Al ${Math.round(stilMs / 36e5)} uur (open tijd) geen inworp – werkt de inname nog?`, "rvm-slim", "rvm-slim"); nieuw.push("rvstil:" + last); }
  /* 11.60: zwak signaal (live_network) langer dan RM.sigm minuten → één melding; weer goed = opnieuw klaar */
  { const nk = Object.keys(L).find((x) => /_live_network$/.test(x)), nv = nk ? Number(L[nk]?.[0]?.value) : NaN;
    if (online && !isNaN(nv) && nv < gn(RM.sig, 20, 5, 60)) { if (!verstuurd.rvsigb) nieuw.push("rvsigb"); else if (nu - verstuurd.rvsigb > gn(RM.sigm, 30, 10, 240) * 6e4 && !verstuurd.rvsig) { r(`📶 Signaal van de automaat is al ${Math.round((nu - verstuurd.rvsigb) / 6e4)} min zwak (${Math.round(nv)}%) – valt hij straks weg?`, "rvm-slim", "rvm-slim"); nieuw.push("rvsig"); } }
    else if (!isNaN(nv) && nv >= gn(RM.sig, 20, 5, 60) + 5 && verstuurd.rvsigb) { delete verstuurd.rvsigb; delete verstuurd.rvsig; nieuw.push("rvsig-ok"); } }
  // archief: ontbrekende dagen (max 31 terug, niet vandaag) aanvullen
  const nieuwV = ((archief || {}).v || 0) < 4, A = { ...(archief || {}), v: 4, d: { ...((archief || {}).d || {}) } }, mis = []; for (let i = 1; i <= 31; i++) { const dg = rvDag(nu - i * 864e5); if (!A.d[dg] || A.d[dg].vl || nieuwV) mis.push(dg); }
  const lijst = async (van, tot) => { const pls = ((await tb("/api/user/entityViews?type=popitin-placement-history&pageSize=100&page=0&sortProperty=createdTime&sortOrder=DESC")).data || []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x?.id?.id || ""))); const ev = [], fl = [], hart = [], bin = [], rej = [];
    for (const p of pls.slice(0, 20)) { const B = "/api/plugins/telemetry/ENTITY_VIEW/" + p.id.id, ks = await tb(B + "/keys/timeseries").catch(() => []), e = (ks || []).find((k) => /^popitin_placement_[0-9a-f]+$/i.test(k)), f = (ks || []).find((k) => /_live_faults$/.test(k));
      const h = async (k) => k ? ((await tb(B + "/values/timeseries?" + new URLSearchParams({ keys: k, startTs: String(van), endTs: String(tot), limit: "50000", agg: "NONE", orderBy: "ASC" })).catch(() => ({})))[k] || []) : [];
      const zk = (re) => (ks || []).find((k) => re.test(k)), hk = zk(/_live_heartbeat$/);
      ev.push(...await h(e)); fl.push(...await h(f)); bin.push(...await h(zk(/_kpi_down_bin_min$/))); rej.push(...await h(zk(/_kpi_rejected$/)));
      if (hk) hart.push(...(((await tb(B + "/values/timeseries?" + new URLSearchParams({ keys: hk, startTs: String(van), endTs: String(tot), limit: "20000", agg: "COUNT", interval: "300000" })).catch(() => ({})))[hk]) || [])); }
    return rvTel(ev, fl.sort((a, b) => a.ts - b.ts), hart, bin, rej); };
  /* 11.59: vandaag ook in het archief (voorlopig, vl): tijdens openingstijd elke ronde, daarna nog één keer; A.t = tot wanneer geteld */
  const vNu = rvOpen(RM, nu) || A.vk !== vandaag;
  if (mis.length || vNu) { const van = dag0(mis.length ? mis[mis.length - 1] : vandaag), tot = dag0(vandaag), T = await lijst(van, vNu ? nu : tot); if (vNu) { A.d[vandaag] = { ...(T[vandaag] || { k: 0, n: { b: 0, s: 0, g: 0 }, eur: 0, uit: 0, mis: 0, u: Array(24).fill(0), f: [], stmin: 0, o: [], omin: 0, bin: 0, rej: 0, sd: 0, si: 0, sn: 0 }), vl: 1 }; A.t = nu; if (!rvOpen(RM, nu)) A.vk = vandaag; }
    for (const dg of mis) A.d[dg] = T[dg] || { k: 0, n: { b: 0, s: 0, g: 0 }, eur: 0, uit: 0, mis: 0, u: Array(24).fill(0), f: [], stmin: 0, o: [], omin: 0, bin: 0, rej: 0, sd: 0, si: 0, sn: 0 };
    const ks = Object.keys(A.d).sort(); for (const k of ks.slice(0, Math.max(0, ks.length - 400))) delete A.d[k];
    const w = { ...A, _rev: (Number((archief || {})._rev) || 0) + 1 }; await sb.from("app_data").upsert(winkel.id ? { winkel: winkel.id, sleutel: "rvarchief", waarde: w } : { sleutel: "rvarchief", waarde: w }, { onConflict: winkel.id ? "winkel,sleutel" : "sleutel" }); }
  const zin = (x) => `${x.k} ${x.k === 1 ? "klant" : "klanten"} · ${x.n.b + x.n.s + x.n.g} stuks · ${eur(x.uit)} uitbetaald · ${x.f.length ? x.f.length + " storing" + (x.f.length > 1 ? "en" : "") + " (" + x.stmin + " min)" : "geen storingen"}`;
  if (uur >= 22 && !verstuurd["rvd:" + vandaag]) { const T = (await lijst(dag0(vandaag), nu))[vandaag]; if (T) { r("📊 Vandaag: " + zin(T), "rvm-rapport", "rvm-rapport"); } nieuw.push("rvd:" + vandaag); }
  if (rvWd(nu) === "Mon" && uur >= 8 && RM.wk !== 0 && !verstuurd["rvw:" + vandaag]) { const wk = (a) => { const S = { k: 0, n: { b: 0, s: 0, g: 0 }, uit: 0, f: [], stmin: 0 }; for (let i = a; i < a + 7; i++) { const x = A.d[rvDag(nu - i * 864e5)]; if (!x) continue; S.k += x.k; S.uit += x.uit; S.stmin += x.stmin; S.f.push(...(x.f || [])); for (const k of "bsg") S.n[k] += x.n[k]; } return S; }, S = wk(1), V = wk(8), st = (x) => x.n.b + x.n.s + x.n.g, p = st(V) ? Math.round((st(S) - st(V)) / st(V) * 100) : null;
    r("📅 Vorige week: " + zin(S) + (p != null ? ` · ${p >= 0 ? "▲" : "▼"} ${Math.abs(p)}% stuks vs de week ervoor` : "") + " · tik voor het rapport", "rvm-rapport", "rvm-rapport", "./#rvrapport"); nieuw.push("rvw:" + vandaag); }
}
