import { verify } from "../../lib/session.js";

// กั้นเฉพาะหน้า dashboard กับ API ส่วนหน้าเว็บอื่นเปิดสาธารณะ
export default async (req, context) => {
  const token = /session=([^;]+)/.exec(req.headers.get("cookie") || "")?.[1];
  const session = await verify(token, Netlify.env.get("SESSION_SECRET"));
  if (session) return context.next();
  return Response.redirect(new URL("/auth/login", req.url), 302);
};

export const config = { path: ["/dashboard.html", "/api/*"] };
