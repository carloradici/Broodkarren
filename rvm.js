// Coop Winkelapp – statiegeld-automaat (Popitin, ThingsBoard) alleen lezen via de server (Supabase Edge Function "rvm"). 10.96.
// Alleen een gekoppeld toestel van de winkel (JWT + mijn_winkels, en BROOD_WINKEL als dat geheim staat). Sleutel = geheim TB_SLEUTEL, nooit op de toestellen.
// Alleen GET naar 4 vaste leesadressen; device-id moet een UUID uit de eigen apparatenlijst zijn.
export function start(createClient) {
  const TB = "https://dashboard.popitin.nl", UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, AGG = new Set(["NONE", "AVG", "MIN", "MAX", "SUM", "COUNT"]);
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, OPTIONS" };
  const js = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "GET") return js({ ok: false, fout: "Niet toegestaan" }, 405);
    try {
      const q = new URL(req.url).searchParams, tk = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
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
      let ruw;
      try { ruw = await tb("/api/user/devices?pageSize=100&page=0", "apparaten"); } catch (e) { const me = await tb("/api/auth/user", "account").catch(() => { throw e; }); const c = String(me?.customerId?.id || ""); if (!UUID.test(c) || c === "13814000-1dd2-11b2-8080-808080808080") throw e; ruw = await tb("/api/customer/" + c + "/devices?pageSize=100&page=0", "apparaten (klant)"); }
      const devs = ((ruw || {}).data || []).map((d) => ({ id: String(d?.id?.id || ""), naam: String(d?.name || ""), label: String(d?.label || ""), type: String(d?.type || "") })).filter((d) => UUID.test(d.id));
      if (doe === "apparaten") return js({ ok: true, apparaten: devs });
      const id = String(q.get("id") || "");
      if (!UUID.test(id) || !devs.some((d) => d.id === id)) return js({ ok: false, fout: "Onbekende automaat" }, 400);
      const P = "/api/plugins/telemetry/DEVICE/" + id;
      if (doe === "sleutels") return js({ ok: true, sleutels: ((await tb(P + "/keys/timeseries", "meetwaarden")) || []).filter((k) => typeof k === "string") });
      if (doe === "laatste") return js({ ok: true, waarden: (await tb(P + "/values/timeseries", "laatste waarden")) || {} });
      if (doe === "historie") {
        const keys = String(q.get("keys") || ""), nu = Date.now(), van = Number(q.get("van")), tot = Number(q.get("tot")), agg = String(q.get("agg") || "NONE"), iv = Number(q.get("interval") || 0), lim = Math.min(Math.max(Number(q.get("limit")) || 1000, 1), 5000);
        if (!/^[A-Za-z0-9_.-]{1,100}(,[A-Za-z0-9_.-]{1,100}){0,9}$/.test(keys) || !AGG.has(agg) || !(van > nu - 32 * 864e5) || !(tot > van && tot <= nu + 36e5) || (agg !== "NONE" && !(iv >= 6e4 && iv <= 32 * 864e5))) return js({ ok: false, fout: "Ongeldige vraag" }, 400);
        const u = new URLSearchParams({ keys, startTs: String(Math.round(van)), endTs: String(Math.round(tot)), limit: String(lim), agg });
        if (agg !== "NONE") u.set("interval", String(Math.round(iv)));
        return js({ ok: true, reeks: (await tb(P + "/values/timeseries?" + u, "historie")) || {} });
      }
      return js({ ok: false, fout: "Ongeldige vraag" }, 400);
    } catch (e) { const m = String(e?.message || ""); return js({ ok: false, fout: /^(Popitin|Geen geldig)/.test(m) ? m : "Ophalen lukte niet" }, 502); }
  });
}
