# Laboratório de Títulos — OpenClube (versão implantável)

Aplicação independente do Laboratório de Títulos, pronta para publicar em
**openclubetech.com.br** na **Vercel**, com banco **Postgres online** (Neon ou
Supabase) e **acesso fechado**: só entra quem tem login e senha criados pelo
administrador. Não existe cadastro público.

## O que está incluído

- **Login obrigatório** em todas as páginas e rotas (`src/middleware.ts`).
  Sem login, o visitante é redirecionado para `/login`.
- **Sem cadastro público:** não há rota nem botão de cadastro. Na tela de
  login aparece “Não tem acesso? Fale com a OpenClube no WhatsApp”, com link
  para https://wa.me/5583982285604.
- **Painel do administrador** (`/admin`, só `role = admin`): criar, ativar/
  desativar, trocar senha e remover usuários. Senhas com hash bcrypt e
  sessão em cookie HTTP-only (JWT, 12h).
- **Laboratório** (`/app`): empresa, ramo/produtos/serviços, ticket médio e
  margem típica (Baixa/Média/Alta/Muito alta, pré-selecionada pelo ramo e
  editável). Geração **determinística no servidor**, sem chave de IA externa
  (`src/lib/generator.ts`), seguindo as regras aprovadas por David:
  3 propostas com estratégias diferentes, 12 campos cada, valor percebido
  1,5x–1,6x o preço (alvo 1,55x), pelo menos 2 de 3 com múltiplas utilizações,
  descrições diretas sem frases vagas e sem explicar revenda, compra mínima
  conforme a margem (Baixa 7x–10x o crédito e crédito 8%–12% da compra mínima;
  Média 4x–5x; Alta/Muito alta até ~1,5x), análise financeira interna
  separada, edição com recálculo do total, copiar proposta e histórico por
  usuário.
- **Banco Postgres:** tabelas `users`, `generations` e `proposals` (`schema.sql`).

## Stack

Next.js 14 (App Router) + API Routes + `pg` + `bcryptjs` + `jose` (JWT).
Escolhida porque a Vercel é a plataforma nativa do Next.js: deploy por Git,
variáveis de ambiente no painel, e o App Router já traz middleware de
proteção e API Routes sem servidor separado.

## 1. Criar o banco (Neon ou Supabase)

1. Crie um projeto Postgres no [Neon](https://neon.tech) ou no
   [Supabase](https://supabase.com) (plano gratuito serve para começar).
2. Copie a **connection string** (URI do Postgres). No Neon, ative SSL; no
   Supabase, use a string de conexão (porta 5432, com `?sslmode=require`).
3. No SQL Editor do provedor, rode todo o conteúdo de `schema.sql`.

## 2. Rodar localmente

```bash
cd openclube-deploy
cp .env.example .env.local   # preencha DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run db:seed              # cria o primeiro administrador
npm run dev                  # http://localhost:3000
```

Gere o segredo com: `openssl rand -base64 32`

> Nunca commite `.env` / `.env.local` nem senhas reais. Eles já estão no
> `.gitignore`. Troque a senha do admin depois do primeiro login.

## 3. Publicar na Vercel

1. Suba este diretório para um repositório Git (GitHub/GitLab/Bitbucket).
2. Na Vercel: **Add New → Project → importe o repositório**. Framework:
   Next.js (detectado automaticamente). Não é preciso comando de build
   personalizado.
3. Em **Settings → Environment Variables**, configure (Production):
   - `DATABASE_URL` — connection string do banco (com `sslmode=require`)
   - `JWT_SECRET` — segredo longo e aleatório
   - `ADMIN_EMAIL` e `ADMIN_PASSWORD` — só para o seed inicial
   - `NEXT_PUBLIC_APP_URL` — `https://openclubetech.com.br`
4. Deploy. Depois, rode o seed uma vez apontando para o mesmo banco
   (localmente, com o `.env.local` preenchido: `npm run db:seed`), ou crie
   o admin direto no SQL com um hash bcrypt.
5. Faça login com o admin, troque a senha dele e crie os usuários no
   painel `/admin`. **Remova `ADMIN_PASSWORD` das variáveis da Vercel**
   depois do seed.

## 4. Apontar o domínio openclubetech.com.br

1. Na Vercel: **Settings → Domains → Add** `openclubetech.com.br` e
   `www.openclubetech.com.br`.
2. A Vercel mostra os registros DNS. No painel do registrador do domínio,
   crie:
   - `A` `@` → `76.76.21.21` (IP da Vercel — confirme o valor exibido no painel)
   - `CNAME` `www` → `cname.vercel-dns.com`
   - ou, se o registrador permitir, os nameservers indicados pela Vercel.
3. Aguarde a propagação (minutos a poucas horas). O certificado HTTPS é
   emitido automaticamente pela Vercel.
4. Confira que `https://openclubetech.com.br/login` abre a tela de login e
   que `/app` sem login redireciona para `/login`.

## 5. Teste de validação — mercadinho

1. Entre com um usuário criado pelo admin.
2. Gere: empresa **Mercadinho Bom Preço**, ramo **mercadinho e alimentos**,
   ticket **R$ 90**, margem **Baixa** (deve vir pré-selecionada).
3. Esperado: créditos de ~R$ 9 por utilização, compra mínima de R$ 63 a
   R$ 90 (7x–10x o crédito), valor percebido 1,5x–1,6x o preço
   (ex.: 10 utilizações de R$ 9 = R$ 90 percebidos, preço ~R$ 58),
   pelo menos 2 propostas com múltiplas utilizações e análise interna
   mostrando lucro bruto da compra mínima acima do crédito.
4. **Reprova** se aparecer benefício grande sobre compra pequena
   (ex.: R$ 60 de benefício numa compra de R$ 90).

## Estrutura

```
openclube-deploy/
├── schema.sql                  # tabelas users, generations, proposals
├── scripts/seed-admin.mjs      # cria o primeiro admin (ADMIN_EMAIL/PASSWORD)
├── src/
│   ├── middleware.ts           # protege tudo; só /login e /api/auth são públicos
│   ├── lib/
│   │   ├── db.ts               # pool Postgres
│   │   ├── auth.ts             # JWT (cookie HTTP-only) + bcrypt
│   │   ├── margin.ts           # inferência da margem pelo ramo
│   │   └── generator.ts        # geração determinística das 3 propostas
│   └── app/
│       ├── login/page.tsx      # login + link de WhatsApp, sem cadastro
│       ├── (protected)/app/page.tsx    # Laboratório + histórico
│       ├── (protected)/admin/page.tsx  # painel de usuários
│       └── api/
│           ├── auth/login|logout|me
│           ├── generations/            # gerar, listar, abrir, salvar edições
│           └── admin/users/            # CRUD de usuários (só admin)
├── .env.example
├── vercel.json
└── README.md
```
