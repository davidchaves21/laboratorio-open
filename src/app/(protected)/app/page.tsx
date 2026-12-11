"use client";
import { useEffect, useState } from "react";

type Margin = "Baixa" | "Média" | "Alta" | "Muito alta";
type Proposal = {
  name: string; description: string; quantity: number; unitPrice: number; totalValue: number;
  launchDate: string; conclusionDate: string; expiration: string; benefitId: string;
  benefitDescription: string; uses: number; renewal: string; strategy: string;
  perceivedValue: number; perceivedRatio: number;
  analysis: { note: string; ratio: number; creditPerUse: number; minPurchase: number };
};
type Generation = { id: string; company: string; segment: string; ticket: number; margin: Margin; created_at: string };

function inferMargin(segment: string): Margin {
  const s = segment.toLowerCase();
  if (/(mercadinho|mercado|supermercado|padaria|açougue|hortifruti|aliment)/.test(s)) return "Baixa";
  if (/(certifica|digital|e-cnpj|e-cpf|curso|consultoria|software)/.test(s)) return "Muito alta";
  if (/(academia|servi|salão|estética|clínica|pet|barbearia|advocacia|contabil)/.test(s)) return "Alta";
  return "Média";
}

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function AppPage() {
  const [me, setMe] = useState<{ name: string; role: string } | null>(null);
  const [company, setCompany] = useState("");
  const [segment, setSegment] = useState("");
  const [ticket, setTicket] = useState("");
  const [margin, setMargin] = useState<Margin>("Média");
  const [marginTouched, setMarginTouched] = useState(false);
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [history, setHistory] = useState<Generation[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setMe(d.user)).catch(() => {});
    fetch("/api/generations").then((r) => r.json()).then((d) => setHistory(d.generations || [])).catch(() => {});
  }, []);

  function onSegment(v: string) {
    setSegment(v);
    if (!marginTouched) setMargin(inferMargin(v));
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setSaved("");
    const res = await fetch("/api/generations", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ company, segment, ticket: Number(ticket), margin }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || "Não foi possível gerar."); return; }
    setProposals(data.proposals); setGenerationId(data.generation.id);
    setHistory((h) => [data.generation, ...h]);
  }

  async function openGeneration(id: string) {
    const res = await fetch(`/api/generations/${id}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok) { setProposals(data.proposals); setGenerationId(id); setCompany(data.generation.company); setSegment(data.generation.segment); setTicket(String(data.generation.ticket)); setMargin(data.generation.margin); window.scrollTo({ top: 0 }); }
  }

  function edit(i: number, field: keyof Proposal, value: string | number) {
    setProposals((prev) => prev!.map((p, idx) => {
      if (idx !== i) return p;
      const next = { ...p, [field]: value } as Proposal;
      if (field === "quantity" || field === "unitPrice") next.totalValue = Math.round(Number(next.quantity) * Number(next.unitPrice) * 100) / 100;
      return next;
    }));
  }

  async function saveEdits() {
    if (!generationId || !proposals) return;
    setSaved("");
    const res = await fetch(`/api/generations/${generationId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proposals }) });
    setSaved(res.ok ? "Alterações salvas." : "Não foi possível salvar as alterações.");
  }

  function copyProposal(p: Proposal) {
    const text = [
      p.name, p.description, `Quantidade ofertada: ${p.quantity}`, `Valor unitário: ${brl(p.unitPrice)}`,
      `Valor total: ${brl(p.totalValue)}`, `Lançamento: ${p.launchDate}`, `Conclusão: ${p.conclusionDate}`,
      `Expiração: ${p.expiration}`, `Benefício: ${p.benefitId}`, p.benefitDescription,
      `Quantidade de uso: ${p.uses}`, `Renovação: ${p.renewal}`,
    ].join("\n");
    navigator.clipboard.writeText(text).catch(() => {});
    setSaved("Proposta copiada.");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <>
      <header className="top">
        <b>OpenClube · Laboratório de Títulos</b>
        <nav>
          {me?.role === "admin" && <a href="/admin">Administração</a>}
          <a href="/app">Laboratório</a>
          <button onClick={logout}>Sair</button>
        </nav>
      </header>
      <main>
        <h1>Laboratório de Títulos</h1>
        <p className="muted">Informe os dados da empresa e receba 3 propostas de títulos de benefícios, prontas para avaliação e cadastro na plataforma.</p>

        <div className="card">
          <form onSubmit={generate}>
            <label>Nome da empresa</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} required placeholder="Ex.: Mercadinho Bom Preço" />
            <label>Produtos, serviços ou ramo de atividade</label>
            <input value={segment} onChange={(e) => onSegment(e.target.value)} required placeholder="Ex.: mercadinho e alimentos" />
            <label>Ticket médio (R$)</label>
            <input type="number" min="1" step="0.01" value={ticket} onChange={(e) => setTicket(e.target.value)} required placeholder="Ex.: 90" />
            <label>Margem típica do negócio</label>
            <select value={margin} onChange={(e) => { setMargin(e.target.value as Margin); setMarginTouched(true); }}>
              {(["Baixa", "Média", "Alta", "Muito alta"] as Margin[]).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <p className="muted">A margem é pré-selecionada pelo ramo e pode ser ajustada antes de gerar. Preço, quantidade e benefício são definidos pela aplicação.</p>
            {error && <p className="error">{error}</p>}
            <button className="primary" disabled={busy}>{busy ? "Gerando…" : "Gerar 3 propostas"}</button>
          </form>
        </div>

        {saved && <p className="success">{saved}</p>}

        {proposals && (
          <>
            <div className="row" style={{ marginBottom: 12 }}>
              <button className="primary" onClick={saveEdits}>Salvar edições</button>
              <span className="muted">Editar valor unitário ou quantidade recalcula o valor total.</span>
            </div>
            <div className="grid">
              {proposals.map((p, i) => (
                <div className="card" key={i}>
                  <span className="badge">{p.strategy}</span>
                  <h2 style={{ marginTop: 8 }}>{p.name}</h2>
                  <p>{p.description}</p>
                  <p><b>Valor percebido:</b> {brl(p.perceivedValue)} ({p.perceivedRatio}x o preço)</p>
                  <label>Valor unitário (R$)</label>
                  <input type="number" min="1" step="0.01" value={p.unitPrice} onChange={(e) => edit(i, "unitPrice", Number(e.target.value))} />
                  <label>Quantidade ofertada</label>
                  <input type="number" min="1" value={p.quantity} onChange={(e) => edit(i, "quantity", Number(e.target.value))} />
                  <p><b>Valor total:</b> {brl(p.totalValue)}</p>
                  <p className="muted">Lançamento {p.launchDate} · Conclusão {p.conclusionDate} · Expiração {p.expiration} · Renovação {p.renewal} · Usos {p.uses}</p>
                  <label>Descrição do benefício</label>
                  <textarea rows={5} value={p.benefitDescription} onChange={(e) => edit(i, "benefitDescription", e.target.value)} />
                  <div className="analysis"><b>Análise interna (não vai para o consumidor):</b><br />{p.analysis.note}</div>
                  <div className="row" style={{ marginTop: 12 }}>
                    <button className="ghost" onClick={() => copyProposal(p)}>Copiar proposta</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="card">
          <h2>Histórico</h2>
          {history.length === 0 ? <p className="muted">Nenhuma geração ainda.</p> : (
            <table><thead><tr><th>Empresa</th><th>Ramo</th><th>Ticket</th><th>Margem</th><th>Data</th><th></th></tr></thead>
            <tbody>{history.map((g) => (
              <tr key={g.id}><td>{g.company}</td><td>{g.segment}</td><td>{brl(Number(g.ticket))}</td><td>{g.margin}</td><td>{new Date(g.created_at).toLocaleDateString("pt-BR")}</td><td><button className="ghost" onClick={() => openGeneration(g.id)}>Abrir</button></td></tr>
            ))}</tbody></table>
          )}
        </div>
      </main>
      <footer>OpenClube — Mais que um clube, uma plataforma de oportunidades exclusivas.</footer>
    </>
  );
}
