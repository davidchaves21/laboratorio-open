"use client";
import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    if (!res.ok) { setError((await res.json().catch(() => ({}))).error || "Não foi possível entrar."); setBusy(false); return; }
    window.location.href = "/app";
  }

  return (
    <main>
      <div className="card login-wrap">
        <h1>Laboratório de Títulos</h1>
        <p className="muted">OpenClube — acesso restrito. Entre com o login e a senha fornecidos pela OpenClube.</p>
        <form onSubmit={submit}>
          <label>E-mail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <label>Senha</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          {error && <p className="error">{error}</p>}
          <div style={{ marginTop: 16 }}><button className="primary" disabled={busy} style={{ width: "100%" }}>{busy ? "Entrando…" : "Entrar"}</button></div>
        </form>
        {/* Não há cadastro público: o acesso é criado pelo administrador. */}
        <a className="wa" href="https://wa.me/5583982285604" target="_blank" rel="noreferrer">
          Não tem acesso? Fale com a OpenClube no WhatsApp
        </a>
      </div>
    </main>
  );
}
