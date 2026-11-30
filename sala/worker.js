// Sala en vivo de Bici Indoor (v210) — Cloudflare Worker + Durable Object.
// Hace de "relevo": cada ciclista manda su posición una vez por segundo y la sala se la pasa a los demás.
// No guarda sesiones ni datos de nadie: solo lo que hace falta mientras dura la sala (quién está, la ruta, la largada),
// y todo se borra solo 12 horas después de creada.
import { DurableObject } from "cloudflare:workers";

const COLORES = ["#ff8c42", "#ffd23f", "#3fb950", "#c77dff", "#ff6b9a", "#4cc9f0", "#f72585", "#b5e48c", "#ffffff", "#ff4d4d"];
const MAX_GENTE = 10, VIDA_MS = 12 * 3600 * 1000, MAX_PAQUETE = 1500000;
const CORS = { "Access-Control-Allow-Origin": "*" };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/sala\/([A-Z0-9]{4,8})$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Hace falta WebSocket", { status: 426, headers: CORS });
      return env.SALA.get(env.SALA.idFromName(m[1])).fetch(req);
    }
    if (url.pathname === "/" || url.pathname === "/ping") return new Response("Sala de Bici Indoor: funcionando", { headers: CORS });
    return new Response("No existe", { status: 404, headers: CORS });
  },
};

export class Sala extends DurableObject {
  async fetch(req) {
    const codigo = new URL(req.url).pathname.split("/").pop();
    const par = new WebSocketPair();
    this.ctx.acceptWebSocket(par[1]);
    par[1].serializeAttachment({ codigo });
    return new Response(null, { status: 101, webSocket: par[0] });
  }

  async meta() { return (await this.ctx.storage.get("meta")) || null; }
  gente(meta, menos) {
    const vistos = new Map();
    for (const ws of this.ctx.getWebSockets()) { if (ws === menos) continue; const a = ws.deserializeAttachment() || {}; if (a.id) vistos.set(a.id, a); }
    return (meta ? meta.gente : []).map(p => ({ id: p.id, nombre: p.nombre, color: p.color, on: vistos.has(p.id), ruta: !!(vistos.get(p.id) || {}).ruta, fin: p.fin || null }));
  }
  manda(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) { /* conexión cerrada */ } }
  atodos(o, menos) { const s = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) { if (ws === menos) continue; const a = ws.deserializeAttachment() || {}; if (!a.id) continue; try { ws.send(s); } catch (e) { } } }
  async avisarGente(meta, menos) { this.atodos({ t: "gente", gente: this.gente(meta, menos) }, menos); }

  async webSocketMessage(ws, raw) {
    let o; try { o = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (o.t === "pos") {   // lo más frecuente: se reenvía tal cual, con quién es
      if (!a.id) return;
      this.atodos({ t: "pos", id: a.id, d: o.d, v: o.v, w: o.w, c: o.c, hr: o.hr, s: o.s }, ws);
      return;
    }
    let meta = await this.meta();
    if (o.t === "hola") {
      const id = String(o.id || "").slice(0, 40), nombre = String(o.nombre || "Ciclista").slice(0, 24);
      if (!id) return this.manda(ws, { t: "error", msg: "Falta el identificador" });
      if (!meta) {
        if (!o.crear) return this.manda(ws, { t: "error", msg: "Esa sala no existe (¿el código está bien?)" });
        const c = o.crear;
        if (c.paquete && JSON.stringify(c.paquete).length > MAX_PAQUETE) c.paquete = null;
        meta = { creador: id, creada: Date.now(), rebufo: !!c.rebufo, ruta: { nombre: String(c.ruta && c.ruta.nombre || ""), total: +(c.ruta && c.ruta.total) || 0 }, largada: null, gente: [] };
        if (c.paquete) await this.ctx.storage.put("paquete", c.paquete);
        await this.ctx.storage.setAlarm(Date.now() + VIDA_MS);
      } else if (o.crear && meta.creador !== id) {
        return this.manda(ws, { t: "error", msg: "Ese código ya está usado por otra sala. Probá crear otra vez." });
      }
      let p = meta.gente.find(x => x.id === id);
      if (!p) {
        if (meta.gente.length >= MAX_GENTE) return this.manda(ws, { t: "error", msg: "La sala está llena" });
        if (meta.largada && Date.now() > meta.largada) return this.manda(ws, { t: "error", msg: "La carrera ya largó: no se puede entrar en el medio" });
        const usados = new Set(meta.gente.map(x => x.color));
        p = { id, nombre, color: COLORES.find(c => !usados.has(c)) || COLORES[meta.gente.length % COLORES.length] };
        meta.gente.push(p);
      } else p.nombre = nombre;
      // si el mismo ciclista se reconecta, se cierra la conexión vieja
      for (const w2 of this.ctx.getWebSockets()) { if (w2 === ws) continue; const b = w2.deserializeAttachment() || {}; if (b.id === id) { w2.serializeAttachment({ codigo: b.codigo }); try { w2.close(4000, "reemplazada"); } catch (e) { } } }
      ws.serializeAttachment({ codigo: a.codigo, id, ruta: !!o.tieneRuta });
      await this.ctx.storage.put("meta", meta);
      this.manda(ws, { t: "sala", yo: id, codigo: a.codigo, creador: meta.creador, rebufo: meta.rebufo, ruta: meta.ruta, largada: meta.largada, ahora: Date.now(), gente: this.gente(meta) });
      await this.avisarGente(meta);
      return;
    }
    if (!a.id || !meta) return;
    if (o.t === "tengoRuta") { ws.serializeAttachment(Object.assign({}, a, { ruta: true })); return this.avisarGente(meta); }
    if (o.t === "pedirRuta") { const p = await this.ctx.storage.get("paquete"); return this.manda(ws, p ? { t: "paquete", p } : { t: "error", msg: "El que creó la sala no mandó la ruta: pedile el archivo" }); }
    if (o.t === "largar") {
      if (a.id !== meta.creador) return this.manda(ws, { t: "error", msg: "Larga el que creó la sala" });
      if (meta.largada && Date.now() < meta.largada + 5000) return;
      meta.largada = Date.now() + 10000; for (const p of meta.gente) p.fin = null;
      await this.ctx.storage.put("meta", meta);
      this.atodos({ t: "largada", at: meta.largada, ahora: Date.now() });
      return;
    }
    if (o.t === "fin") {
      const p = meta.gente.find(x => x.id === a.id); if (!p) return;
      p.fin = { tiempo: +o.tiempo || 0, d: +o.d || 0, completo: !!o.completo };
      await this.ctx.storage.put("meta", meta);
      this.atodos({ t: "fin", id: a.id, fin: p.fin });
      return;
    }
    if (o.t === "chau") {
      meta.gente = meta.gente.filter(x => x.id !== a.id || (meta.largada && x.fin));
      await this.ctx.storage.put("meta", meta);
      ws.serializeAttachment({ codigo: a.codigo });
      try { ws.close(1000, "chau"); } catch (e) { }
      return this.avisarGente(meta, ws);
    }
  }

  async webSocketClose(ws) { const meta = await this.meta(); if (meta) this.atodos({ t: "gente", gente: this.gente(meta, ws) }, ws); }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() { for (const ws of this.ctx.getWebSockets()) { try { ws.close(1001, "sala vencida"); } catch (e) { } } await this.ctx.storage.deleteAll(); }
}
