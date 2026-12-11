import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import { hashPassword as hashPw } from "@/lib/password";
import { getPool } from "@/lib/db";

async function requireAdmin() {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return { error: NextResponse.json({ error: "Não autenticado." }, { status: 401 }) };
  if (session.role !== "admin") return { error: NextResponse.json({ error: "Somente administradores." }, { status: 403 }) };
  return { session };
}

// PATCH: trocar senha, ativar/desativar, mudar nome/papel.
// DELETE: remover usuário (não permite remover a si mesmo).
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error, session } = await requireAdmin();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const sets: string[] = [];
  const values: unknown[] = [];
  if (typeof body.active === "boolean") { values.push(body.active); sets.push(`active = $${values.length}`); }
  if (typeof body.name === "string") { values.push(body.name.trim()); sets.push(`name = $${values.length}`); }
  if (body.role === "admin" || body.role === "user") { values.push(body.role); sets.push(`role = $${values.length}`); }
  if (typeof body.password === "string" && body.password.length >= 8) {
    values.push(await hashPw(body.password)); sets.push(`password_hash = $${values.length}`);
  }
  if (!sets.length) return NextResponse.json({ error: "Nada para atualizar." }, { status: 400 });
  values.push(params.id);
  const { rows } = await getPool().query(
    `UPDATE users SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length} RETURNING id, email, name, role, active`,
    values
  );
  if (!rows[0]) return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  return NextResponse.json({ user: rows[0] });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error, session } = await requireAdmin();
  if (error) return error;
  if (session!.sub === params.id) return NextResponse.json({ error: "Você não pode remover a si mesmo." }, { status: 400 });
  await getPool().query("DELETE FROM users WHERE id = $1", [params.id]);
  return NextResponse.json({ ok: true });
}
