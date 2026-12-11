import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { generateProposals } from "@/lib/generator";
import type { Margin } from "@/lib/margin";

const MARGINS: Margin[] = ["Baixa", "Média", "Alta", "Muito alta"];

export async function GET() {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { rows } = await getPool().query(
    "SELECT id, company, segment, ticket, margin, created_at FROM generations WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
    [session.sub]
  );
  return NextResponse.json({ generations: rows });
}

export async function POST(req: Request) {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const company = String(body.company || "").trim();
  const segment = String(body.segment || "").trim();
  const ticket = Number(body.ticket);
  const margin = body.margin as Margin;
  if (!company || !segment || !Number.isFinite(ticket) || ticket <= 0 || !MARGINS.includes(margin)) {
    return NextResponse.json({ error: "Informe empresa, ramo, ticket médio válido e margem." }, { status: 400 });
  }
  const proposals = generateProposals({ company, segment, ticket, margin });
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "INSERT INTO generations (user_id, company, segment, ticket, margin) VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at",
      [session.sub, company, segment, ticket, margin]
    );
    const generationId = rows[0].id;
    for (let i = 0; i < proposals.length; i++) {
      await client.query("INSERT INTO proposals (generation_id, position, data) VALUES ($1,$2,$3)", [
        generationId, i, JSON.stringify(proposals[i]),
      ]);
    }
    await client.query("COMMIT");
    return NextResponse.json({ generation: { id: generationId, company, segment, ticket, margin, created_at: rows[0].created_at }, proposals }, { status: 201 });
  } catch (e) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Não foi possível salvar a geração." }, { status: 500 });
  } finally {
    client.release();
  }
}
