/**
 * Utilitários de máscaras e formatação (Moeda BRL, CPF, Telefone, Datas).
 */

const MAX_CENTAVOS = 9999999999; // Até R$ 99.999.999,99 (compatível com DECIMAL(10,2))

/**
 * Aplica máscara monetária no padrão brasileiro: "R$ 0,00".
 * Aceita digitação contínua de dígitos (ex.: "125050" -> "R$ 1.250,50").
 * Retorna string vazia se o usuário apagar todos os dígitos.
 */
export function aplicarMascaraMoeda(valorTexto) {
  if (valorTexto === null || valorTexto === undefined) return "";
  const somenteDigitos = String(valorTexto).replace(/\D/g, "");
  if (!somenteDigitos) return "";

  const centavos = Math.min(parseInt(somenteDigitos, 10), MAX_CENTAVOS);
  if (isNaN(centavos)) return "";

  const reais = (centavos / 100).toFixed(2);
  const [parteInteira, parteDecimal] = reais.split(".");
  const inteiraFormatada = parteInteira.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `R$ ${inteiraFormatada},${parteDecimal}`;
}

/**
 * Converte um valor numérico (ex.: 1250.5 ou "1250.50") vindo da API
 * para o formato mascarado "R$ 1.250,50".
 */
export function formatarMoedaDeNumero(valorNumero) {
  if (valorNumero === null || valorNumero === undefined || valorNumero === "") {
    return "";
  }
  const num = Number(valorNumero);
  if (isNaN(num) || num < 0) return "";

  const centavos = Math.min(Math.round(num * 100), MAX_CENTAVOS);
  return aplicarMascaraMoeda(String(centavos));
}

/**
 * Converte o texto mascarado "R$ 1.250,50" para número decimal (1250.5)
 * pronto para envio ao campo BigDecimal do backend.
 * Retorna null se vazio.
 */
export function converterMoedaParaNumero(valorMascarado) {
  if (valorMascarado === null || valorMascarado === undefined) return null;
  const texto = String(valorMascarado).trim();
  if (!texto) return null;

  const somenteDigitos = texto.replace(/\D/g, "");
  if (!somenteDigitos) return null;

  const centavos = Math.min(parseInt(somenteDigitos, 10), MAX_CENTAVOS);
  if (isNaN(centavos)) return null;

  return Number((centavos / 100).toFixed(2));
}

/**
 * Formata número para exibição de preço (retorna null se não informado ou inválido).
 */
export function formatarMoedaExibicao(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const num = Number(valor);
  if (isNaN(num)) return null;
  const formatado = formatarMoedaDeNumero(num);
  return formatado || null;
}

/**
 * Máscara de CPF: 000.000.000-00
 */
export function mascaraCPF(valor) {
  return String(valor || "")
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

/**
 * Máscara de Telefone: (00) 00000-0000 ou (00) 0000-0000
 */
export function mascaraTelefone(valor) {
  const digitos = String(valor || "").replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 10) {
    return digitos
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d{1,4})$/, "$1-$2");
  }
  return digitos
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
}

/**
 * Formata data ISO para dd/MM/yyyy HH:mm em pt-BR.
 */
export function formatarDataHora(dataString) {
  if (!dataString) return "—";
  const data = new Date(dataString);
  if (isNaN(data.getTime())) return "—";
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
