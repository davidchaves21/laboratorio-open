import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";

async function requireAdmin() {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return { error: NextResponse.json({ error: "Não autenticado." }, { status: 401 }) };
  if (session.role !== "admin") return { error: NextResponse.json({ error: "Somente administradores." }, { status: 403 }) };
  return { session };
}

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const { getPool } = await import("@/lib/db");
  const { rows } = await getPool().query(
    "SELECT id, email, name, role, active, created_at FROM users ORDER BY created_at ASC"
  );
  return NextResponse.json({ users: rows });
}

export async function POST(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { email, name, password, role } = await req.json().catch(() => ({}));
  if (!email || !password || String(password).length < 8) {
    return NextResponse.json({ error: "Informe e-mail e senha com no mínimo 8 caracteres." }, { status: 400 });
  }
  const { hashPassword } = await import("@/lib/password");
  const { getPool } = await import("@/lib/db");
  try {
    const { rows } = await getPool().query(
      "INSERT INTO users (email, password_hash, name, role) VALUES ($1,$2,$3,$4) RETURNING id, email, name, role, active, created_at",
      [String(email).trim().toLowerCase(), await hashPassword(String(password)), String(name || "").trim(), role === "admin" ? "admin" : "user"]
    );
    return NextResponse.json({ user: rows[0] }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("duplicate key")) return NextResponse.json({ error: "Já existe um usuário com esse e-mail." }, { status: 409 });
    return NextResponse.json({ error: "Não foi possível criar o usuário." }, { status: 500 });
  }
}
