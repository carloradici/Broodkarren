/* 11.88 (Bart/Popitin 28-12): actieve plaatsing = end_ms leeg; anders de nieuwste */
const plEnd = (x) => { const a = x?.additionalInfo || {}, v = x?.end_ms ?? a.end_ms ?? a.endMs ?? (Number(x?.endTimeMs) > 0 ? x.endTimeMs : null); return v === "" || v == null || Number(v) === 0 ? 0 : (Number(v) || 1); };
const plStart = (x) => { const a = x?.additionalInfo || {}; return Number(x?.start_ms ?? a.start_ms ?? a.startMs ?? (Number(x?.startTimeMs) > 0 ? x.startTimeMs : 0)) || Number(x?.createdTime) || 0; };
const plVerrijk = async (l, get) => { await Promise.all((l || []).slice(0, 10).map(async (x) => { const id = x?.id?.id; if (!id) return; const p = "/api/plugins/telemetry/ENTITY_VIEW/" + id + "/values/"; const [a, t] = await Promise.all([get(p + "attributes").catch(() => null), get(p + "timeseries").catch(() => null)]); const z = (re) => { const q = Array.isArray(a) ? a.find((k) => re.test(String(k?.key || ""))) : null; if (q) return ["attr", q.value]; const k = t && typeof t === "object" ? Object.keys(t).find((k) => re.test(k)) : null; return k ? ["ts", (t[k] || [])[0]?.value] : null; }; const e = z(/end_?ms$/i), s = z(/start_?ms$/i); if (e) { x.end_ms = e[1] ?? ""; x._bron = e[0]; } if (s && Number(s[1]) > 0) x.start_ms = s[1]; })); return l; };
const plKies = (l) => { const s = (a, b) => plStart(b) - plStart(a) || String(b.name || "").localeCompare(String(a.name || "")), act = l.some(plEnd) ? l.filter((x) => !plEnd(x)).sort(s) : []; return act[0] ? Object.assign({}, act[0], { _act: 1 }) : (l.slice().sort(s)[0] || null); };
// Coop Winkelapp – statiegeld-automaat (Popitin, ThingsBoard) alleen lezen via de server (Supabase Edge Function "rvm"). 10.96.
// Alleen een gekoppeld toestel van de winkel (JWT + mijn_winkels, en BROOD_WINKEL als dat geheim staat). Sleutel = geheim TB_SLEUTEL, nooit op de toestellen.
// Alleen GET naar vaste leesadressen + 10.118 één vaste zoekvraag (POST entitiesQuery/find, alleen lezen); device-id moet een UUID uit de eigen apparatenlijst zijn.
export function start(createClient) {
  const KAS = new Map(); // 10.106: lijst per sleutel 5 min onthouden (minder vragen aan Popitin)
  const TB = "https://dashboard.popitin.nl", UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, AGG = new Set(["NONE", "AVG", "MIN", "MAX", "SUM", "COUNT"]);
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
  const js = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
  const enc = new TextEncoder(), ub64u = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - t.length % 4) % 4)), (c) => c.charCodeAt(0));
  let HK; const hk = async () => HK ??= await crypto.subtle.importKey("raw", enc.encode((Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "") + ":persoonsbewijs"), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const leesBewijs = async (t, w) => { try { const [p, s] = String(t || "").split("."); if (!p || !s || !(await crypto.subtle.verify("HMAC", await hk(), ub64u(s), enc.encode(p)))) return null; const o = JSON.parse(new TextDecoder().decode(ub64u(p))); return o.w === w && o.exp > Date.now() ? String(o.u) : null; } catch (_) { return null; } }; // zelfde persoonsbewijs als pin.js
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "GET" && req.method !== "POST") return js({ ok: false, fout: "Niet toegestaan" }, 405);
    try {
      const body = req.method === "POST" ? await req.json().catch(() => ({})) : {}, q = new URL(req.url).searchParams; if (req.method === "POST") { q.set("winkel", String(body.winkel || "")); q.set("doe", "cmd"); } const tk = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const URL_ = Deno.env.get("SUPABASE_URL"), sb = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
      const user = tk.split(".").length === 3 ? (await sb.auth.getUser(tk)).data?.user : null;
      if (!user) return js({ ok: false, fout: "Niet gekoppeld" }, 401);
      const w = String(q.get("winkel") || ""), VAST = Deno.env.get("BROOD_WINKEL") || "";
      const mijn = (await createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: "Bearer " + tk } } }).rpc("mijn_winkels")).data || [];
      if (!w || !mijn.some((x) => x.id === w) || (VAST && w !== VAST)) return js({ ok: false, fout: "Geen toegang" }, 403);
      const key = Deno.env.get("TB_SLEUTEL");
      if (!key) return js({ ok: false, fout: "Nog niet ingesteld" }, 503);
      let stap = "";
      const tb = async (p, s) => { stap = s; let r; try { r = await fetch(TB + p, { method: "GET", headers: { "X-Authorization": "ApiKey " + key.trim() }, redirect: "manual" }); } catch (_) { throw new Error("Popitin niet bereikbaar bij " + s); } if (r.status >= 300 && r.status < 400) throw new Error("Popitin stuurt door (" + r.status + ") bij " + s); if (!r.ok) throw new Error("Popitin antwoordt " + r.status + " bij " + s); return await r.json().catch(() => { throw new Error("Geen geldig antwoord bij " + s); }); };
      const doe = String(q.get("doe") || "");
      let me, cid, L, ents; const kk = key.trim() + "|" + w, kc = KAS.get(kk);
      if (kc && Date.now() - kc.t < 3e5 && doe !== "verken") ({ me, cid, L, ents } = kc); else {
      // 10.99: apparaten + entity views + assets (wat jouw account mag zien); alles alleen GET
        me = await tb("/api/auth/user", "account").catch(() => null); const c0 = String(me?.customerId?.id || ""); cid = UUID.test(c0) && c0 !== "13814000-1dd2-11b2-8080-808080808080" ? c0 : "";
      const pak = async (paden, t) => { let fout = null; for (const p of paden) { try { return { l: ((await tb(p, "lijst")) || {}).data || [], t }; } catch (e) { fout = e; } } return { l: [], t, fout }; };
        const pg = "?pageSize=100&page=0"; L = await Promise.all([
        pak(["/api/user/devices" + pg, ...(cid ? ["/api/customer/" + cid + "/devices" + pg] : ["/api/tenant/devices" + pg])], "DEVICE"),
        pak(["/api/user/entityViews?type=popitin-placement-history&pageSize=100&page=0&sortProperty=createdTime&sortOrder=DESC", ...(cid ? ["/api/customer/" + cid + "/entityViews" + pg] : ["/api/tenant/entityViews" + pg])], "ENTITY_VIEW"), // 10.103: plaatsingen (Popitin, mail Mendel 30-11)
        pak(cid ? ["/api/customer/" + cid + "/assets" + pg] : ["/api/tenant/assets" + pg], "ASSET")]);
        await plVerrijk(L[1].l, (p) => tb(p, "plaatsing")).catch(() => null);
        ents = L.flatMap((x) => x.l.map((d) => ({ id: String(d?.id?.id || ""), t: x.t, naam: String(d?.name || ""), ct: Number(d?.createdTime || 0), dev: x.t === "ENTITY_VIEW" ? String(d?.entityId?.id || "") : "", st: x.t === "ENTITY_VIEW" ? plStart(d) : 0, end: x.t === "ENTITY_VIEW" ? plEnd(d) : 0, bron: x.t === "ENTITY_VIEW" ? (d._bron || "") : "", label: String(d?.label || ""), type: String(d?.type || "") }))).filter((d) => UUID.test(d.id));
        if (!ents.length && L[0].fout) throw L[0].fout;
        KAS.set(kk, { t: Date.now(), me, cid, L, ents }); }
      if (doe === "apparaten") return js({ ok: true, apparaten: ents });
      if (doe === "codes") { // 11.34: codes + tekst uit de geschiedenis van het apparaat (fout_last_code + fout_last_message, 180 dagen)
        const d = ents.find((e) => e.t === "DEVICE"); if (!d) return js({ ok: false, fout: "Automaat niet gevonden" }, 404);
        const r = await fetch(TB + "/api/plugins/telemetry/DEVICE/" + encodeURIComponent(d.id) + "/values/timeseries?" + new URLSearchParams({ keys: "fout_last_code,fout_last_message", startTs: String(Date.now() - 180 * 864e5), endTs: String(Date.now()), limit: "5000", agg: "NONE" }), { headers: { "X-Authorization": "ApiKey " + key.trim() }, redirect: "manual", signal: AbortSignal.timeout(15000) }).catch(() => null);
        if (!r || !r.ok) return js({ ok: false, fout: "Codes niet bereikbaar (" + (r?.status || "geen antwoord") + ")" }, 502);
        const j = await r.json().catch(() => ({})), M = (j.fout_last_message || []).map((x) => [+x.ts, String(x.value || "").trim()]), C = {};
        for (const x of j.fout_last_code || []) { const c = String(x.value || "").trim().toUpperCase(); if (!/^[A-Z0-9_-]{2,12}$/.test(c) || C[c]) continue; const m = M.filter((y) => Math.abs(y[0] - x.ts) < 5000).sort((a, b) => Math.abs(a[0] - x.ts) - Math.abs(b[0] - x.ts))[0]?.[1]; if (m) C[c] = m.replace(new RegExp("^" + c + "\\s*[-:–]?\\s*", "i"), "").slice(0, 160); }
        return js({ ok: true, codes: C, n: Object.keys(C).length });
      }
      if (doe === "cmd") { // 11.28: bak leeg / herstarten via Popitin RPC (mail Mendel 4-12); alleen beheerder of recht rvm_cmd, met persoonsbewijs; max 1 opdracht per 20 s
        const M = { bak: "set_bin_empty", herstart: "restart_app" }[String(body.opdracht || "")]; if (!M) return js({ ok: false, fout: "Ongeldige opdracht" }, 400);
        const u = await leesBewijs(body.bewijs, w); if (!u) return js({ ok: false, fout: "Log opnieuw in met je pincode" }, 401);
        const g = (((await sb.from("app_data").select("waarde").eq("winkel", w).eq("sleutel", "beheer:gebruikers").maybeSingle()).data?.waarde?.lijst) || []).find((x) => x.id === u);
        if (!g || !(g.rol === "admin" || (g.actief !== false && g.rechten?.rvm_cmd === true))) return js({ ok: false, fout: "Geen recht om de automaat te bedienen" }, 403);
        /* 11.92: opdracht naar het apparaat van de actieve plaatsing */ const ds = ents.filter((e) => e.t === "DEVICE"), evq = ents.filter((e) => e.t === "ENTITY_VIEW").sort((a, b) => (b.st || b.ct || 0) - (a.st || a.ct || 0)), plq = (evq.some((e) => e.end) ? evq.find((e) => !e.end) : null) || evq[0], d = (plq?.dev && (ds.find((e) => e.id === plq.dev) || { id: plq.dev, naam: plq.naam })) || ds.find((e) => e.id === String(body.id || "")) || ds[0]; if (!d) return js({ ok: false, fout: "Automaat niet gevonden" }, 404); const dn = (String(d.naam || plq?.naam || "").match(/PROD0*(\d+)/i) || [])[1]; const dnm = dn ? "Prod" + dn.padStart(4, "0") : "de automaat";
        const kz = "cmd|" + w; if (Date.now() - (KAS.get(kz)?.t || 0) < 2e4) return js({ ok: false, fout: "Even wachten, er is net een opdracht gestuurd" }, 429); KAS.set(kz, { t: Date.now() });
        let r; try { r = await fetch(TB + "/api/rpc/twoway/" + encodeURIComponent(d.id), { method: "POST", headers: { "X-Authorization": "ApiKey " + key.trim(), "Content-Type": "application/json" }, body: JSON.stringify({ method: M, params: { command_id: crypto.randomUUID(), confirmed: true }, timeout: 15000, persistent: false }), redirect: "manual", signal: AbortSignal.timeout(25000) }); } catch (_) { return js({ ok: false, fout: "Automaat reageert niet" }, 504); }
        if (r.status === 401 || r.status === 403) return js({ ok: false, fout: "Popitin weigert de opdracht voor " + dnm + ": vraag Mendel om bedienen toe te staan" }, 403);
        if (r.status === 408 || r.status === 504) return js({ ok: false, fout: "Automaat reageert niet" }, 504);
        if (!r.ok) return js({ ok: false, fout: "Popitin antwoordt " + r.status }, 502);
        return js({ ok: true });
      }
      // 10.118: gegevens van het apparaat zoals het dashboard ze leest: één zoekvraag (POST /api/entitiesQuery/find, alleen lezen, vaste opbouw op de server). 403 = 10 min niet opnieuw proberen.
      const AT = ["fout_codes", "fout_count", "fout_last_code", "fout_last_message", "inname_status", "luikje_status", "pers_status", "uitworp_status", "metric_last_luikje_ts", "metric_last_pers_ts", "metric_last_uitworp_ts", "payment_phase", "payment_count_total", "payment_can_count", "payment_small_count", "payment_large_count", "metric_fill_percent", "payment_total_eur"], AA = ["active", "lastActivityTime", "lastConnectTime", "lastDisconnectTime", "pi_active_plmt"];
      const apQ = async () => { const d = ents.find((e) => e.t === "DEVICE"), kz = "q|" + kk, oud = KAS.get(kz); if (!d) return { s: 0 }; if (oud && Date.now() - oud.t < 6e5) return { s: oud.s };
        const lv = [...AT.map((k) => ({ type: "TIME_SERIES", key: k })), ...AA.map((k) => ({ type: "ATTRIBUTE", key: k }))], fl = [{ type: "singleEntity", singleEntity: { entityType: "DEVICE", id: d.id } }, { type: "deviceType", deviceTypes: [d.type || "RVM NOMAD"], deviceNameFilter: d.naam }];
        let s = 0; for (const f of fl) { let r; try { r = await fetch(TB + "/api/entitiesQuery/find", { method: "POST", headers: { "X-Authorization": "ApiKey " + key.trim(), "Content-Type": "application/json" }, redirect: "manual", body: JSON.stringify({ entityFilter: f, pageLink: { pageSize: 5, page: 0 }, entityFields: [{ type: "ENTITY_FIELD", key: "name" }], latestValues: lv }) }); } catch (_) { return { s: 0 }; }
          s = r.status; if (!r.ok) continue; const j = await r.json().catch(() => null), x = (j?.data || []).find((e) => e?.entityId?.id === d.id) || j?.data?.[0]; if (!x) continue; const L = x.latest || {}, w = {};
          for (const [k, v] of Object.entries({ ...(L.ATTRIBUTE || {}), ...(L.SERVER_ATTRIBUTE || {}), ...(L.TIME_SERIES || {}) })) if ((AT.includes(k) || AA.includes(k)) && v?.value != null && String(v.value) !== "") w[k] = { ts: Number(v?.ts) || 0, value: String(v?.value ?? "").slice(0, 300) };
          return { s: 200, w }; }
        KAS.set(kz, { t: Date.now(), s }); return { s }; };
      const st = async (p) => { try { return { s: 200, d: await tb(p, "verken") }; } catch (e) { const m = String(e?.message || "").match(/ (\d{3}) /); return { s: m ? +m[1] : 0 }; } };
      if (doe === "verken") {
        const it = await Promise.all(ents.slice(0, 10).map(async (e) => { const B = "/api/plugins/telemetry/" + e.t + "/" + e.id, k = await st(B + "/keys/timeseries"), a = await st(B + "/values/attributes");
          return { naam: e.label || e.naam, t: e.t, type: e.type, ts: { s: k.s, keys: Array.isArray(k.d) ? k.d.filter((x) => typeof x === "string").slice(0, 40) : [] }, at: { s: a.s, keys: Array.isArray(a.d) ? a.d.map((x) => String(x?.key || "")).slice(0, 20) : [] } }; }));
        const db = await st(cid ? "/api/customer/" + cid + "/dashboards?pageSize=50&page=0" : "/api/tenant/dashboards?pageSize=50&page=0");
        // 10.102: opzet van de dashboards (alleen lezen): per widget de titel, de bron (alias) en de getoonde waarden
        // 10.117: ook het startdashboard (Dashboard home) van account en klant, en /api/user/dashboards
        const kort = (x, n = 60) => String(x ?? "").slice(0, n), ids = new Map(), zet = (id, t) => { id = String(id || ""); if (UUID.test(id) && !ids.has(id)) ids.set(id, t || ""); };
        for (const d of (Array.isArray(db.d?.data) ? db.d.data : [])) zet(d?.id?.id, d?.title || d?.name);
        const [hi, ud, ci] = await Promise.all([st("/api/dashboard/home/info"), st("/api/user/dashboards?pageSize=50&page=0"), cid ? st("/api/customer/" + cid) : Promise.resolve({})]);
        zet(hi.d?.dashboardId?.id, "Startdashboard"); for (const d of (Array.isArray(ud.d?.data) ? ud.d.data : [])) zet(d?.id?.id, d?.title || d?.name);
        for (const a of [me?.additionalInfo, ci.d?.additionalInfo]) { zet(a?.homeDashboardId?.id || a?.homeDashboardId, "Startdashboard"); zet(a?.defaultDashboardId?.id || a?.defaultDashboardId, "Standaard dashboard"); }
        const dl = [...ids].slice(0, 6).map(([id, title]) => ({ id: { id }, title }));
        const lees = async (d) => { const r = await st("/api/dashboard/" + d.id.id), c = r.d?.configuration || {}, al = c.entityAliases || {};
          const bron = (id) => { const a = al[id] || {}, f = a.filter || {}; return kort(a.alias) + " (" + kort(f.type) + (f.entityType ? " " + kort(f.entityType) : "") + (f.singleEntity?.entityType ? " " + kort(f.singleEntity.entityType) : "") + (f.relationType ? " via " + kort(f.relationType) : "") + ")"; };
          const w = Object.values(c.widgets || {}).slice(0, 60).map((x) => ({ titel: kort(x?.config?.title) || kort(x?.typeFullFqn || x?.typeAlias, 40), bron: (x?.config?.datasources || []).map((s) => s?.entityAliasId ? bron(s.entityAliasId) : kort(s?.type)).slice(0, 3), keys: (x?.config?.datasources || []).flatMap((s) => (s?.dataKeys || []).map((k) => kort(k?.type, 12) + ":" + kort(k?.name, 90) + (k?.label && k.label !== k.name ? " (" + kort(k.label, 40) + ")" : ""))).slice(0, 20) })).filter((x) => x.keys.length || x.titel);
          return { titel: kort(r.d?.title || d?.title || d?.name), s: r.s, widgets: w, staten: Object.keys(c.states || {}).slice(0, 12), naar: Object.values(c.widgets || {}).flatMap((x) => Object.values(x?.config?.actions || {}).flat()).map((x) => String(x?.targetDashboardId || "")).filter((x) => UUID.test(x)) }; };
        // 10.117: ook de dashboards waar Dashboard home naartoe springt (RVM performance, RVM graphs …), max 10
        const dash = [], gehad = new Set(); let rij = dl.slice();
        while (rij.length && dash.length < 10) { const d = rij.shift(), id = d.id.id; if (gehad.has(id)) continue; gehad.add(id); const x = await lees(d); dash.push(x); for (const n of x.naar) if (!gehad.has(n)) rij.push({ id: { id: n }, title: "" }); delete x.naar; }

        KAS.delete("q|" + kk); const ap = await apQ();
        return js({ ok: true, ap, rol: String(me?.authority || "?"), lijsten: L.map((x) => ({ t: x.t, n: x.l.length, fout: x.fout ? String(x.fout.message || "") : "" })), items: it, dashboards: [...ids.values()].map((t) => String(t)).slice(0, 20), dashS: db.s, dashPlek: { lijst: db.s, start: hi.s, gebruiker: ud.s }, dash });
      }
      // 10.106: alles voor het scherm in één verzoek (vragen aan Popitin tegelijk); alleen=pl voor het live bijwerken
      // 10.126: storingsgeschiedenis van alle plaatsingen (max 32 dagen terug), oud → nieuw
      if (doe === "storingen") {
        const nu = Date.now(), van = Number(q.get("van")); if (!(van > nu - 32 * 864e5 && van < nu)) return js({ ok: false, fout: "Ongeldige vraag" }, 400);
        const T = (e, p, s) => tb("/api/plugins/telemetry/" + e.t + "/" + e.id + p, s);
        const r = await Promise.all(ents.filter((e) => e.t === "ENTITY_VIEW").slice(0, 20).map(async (pl) => { const ks = await T(pl, "/keys/timeseries", "meetwaarden").catch(() => []), K = (Array.isArray(ks) ? ks : []).filter((k) => typeof k === "string"), fl = K.find((k) => /_live_faults$/.test(k)); if (!fl) return null;
          // 10.139: ook scherm en storingstekst (als Popitin die meestuurt) om aan de storing te koppelen
          const sk = K.find((k) => /_live_(screen|scherm|display|ui|ui_state|view|page)$/i.test(k)), tk = K.find((k) => /_live_faults?_(text|message|msg|desc|description|reason|tekst)$/i.test(k));
          const h = await T(pl, "/values/timeseries?" + new URLSearchParams({ keys: [fl, sk, tk].filter(Boolean).join(","), startTs: String(Math.round(van)), endTs: String(nu), limit: "5000", agg: "NONE", orderBy: "ASC" }), "storingen").catch(() => ({}));
          const m = (k, n) => k ? ((h || {})[k] || []).map((x) => ({ ts: Number(x?.ts) || 0, value: String(x?.value ?? "").slice(0, n) })) : [];
          return { naam: pl.label || pl.naam, l: m(fl, 40), s: m(sk, 80), t: m(tk, 200) }; }));
        return js({ ok: true, pl: r.filter(Boolean) });
      }
      if (doe === "scherm") {
        const nu = Date.now(), van = Number(q.get("van")), tot = Number(q.get("tot")), alleenPl = q.get("alleen") === "pl";
        if (!(van > nu - 32 * 864e5) || !(tot > van && tot <= nu + 36e5)) return js({ ok: false, fout: "Ongeldige vraag" }, 400);
        const T = (e, p, s) => tb("/api/plugins/telemetry/" + e.t + "/" + e.id + p, s), asset = ents.find((e) => e.t === "ASSET"), evs = ents.filter((e) => e.t === "ENTITY_VIEW").sort((a, b) => (b.st || b.ct || 0) - (a.st || a.ct || 0) || (b.naam || "").localeCompare(a.naam || "")), plA = evs.some((e) => e.end) ? evs.find((e) => !e.end) : null, pl = plA || evs[0]; /* 11.88: actieve plaatsing (end_ms leeg), anders nieuwste */
        const [aL, pK, pL] = await Promise.all([!alleenPl && asset ? T(asset, "/values/timeseries", "laatste waarden").catch(() => null) : null, pl ? T(pl, "/keys/timeseries", "meetwaarden").catch(() => []) : [], pl ? T(pl, "/values/timeseries", "live status").catch(() => ({})) : {}]);
        const ks = Array.isArray(pK) ? pK.filter((k) => typeof k === "string") : [], ev = ks.find((k) => /^popitin_placement_[0-9a-f]+$/i.test(k)), fl = ks.find((k) => /_live_faults$/.test(k));
        const h = (k) => k && pl ? T(pl, "/values/timeseries?" + new URLSearchParams({ keys: k, startTs: String(Math.round(van)), endTs: String(Math.round(tot)), limit: "1000", agg: "NONE", orderBy: "DESC" }), "historie").then((r) => (r || {})[k] || []).catch(() => []) : [];
        // 10.128: vulling (BiB) per uur, 32 dagen, voor voorspelling en legen
        const vk = ks.find((k) => /_live_fill$/.test(k)), vul = !alleenPl && vk && pl ? T(pl, "/values/timeseries?" + new URLSearchParams({ keys: vk, startTs: String(nu - 32 * 864e5), endTs: String(nu), interval: "3600000", agg: "MAX", limit: "1000" }), "vulling").then((r) => ((r || {})[vk] || []).map((x) => [Number(x.ts) || 0, Number(x.value)])).catch(() => []) : [];
        const [evL, flL, ap, vulL] = await Promise.all([h(ev), h(fl), apQ(), vul]);
        return js({ ok: true, apparaten: alleenPl ? undefined : ents, asset: asset?.id || null, assetLaatste: aL, ap, vul: alleenPl ? undefined : vulL, pl: pl ? { id: pl.id, dev: pl.dev || "", naam: pl.naam || pl.label, ct: pl.ct || 0, st: pl.st || pl.ct || 0, act: !!plA, ev, flt: fl, live: pL || {}, evL, fltL: flL } : null });
      }
      const id = String(q.get("id") || ""), E = ents.find((d) => d.id === id);
      if (!UUID.test(id) || !E) return js({ ok: false, fout: "Onbekende automaat" }, 400);
      const P = "/api/plugins/telemetry/" + E.t + "/" + id;
      if (doe === "sleutels") return js({ ok: true, sleutels: ((await tb(P + "/keys/timeseries", "meetwaarden")) || []).filter((k) => typeof k === "string") });
      if (doe === "laatste") { try { return js({ ok: true, waarden: (await tb(P + "/values/timeseries", "laatste waarden")) || {} }); } catch (e) { const at = await tb(P + "/values/attributes", "attributen").catch(() => { throw e; }); const w = {}; for (const x of Array.isArray(at) ? at : []) if (x?.key) w[String(x.key)] = [{ ts: Number(x.lastUpdateTs) || 0, value: typeof x.value === "object" ? JSON.stringify(x.value) : x.value }]; return js({ ok: true, waarden: w, attr: true }); } }
      if (doe === "historie") {
        const keys = String(q.get("keys") || ""), nu = Date.now(), van = Number(q.get("van")), tot = Number(q.get("tot")), agg = String(q.get("agg") || "NONE"), iv = Number(q.get("interval") || 0), lim = Math.min(Math.max(Number(q.get("limit")) || 1000, 1), 5000);
        if (!/^[A-Za-z0-9_.-]{1,100}(,[A-Za-z0-9_.-]{1,100}){0,9}$/.test(keys) || !AGG.has(agg) || !(van > nu - 32 * 864e5) || !(tot > van && tot <= nu + 36e5) || (agg !== "NONE" && !(iv >= 6e4 && iv <= 32 * 864e5))) return js({ ok: false, fout: "Ongeldige vraag" }, 400);
        const u = new URLSearchParams({ keys, startTs: String(Math.round(van)), endTs: String(Math.round(tot)), limit: String(lim), agg });
        if (agg !== "NONE") u.set("interval", String(Math.round(iv)));
        const ob = String(q.get("orderBy") || ""); if (ob === "ASC" || ob === "DESC") u.set("orderBy", ob);
        return js({ ok: true, reeks: (await tb(P + "/values/timeseries?" + u, "historie")) || {} });
      }
      return js({ ok: false, fout: "Ongeldige vraag" }, 400);
    } catch (e) { const m = String(e?.message || ""); return js({ ok: false, fout: /^(Popitin|Geen geldig)/.test(m) ? m : "Ophalen lukte niet" }, 502); }
  });
}
