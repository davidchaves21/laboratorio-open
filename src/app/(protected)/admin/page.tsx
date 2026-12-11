"use client";
import { useEffect, useState } from "react";

type User = { id: string; email: string; name: string; role: string; active: boolean; created_at: string };

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/admin/users");
    const data = await res.json().catch(() => ({}));
    if (res.ok) setUsers(data.users || []);
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setError("");
    const res = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, password, role }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Não foi possível criar."); return; }
    setMsg(`Usuário ${data.user.email} criado. Envie as credenciais a ele por um canal seguro.`); setEmail(""); setName(""); setPassword(""); load();
  }

  async function toggle(u: User) {
    await fetch(`/api/admin/users/${u.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !u.active }) });
    load();
  }

  async function resetPassword(u: User) {
    const pw = prompt(`Nova senha para ${u.email} (mínimo 8 caracteres):`);
    if (!pw) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    setMsg(res.ok ? "Senha atualizada." : "Senha inválida (mínimo 8 caracteres).");
  }

  async function remove(u: User) {
    if (!confirm(`Remover ${u.email}?`)) return;
    await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    load();
  }

  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/login"; }

  return (
    <>
      <header className="top">
        <b>OpenClube · Administração</b>
        <nav><a href="/app">Laboratório</a><button onClick={logout}>Sair</button></nav>
      </header>
      <main>
        <h1>Usuários</h1>
        <p className="muted">Somente o administrador cria acessos. Não existe cadastro público — quem não tem acesso deve falar com a OpenClube no WhatsApp (83) 9 8228-5604.</p>
        <div className="card">
          <h2>Criar usuário</h2>
          <form onSubmit={create}>
            <label>Nome</label><input value={name} onChange={(e) => setName(e.target.value)} required />
            <label>E-mail (login)</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label>Senha inicial (mínimo 8 caracteres)</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <label>Papel</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}><option value="user">Usuário</option><option value="admin">Administrador</option></select>
            {error && <p className="error">{error}</p>}
            {msg && <p className="success">{msg}</p>}
            <div style={{ marginTop: 12 }}><button className="primary">Criar usuário</button></div>
          </form>
        </div>
        <div className="card">
          <h2>Usuários cadastrados</h2>
          <table><thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Ativo</th><th>Ações</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active ? "Sim" : "Não"}</td>
            <td><div className="row">
              <button className="ghost" onClick={() => toggle(u)}>{u.active ? "Desativar" : "Ativar"}</button>
              <button className="ghost" onClick={() => resetPassword(u)}>Nova senha</button>
              <button className="ghost" onClick={() => remove(u)}>Remover</button>
            </div></td></tr>
          ))}</tbody></table>
        </div>
      </main>
    </>
  );
}
