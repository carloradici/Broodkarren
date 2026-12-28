/* 11.88 (Bart/Popitin 28-12): actieve plaatsing = end_ms leeg; anders de nieuwste */
const plEnd = (x) => { const a = x?.additionalInfo || {}, v = x?.end_ms ?? a.end_ms ?? a.endMs ?? (Number(x?.endTimeMs) > 0 ? x.endTimeMs : null); return v === "" || v == null || Number(v) === 0 ? 0 : (Number(v) || 1); };
const plStart = (x) => { const a = x?.additionalInfo || {}; return Number(x?.start_ms ?? a.start_ms ?? a.startMs ?? (Number(x?.startTimeMs) > 0 ? x.startTimeMs : 0)) || Number(x?.createdTime) || 0; };
const plVerrijk = async (l, get) => { await Promise.all((l || []).slice(0, 10).map(async (x) => { const id = x?.id?.id; if (!id) return; const p = "/api/plugins/telemetry/ENTITY_VIEW/" + id + "/values/"; const [a, t] = await Promise.all([get(p + "attributes").catch(() => null), get(p + "timeseries").catch(() => null)]); const z = (re) => { const q = Array.isArray(a) ? a.find((k) => re.test(String(k?.key || ""))) : null; if (q) return ["attr", q.value]; const k = t && typeof t === "object" ? Object.keys(t).find((k) => re.test(k)) : null; return k ? ["ts", (t[k] || [])[0]?.value] : null; }; const e = z(/end_?ms$/i), s = z(/start_?ms$/i); if (e) { x.end_ms = e[1] ?? ""; x._bron = e[0]; } if (s && Number(s[1]) > 0) x.start_ms = s[1]; })); return l; };
const plKies = (l) => { const s = (a, b) => plStart(b) - plStart(a) || String(b.name || "").localeCompare(String(a.name || "")), act = l.some(plEnd) ? l.filter((x) => !plEnd(x)).sort(s) : []; return act[0] ? Object.assign({}, act[0], { _act: 1 }) : (l.slice().sort(s)[0] || null); };
// Coop Winkelapp – statiegeld-automaat live (10.108): websocket van de app naar deze functie, en van hier naar Popitin (ThingsBoard).
// Alleen lezen: alleen een abonnement op de laatste waarden van de eigen plaatsing. Sleutel = geheim TB_SLEUTEL, nooit op de telefoon.
// Lukt de verbinding met Popitin niet binnen 10 s, dan krijgt de app {fout:"geen-live"} en ververst hij zelf elke 5 s.
export function start(createClient) {
  const TB = "dashboard.popitin.nl", UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  Deno.serve((req) => {
    if ((req.headers.get("upgrade") || "").toLowerCase() !== "websocket") return new Response("alleen websocket", { status: 426 });
    const { socket: app, response } = Deno.upgradeWebSocket(req);
    let tb = null, klaar = false;
    const stuur = (o) => { try { if (app.readyState === 1) app.send(JSON.stringify(o)); } catch (_) { } };
    const stop = (fout) => { if (fout) stuur({ fout }); try { tb?.close(); } catch (_) { } try { app.close(); } catch (_) { } };
    app.onclose = () => { try { tb?.close(); } catch (_) { } };
    app.onmessage = async (m) => {
      if (klaar) return; klaar = true;
      try {
        const { tk, winkel: w } = JSON.parse(String(m.data || "{}")), key = (Deno.env.get("TB_SLEUTEL") || "").trim(), VAST = Deno.env.get("BROOD_WINKEL") || "";
        const URL_ = Deno.env.get("SUPABASE_URL"), sb = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
        const user = String(tk || "").split(".").length === 3 ? (await sb.auth.getUser(tk)).data?.user : null;
        if (!user) return stop("niet-gekoppeld");
        const mijn = (await createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: "Bearer " + tk } } }).rpc("mijn_winkels")).data || [];
        if (!w || !mijn.some((x) => x.id === w) || (VAST && w !== VAST) || !key) return stop("geen-toegang");
        const H = { "X-Authorization": "ApiKey " + key };
        const r = await fetch("https://" + TB + "/api/user/entityViews?type=popitin-placement-history&pageSize=100&page=0&sortProperty=createdTime&sortOrder=DESC", { headers: H, redirect: "manual" });
        const pl = r.ok ? plKies(await plVerrijk(((await r.json()).data || []).filter((x) => UUID.test(String(x?.id?.id || ""))), async (p) => { const q = await fetch("https://" + TB + p, { headers: H, redirect: "manual" }); if (!q.ok) throw new Error(""); return q.json(); })) : null;
        if (!pl) return stop("geen-live");
        const wacht = setTimeout(() => stop("geen-live"), 1e4);
        // @ts-ignore Deno: headers bij de websocket-handdruk
        tb = new WebSocket("wss://" + TB + "/api/ws/plugins/telemetry", { headers: H });
        tb.onopen = () => tb.send(JSON.stringify({ tsSubCmds: [{ entityType: "ENTITY_VIEW", entityId: pl.id.id, scope: "LATEST_TELEMETRY", cmdId: 1 }], historyCmds: [], attrSubCmds: [] }));
        tb.onmessage = (e) => { try { const d = JSON.parse(String(e.data)); if (d.errorCode) return stop("geen-live"); clearTimeout(wacht); const live = {}; for (const [k, v] of Object.entries(d.data || {})) if (Array.isArray(v)) live[k] = v.map(([ts, value]) => ({ ts: Number(ts), value })); stuur({ live }); } catch (_) { } };
        tb.onerror = () => { clearTimeout(wacht); stop("geen-live"); };
        tb.onclose = () => { clearTimeout(wacht); stop("dicht"); };
      } catch (_) { stop("geen-live"); }
    };
    return response;
  });
}
