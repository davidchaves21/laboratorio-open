import { Pool } from "pg";

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL não configurada");
    pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false }, max: 5 });
  }
  return pool;
}

export type DbUser = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: "admin" | "user";
  active: boolean;
};
