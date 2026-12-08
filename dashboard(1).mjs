import { getStore } from "@netlify/blobs";

const BATCH = 50;

export default async () => {
  const store = getStore("visits");
  const { blobs } = await store.list();
  const months = {};

  for (let i = 0; i < blobs.length; i += BATCH) {
    const chunk = blobs.slice(i, i + BATCH);
    const entries = await Promise.all(
      chunk.map((b) => store.get(b.key, { type: "json" }).catch(() => null))
    );
    entries.forEach((e, j) => {
      if (!e) return;
      const day = chunk[j].key.slice(0, 10); // key รูปแบบ 2026-12-08/<ts>-<id>
      const m = (months[day.slice(0, 7)] ??= {
        visits: 0, days: {}, vids: new Set(), paths: {}, refs: {}, countries: {},
      });
      const vid = e.vid || (e.user ? `gh:${e.user}` : "unknown"); // log เก่ามี user แทน vid
      m.visits++;
      m.days[day] = (m.days[day] || 0) + 1;
      m.vids.add(`${day}|${vid}`); // คนไม่ซ้ำต่อวัน
      m.paths[e.path] = (m.paths[e.path] || 0) + 1;
      if (e.ref) m.refs[e.ref] = (m.refs[e.ref] || 0) + 1;
      if (e.country) m.countries[e.country] = (m.countries[e.country] || 0) + 1;
    });
  }

  for (const m of Object.values(months)) {
    m.visitors = m.vids.size;
    delete m.vids;
  }

  return Response.json({ months, total: blobs.length }, { headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/dashboard" };
