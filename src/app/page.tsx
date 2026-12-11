export default function Home() {
  return (
    <main>
      <div className="card" style={{ maxWidth: 560, margin: "72px auto" }}>
        <h1>Laboratório de Títulos — OpenClube</h1>
        <p className="muted">Ferramenta profissional de inteligência comercial para reuniões. Acesso restrito a usuários cadastrados pela OpenClube.</p>
        <a href="/login"><button className="primary">Entrar</button></a>
      </div>
    </main>
  );
}
