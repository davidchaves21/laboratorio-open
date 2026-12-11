import bcrypt from "bcryptjs";

// Hash de senha — só usado em rotas Node (login/admin/seed), nunca no
// middleware (Edge Runtime), por isso fica separado de auth.ts.
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function checkPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
