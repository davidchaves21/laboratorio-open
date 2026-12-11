export type Margin = "Baixa" | "Média" | "Alta" | "Muito alta";

/** Pré-seleção da margem típica a partir do ramo digitado (editável antes de gerar). */
export function inferMargin(segment: string): Margin {
  const s = segment.toLowerCase();
  if (/(mercadinho|mercado|supermercado|padaria|açougue|hortifruti|aliment)/.test(s)) return "Baixa";
  if (/(certifica|digital|e-cnpj|e-cpf|curso|consultoria|software)/.test(s)) return "Muito alta";
  if (/(academia|servi|salão|estética|clínica|pet|barbearia|advocacia|contabil)/.test(s)) return "Alta";
  return "Média";
}

export const MARGIN_LABELS: Margin[] = ["Baixa", "Média", "Alta", "Muito alta"];
