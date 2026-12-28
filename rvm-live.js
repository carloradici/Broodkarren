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
        const pl = r.ok ? ((await r.json()).data || []).filter((x) => UUID.test(String(x?.id?.id || ""))).sort((a, b) => (Number(b.createdTime) || 0) - (Number(a.createdTime) || 0) || String(b.name || "").localeCompare(String(a.name || "")))[0] : null;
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
