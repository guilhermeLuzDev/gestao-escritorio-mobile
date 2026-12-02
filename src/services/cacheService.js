import AsyncStorage from "@react-native-async-storage/async-storage";

export const CACHE_KEYS = {
  MATERIAIS: "@cache_materiais_v1",
  PATRIMONIOS: "@cache_patrimonios_v1",
  CATEGORIAS: "@cache_categorias_v1",
  LOCAIS: "@cache_locais_v1",
  MOVIMENTACOES: "@cache_movimentacoes_v1",
  PENDENTES_MOV: "@cache_pendentes_mov_v1",
  PENDENTES_MANUT: "@cache_pendentes_manut_v1",
  NOTIFICACOES: "@cache_notificacoes_v1",
  AUDITORIA: "@cache_auditoria_v1",
  PERFIL: "@cache_perfil_v1",
  materialDetalhe: (id) => `@cache_material_detalhe_${id}_v1`,
  manutencoesMaterial: (id) => `@cache_manutencoes_material_${id}_v1`,
  movimentacoesPatrimonio: (id) => `@cache_movimentacoes_pat_${id}_v1`,
};

/**
 * Identifica se um erro do Axios foi causado por falta de conectividade / servidor inacessível.
 */
export function isErroDeConexao(error) {
  if (!error) return false;
  if (!error.response) return true;
  if (error.code === "ECONNABORTED" || error.code === "ERR_NETWORK") return true;
  if (
    typeof error.message === "string" &&
    (error.message.includes("Network Error") || error.message.includes("timeout"))
  ) {
    return true;
  }
  return false;
}

/**
 * Salva dados no AsyncStorage junto com o timestamp da sincronização.
 */
export async function salvarCache(chave, dados) {
  try {
    const envelope = {
      data: dados,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(chave, JSON.stringify(envelope));
  } catch (e) {
    console.warn("Falha ao gravar cache local:", chave, e?.message);
  }
}

/**
 * Recupera dados e metadados do cache local.
 * Retorna { data, updatedAt } ou null caso não exista cache salvo.
 */
export async function lerCache(chave) {
  try {
    const bruto = await AsyncStorage.getItem(chave);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto);
    if (parsed && Object.prototype.hasOwnProperty.call(parsed, "data")) {
      return parsed;
    }
    return { data: parsed, updatedAt: null };
  } catch (e) {
    console.warn("Falha ao ler cache local:", chave, e?.message);
    return null;
  }
}

/**
 * Indexa e salva a lista consolidada de patrimônios a partir dos materiais carregados,
 * possibilitando consulta offline na busca e no scanner de QR Code.
 */
export async function atualizarIndicePatrimoniosDeMateriais(materiais = []) {
  if (!Array.isArray(materiais) || materiais.length === 0) return;

  const mapa = new Map();
  const existente = await lerCache(CACHE_KEYS.PATRIMONIOS);
  if (Array.isArray(existente?.data)) {
    existente.data.forEach((p) => {
      if (p?.id) mapa.set(p.id, p);
    });
  }

  materiais.forEach((mat) => {
    if (!mat || !Array.isArray(mat.patrimonios)) return;
    const resumoMaterial = {
      id: mat.id,
      nome: mat.nome,
      descricao: mat.descricao,
      valor: mat.valor,
      imagem: mat.imagem,
      quantidade: mat.quantidade,
      categoria: mat.categoria,
      local: mat.local,
    };

    mat.patrimonios.forEach((pat) => {
      if (!pat?.id) return;
      mapa.set(pat.id, {
        ...pat,
        material: pat.material || resumoMaterial,
        local: pat.local || mat.local,
      });
    });
  });

  await salvarCache(CACHE_KEYS.PATRIMONIOS, Array.from(mapa.values()));
}

/**
 * Busca um patrimônio no cache local por código patrimonial (ex.: PAT-000012) ou qrCode.
 */
export async function buscarPatrimonioOffline(codigoOuQr) {
  const termo = String(codigoOuQr || "").trim().toUpperCase();
  if (!termo) return null;

  const cachePats = await lerCache(CACHE_KEYS.PATRIMONIOS);
  if (Array.isArray(cachePats?.data)) {
    const encontrado = cachePats.data.find(
      (p) =>
        String(p?.codigoPatrimonio || "").toUpperCase() === termo ||
        String(p?.qrCode || "").toUpperCase() === termo
    );
    if (encontrado) return encontrado;
  }

  const cacheMats = await lerCache(CACHE_KEYS.MATERIAIS);
  if (Array.isArray(cacheMats?.data)) {
    for (const mat of cacheMats.data) {
      const pat = (mat.patrimonios || []).find(
        (p) =>
          String(p?.codigoPatrimonio || "").toUpperCase() === termo ||
          String(p?.qrCode || "").toUpperCase() === termo
      );
      if (pat) {
        return {
          ...pat,
          material: pat.material || mat,
          local: pat.local || mat.local,
        };
      }
    }
  }

  return null;
}

/**
 * Filtra lista de materiais em memória (usado como fallback offline na HomeScreen).
 */
export function filtrarMateriaisLocalmente(
  materiais = [],
  nome = "",
  idCategoria = null,
  idLocal = null
) {
  const termo = String(nome || "").trim().toLowerCase();

  return materiais.filter((item) => {
    if (idCategoria && item.categoria?.id !== idCategoria) {
      return false;
    }
    if (idLocal) {
      const localMaterialBate = item.local?.id === idLocal;
      const algumPatrimonioBate = (item.patrimonios || []).some(
        (p) => p.local?.id === idLocal
      );
      if (!localMaterialBate && !algumPatrimonioBate) return false;
    }
    if (termo) {
      const nomeBate = String(item.nome || "").toLowerCase().includes(termo);
      const descBate = String(item.descricao || "").toLowerCase().includes(termo);
      const patBate = (item.patrimonios || []).some((p) =>
        String(p.codigoPatrimonio || "").toLowerCase().includes(termo)
      );
      if (!nomeBate && !descBate && !patBate) return false;
    }
    return true;
  });
}

/**
 * Formata o horário de atualização do cache para exibição no banner offline.
 */
export function formatarHoraCache(isoString) {
  if (!isoString) return "";
  const data = new Date(isoString);
  if (isNaN(data.getTime())) return "";
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
