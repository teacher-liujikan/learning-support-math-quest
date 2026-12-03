// 學習扶助闖關地圖：Cloudflare Worker 版
// 網頁和資料都在這個 Worker。學生：/　老師後台：/?mode=teacher
import { DurableObject } from "cloudflare:workers";
import PAGE from "./page.html";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" && request.method === "POST") {
      const len = Number(request.headers.get("content-length") || 0);
      if (len > 200000) return json({ error: "資料太大" }, 413);
      return env.STORE.get(env.STORE.idFromName("main")).fetch(request);
    }
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer" } });
    }
    if (url.pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });
    return new Response("找不到這個頁面", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("xuefu-quest:" + text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const clean = (s, n) => String(s == null ? "" : s).slice(0, n);

export class QuestStore extends DurableObject {
  async checkPin(pin) {
    const st = this.ctx.storage;
    const lock = (await st.get("lock")) || { n: 0, until: 0 };
    if (Date.now() < lock.until) throw new Error("密碼錯太多次，請 5 分鐘後再試");
    const saved = await st.get("pin");
    if (!saved) throw new Error("還沒設定老師密碼");
    if ((await sha256(clean(pin, 64))) !== saved) {
      lock.n += 1;
      if (lock.n >= 8) { lock.n = 0; lock.until = Date.now() + 5 * 60 * 1000; }
      await st.put("lock", lock);
      throw new Error("密碼不對");
    }
    if (lock.n) await st.put("lock", { n: 0, until: 0 });
  }

  async listSessions(prefix) {
    const out = [];
    let start = prefix;
    for (;;) {
      const page = await this.ctx.storage.list({ prefix, start, limit: 500 });
      let last = null;
      for (const [k, v] of page) { out.push(v); last = k; }
      if (page.size < 500) break;
      start = last + "\u0000";
    }
    return out;
  }

  async handle(b) {
    const st = this.ctx.storage;
    switch (b.action) {
      case "save": {
        const s = b.session;
        if (!s || typeof s !== "object") throw new Error("沒有資料");
        const id = clean(s.id, 40), student = clean(s.student, 20);
        if (!/^[A-Za-z0-9]+$/.test(id) || !student || student.includes(":")) throw new Error("資料格式不對");
        if (JSON.stringify(s).length > 120000) throw new Error("資料太大");
        await st.put(`s:${student}:${id}`, s);
        return "ok";
      }
      case "mine": {
        const student = clean(b.student, 20);
        if (!student || student.includes(":")) return [];
        return this.listSessions(`s:${student}:`);
      }
      case "all":
        await this.checkPin(b.pin);
        return this.listSessions("s:");
      case "open":
        return (await st.get("open")) || null;
      case "setOpen": {
        await this.checkPin(b.pin);
        const map = {};
        for (const [k, v] of Object.entries(b.map || {})) {
          if (Array.isArray(v)) map[clean(k, 20)] = v.slice(0, 60).map((x) => clean(x, 20));
        }
        await st.put("open", map);
        return "ok";
      }
      case "pinStatus":
        return !!(await st.get("pin"));
      case "setPin": {
        if (await st.get("pin")) throw new Error("密碼已經設定過了");
        const pin = clean(b.pin, 64);
        if (pin.length < 4) throw new Error("密碼至少要 4 個字");
        await st.put("pin", await sha256(pin));
        return "ok";
      }
      case "changePin": {
        await this.checkPin(b.pin);
        const pin = clean(b.newPin, 64);
        if (pin.length < 4) throw new Error("密碼至少要 4 個字");
        await st.put("pin", await sha256(pin));
        return "ok";
      }
      default:
        throw new Error("不認得的動作");
    }
  }

  async fetch(request) {
    try {
      const body = await request.json();
      return json({ result: await this.handle(body) });
    } catch (e) {
      return json({ error: (e && e.message) || "發生錯誤" }, 400);
    }
  }
}
