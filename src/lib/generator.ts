import type { Margin } from "./margin";

export type Proposal = {
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalValue: number;
  launchDate: string;
  conclusionDate: string;
  expiration: string;
  benefitId: string;
  benefitDescription: string;
  uses: number;
  renewal: string;
  strategy: string;
  perceivedValue: number;
  perceivedRatio: number;
  analysis: {
    perceivedValue: number;
    unitPrice: number;
    ratio: number;
    creditPerUse: number;
    minPurchase: number;
    grossMarginPct: number;
    grossProfitPerMinPurchase: number;
    netCostPerUse: number;
    note: string;
  };
};

export type GenerationInput = {
  company: string;
  segment: string;
  ticket: number;
  margin: Margin;
};

/**
 * Geração determinística no servidor — sem chave de IA externa.
 * Regras aprovadas por David (2026-12-09):
 * - 3 propostas, estratégias comerciais diferentes, 12 campos cada.
 * - Valor percebido entre 1,5x e 1,6x o preço (alvo 1,55x).
 * - Pelo menos 2 de 3 com múltiplas utilizações.
 * - Descrições diretas, sem frases vagas ("condição especial", "desconto
 *   exclusivo", "vantagem diferenciada") e sem explicar revenda.
 * - Compra mínima por utilização conforme a margem:
 *   Baixa: crédito 8%–12% da compra mínima, mínima 7x–10x o crédito;
 *   Média: mínima 4x–5x o crédito; Alta/Muito alta: mínima até ~1,5x o crédito.
 * - A compra mínima nunca gera benefício que tire o lucro: o lucro bruto da
 *   compra mínima é sempre maior que o custo do crédito.
 */

type Profile = { grossMargin: number; creditPct: number; multiples: number[] };

const PROFILES: Record<Margin, Profile> = {
  // grossMargin = margem bruta típica; creditPct = crédito / compra mínima.
  "Baixa": { grossMargin: 0.18, creditPct: 0.1, multiples: [8, 10, 7] },
  "Média": { grossMargin: 0.4, creditPct: 0.18, multiples: [4.5, 4, 5] },
  "Alta": { grossMargin: 0.7, creditPct: 0.3, multiples: [1.5, 1.5, 1.5] },
  "Muito alta": { grossMargin: 0.83, creditPct: 0.45, multiples: [1.5, 1.5, 1.5] },
};

const EXPIRATIONS = ["Trimestral", "Semestral", "Anual"] as const;

function brl(n: number): string {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function isoPlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const STRATEGIES = [
  {
    key: "credito",
    name: "Crédito de consumo",
    uses: (m: Margin) => (m === "Baixa" ? 10 : m === "Média" ? 5 : m === "Alta" ? 4 : 3),
    quantity: 50,
    expiration: "Trimestral" as const,
    renewal: "Não renova",
    conclusionDays: 30,
    title: (c: string) => `Crédito ${c} — use em várias visitas`,
    benefitId: (c: string) => `credito-${c.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  },
  {
    key: "recorrencia",
    name: "Recorrência e fidelidade",
    uses: (m: Margin) => (m === "Baixa" ? 6 : m === "Média" ? 4 : m === "Alta" ? 6 : 2),
    quantity: 30,
    expiration: "Semestral" as const,
    renewal: "Semestral",
    conclusionDays: 45,
    title: (c: string) => `Pacote Fidelidade ${c}`,
    benefitId: (c: string) => `fidelidade-${c.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  },
  {
    key: "novos-clientes",
    name: "Atrair novos clientes e indicações",
    uses: (_m: Margin) => 2,
    quantity: 100,
    expiration: "Mensal" as const,
    renewal: "Não renova",
    conclusionDays: 60,
    title: (c: string) => `Primeira Experiência ${c}`,
    benefitId: (c: string) => `primeira-${c.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  },
] as const;

export function generateProposals(input: GenerationInput): Proposal[] {
  const company = input.company.trim();
  const segment = input.segment.trim();
  const ticket = Math.max(1, Math.round(input.ticket));
  const profile = PROFILES[input.margin];
  const short = company.split(/\s+/)[0];

  return STRATEGIES.map((s, i) => {
    const multiple = profile.multiples[i];
    // Crédito por utilização ancorado no ticket: crédito = ticket × creditPct,
    // compra mínima = crédito × múltiplo da margem (fica perto do ticket).
    const credit = Math.max(1, Math.round(ticket * profile.creditPct));
    const minPurchase = Math.round(credit * multiple);
    const uses = s.uses(input.margin);
    const perceived = round2(credit * uses);
    const unitPrice = Math.round(perceived / 1.55);
    const ratio = round2(perceived / unitPrice);
    const totalValue = round2(s.quantity * unitPrice);
    const grossProfit = round2(minPurchase * profile.grossMargin);
    // Saldo por utilização: lucro bruto da compra mínima menos o crédito.
    const netCostPerUse = round2(grossProfit - credit);

    const description =
      `${uses} utilizações de ${brl(credit)} em crédito de consumo — ${brl(perceived)} no total. ` +
      `Você paga ${brl(unitPrice)} pelo título e recebe ${brl(perceived)} em crédito para usar em ${segment} na ${company}. ` +
      `Cada utilização vale para uma compra mínima de ${brl(minPurchase)}. Validade ${s.expiration.toLowerCase()}.`;

    const benefitDescription =
      `Título de benefício de ${segment} na ${company}. ` +
      `Você recebe ${uses} utilizações de ${brl(credit)} em crédito de consumo, total de ${brl(perceived)}. ` +
      `Cada utilização exige compra mínima de ${brl(minPurchase)} e pode ser usada uma vez por visita. ` +
      `Validade: ${s.expiration.toLowerCase()}; renovação: ${s.renewal.toLowerCase()}. ` +
      `O crédito não é cumulativo com outras promoções da empresa.`;

    return {
      name: s.title(short),
      description,
      quantity: s.quantity,
      unitPrice,
      totalValue,
      launchDate: isoPlusDays(0),
      conclusionDate: isoPlusDays(s.conclusionDays),
      expiration: s.expiration,
      benefitId: s.benefitId(short),
      benefitDescription,
      uses,
      renewal: s.renewal,
      strategy: s.name,
      perceivedValue: perceived,
      perceivedRatio: ratio,
      analysis: {
        perceivedValue: perceived,
        unitPrice,
        ratio,
        creditPerUse: credit,
        minPurchase,
        grossMarginPct: Math.round(profile.grossMargin * 100),
        grossProfitPerMinPurchase: grossProfit,
        // Saldo por utilização: lucro bruto da compra mínima menos o crédito.
        netCostPerUse,
        note:
          `Margem ${input.margin} (bruta estimada ${Math.round(profile.grossMargin * 100)}%): ` +
          `compra mínima de ${brl(minPurchase)} gera ${brl(grossProfit)} de lucro bruto, ` +
          `acima do crédito de ${brl(credit)} por utilização. Saldo de ${brl(round2(grossProfit - credit))} por uso. ` +
          `Valor percebido ${ratio}x o preço do título.`,
      },
    };
  });
}

export const EXPIRATION_OPTIONS = ["Mensal", "Bimestral", "Trimestral", "Semestral", "Anual", "Dois anos", "Três anos", "Quatro anos", "Cinco anos"];
export const RENEWAL_OPTIONS = ["Mensal", "Bimestral", "Trimestral", "Semestral", "Anual", "Não renova"];
