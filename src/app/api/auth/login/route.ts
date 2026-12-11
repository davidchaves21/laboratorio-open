import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getPool } from "@/lib/db";
import { signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { checkPassword } from "@/lib/password";

// NÃO existe rota de cadastro público. Usuários só são criados pelo admin
// em /api/admin/users (painel /admin).
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) {
    return NextResponse.json({ error: "Informe e-mail e senha." }, { status: 400 });
  }
  const { rows } = await getPool().query(
    "SELECT id, email, password_hash, name, role, active FROM users WHERE lower(email)=lower($1)",
    [String(email).trim()]
  );
  const user = rows[0];
  if (!user || !user.active) {
    return NextResponse.json({ error: "E-mail ou senha inválidos." }, { status: 401 });
  }
  if (!(await checkPassword(String(password), user.password_hash))) {
    return NextResponse.json({ error: "E-mail ou senha inválidos." }, { status: 401 });
  }
  const token = await signSession(user);
  cookies().set(SESSION_COOKIE, token, sessionCookieOptions());
  return NextResponse.json({ ok: true, user: { email: user.email, name: user.name, role: user.role } });
}
