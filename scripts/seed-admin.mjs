import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { config } from "dotenv";

// Cria o primeiro administrador a partir de ADMIN_EMAIL / ADMIN_PASSWORD.
// Rode: npm run db:seed   (depois de aplicar schema.sql e configurar .env)
// Depois do primeiro login, troque a senha no painel /admin.
config({ path: ".env.local" });
config({ path: ".env" });

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const url = process.env.DATABASE_URL;

if (!url) { console.error("DATABASE_URL não configurada."); process.exit(1); }
if (!email || password.length < 8) {
  console.error("Defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 8 caracteres) no .env.");
  process.exit(1);
}

const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
const hash = await bcrypt.hash(password, 12);
const { rows } = await pool.query(
  `INSERT INTO users (email, password_hash, name, role)
   VALUES ($1, $2, 'Administrador', 'admin')
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin', active = TRUE
   RETURNING id, email, role`,
  [email, hash]
);
console.log("Admin pronto:", rows[0]);
await pool.end();
