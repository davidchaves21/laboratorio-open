import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import { getPool } from "@/lib/db";

// GET: uma geração com suas 3 propostas. PUT: salvar edições das propostas
// (o total é recalculado no cliente e conferido aqui: total = qtd × unitário).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const pool = getPool();
  const { rows } = await pool.query(
    "SELECT id, company, segment, ticket, margin, created_at FROM generations WHERE id = $1 AND user_id = $2",
    [params.id, session.sub]
  );
  if (!rows[0]) return NextResponse.json({ error: "Geração não encontrada." }, { status: 404 });
  const props = await pool.query("SELECT data FROM proposals WHERE generation_id = $1 ORDER BY position ASC", [params.id]);
  return NextResponse.json({ generation: rows[0], proposals: props.rows.map((r) => r.data) });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { proposals } = await req.json().catch(() => ({}));
  if (!Array.isArray(proposals) || proposals.length !== 3) {
    return NextResponse.json({ error: "Envie as 3 propostas." }, { status: 400 });
  }
  const pool = getPool();
  const owner = await pool.query("SELECT id FROM generations WHERE id = $1 AND user_id = $2", [params.id, session.sub]);
  if (!owner.rows[0]) return NextResponse.json({ error: "Geração não encontrada." }, { status: 404 });
  for (let i = 0; i < 3; i++) {
    const p = proposals[i];
    p.totalValue = Math.round((Number(p.quantity) * Number(p.unitPrice)) * 100) / 100;
    await pool.query("UPDATE proposals SET data = $1 WHERE generation_id = $2 AND position = $3", [JSON.stringify(p), params.id, i]);
  }
  return NextResponse.json({ ok: true });
}
