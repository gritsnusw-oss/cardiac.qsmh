// บันทึกการเข้าชมหน้าเว็บสาธารณะ โดยไม่เก็บ IP ดิบและไม่ใช้ cookie
const BOT = /bot|crawl|spider|slurp|preview|monitor|curl|wget|headless|lighthouse/i;

export default async (req, context) => {
  const res = await context.next();

  const ua = req.headers.get("user-agent") || "";
  const isPage = (req.headers.get("accept") || "").includes("text/html");
  if (req.method !== "GET" || res.status !== 200 || !isPage || BOT.test(ua)) return res;

  const secret = Netlify.env.get("SESSION_SECRET");
  const now = new Date();
  const day = now.toISOString().slice(0, 10);

  // id นิรนามที่เปลี่ยนทุกวัน (hash ของ IP+UA+วันที่+secret) ใช้นับจำนวนคนไม่ซ้ำต่อวัน
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${context.ip}|${ua}|${day}|${secret}`)
  );
  const vid = [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");

  // เก็บเฉพาะ referrer ที่มาจากเว็บอื่น และเก็บแค่ชื่อโดเมน
  let ref = "";
  try {
    const h = new URL(req.headers.get("referer") || "").hostname;
    if (h && h !== new URL(req.url).hostname) ref = h;
  } catch {}

  context.waitUntil(
    fetch(new URL("/internal/log", req.url), {
      method: "POST",
      headers: { "x-log-secret": secret, "Content-Type": "application/json" },
      body: JSON.stringify({
        ts: now.getTime(),
        path: new URL(req.url).pathname,
        ref,
        country: context.geo?.country?.code || "",
        vid,
      }),
    }).catch(() => {})
  );

  return res;
};

export const config = {
  path: "/*",
  excludedPath: ["/internal/*", "/auth/*", "/api/*", "/dashboard.html"],
};
