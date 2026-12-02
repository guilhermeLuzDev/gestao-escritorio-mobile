import { converterMoedaParaNumero } from "./masks";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valida CPF brasileiro incluindo os dois dígitos verificadores (offline).
 */
export function validarCPF(cpfTexto) {
  const cpf = String(cpfTexto || "").replace(/\D/g, "");
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(cpf.charAt(i), 10) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(9), 10)) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(cpf.charAt(i), 10) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  return resto === parseInt(cpf.charAt(10), 10);
}

export function validarEmail(email) {
  return EMAIL_REGEX.test(String(email || "").trim());
}

export function validarTelefone(telefone) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  if (!digitos) return true; // opcional
  return digitos.length === 10 || digitos.length === 11;
}

/**
 * Validação offline do formulário de Material (Cadastro / Edição).
 * Alinhada com MaterialRequest e Material.java do backend:
 * - nome: obrigatório, 2..100 caracteres
 * - descricao: opcional, até 255 caracteres
 * - valor: opcional, >= 0 e <= 99999999.99 (DECIMAL(10,2))
 * - quantidade: obrigatória, inteiro >= 1 e <= 500
 * - categoriaSelecionada: obrigatória
 * - localSelecionado: obrigatório
 */
export function validarFormularioMaterial({
  nome,
  descricao,
  valorTexto,
  quantidade,
  categoriaSelecionada,
  localSelecionado,
  modoEdicao = false,
}) {
  const erros = {};

  const nomeLimpo = String(nome || "").trim();
  if (!nomeLimpo) {
    erros.nome = "Informe o nome do material.";
  } else if (nomeLimpo.length < 2) {
    erros.nome = "O nome deve ter pelo menos 2 caracteres.";
  } else if (nomeLimpo.length > 100) {
    erros.nome = "O nome deve ter no máximo 100 caracteres.";
  }

  const descLimpa = String(descricao || "").trim();
  if (descLimpa.length > 255) {
    erros.descricao = "A descrição deve ter no máximo 255 caracteres.";
  }

  if (valorTexto && String(valorTexto).trim().length > 0) {
    const valorNum = converterMoedaParaNumero(valorTexto);
    if (valorNum === null || isNaN(valorNum) || valorNum < 0) {
      erros.valor = "Informe um valor monetário válido.";
    } else if (valorNum > 99999999.99) {
      erros.valor = "Valor máximo permitido é R$ 99.999.999,99.";
    }
  }

  if (!modoEdicao) {
    const qtdStr = String(quantidade || "").trim();
    const qtdNum = Number(qtdStr);
    if (!qtdStr || !Number.isInteger(qtdNum) || qtdNum < 1) {
      erros.quantidade = "Informe uma quantidade inteira maior que zero.";
    } else if (qtdNum > 500) {
      erros.quantidade = "Limite máximo de 500 unidades por cadastro.";
    }
  }

  if (!categoriaSelecionada?.id) {
    erros.categoria = "Selecione uma categoria.";
  }

  if (!localSelecionado?.id) {
    erros.local = "Selecione um local de armazenamento.";
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    primeiroErro: Object.values(erros)[0] || null,
  };
}

/**
 * Validação offline do formulário de Login.
 */
export function validarFormularioLogin({ email, senha }) {
  const erros = {};
  const emailLimpo = String(email || "").trim();

  if (!emailLimpo) {
    erros.email = "Informe seu e-mail corporativo.";
  } else if (!validarEmail(emailLimpo)) {
    erros.email = "Digite um endereço de e-mail válido.";
  }

  if (!senha || !String(senha).trim()) {
    erros.senha = "Informe sua senha.";
  } else if (String(senha).length < 4) {
    erros.senha = "A senha deve ter pelo menos 4 caracteres.";
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    primeiroErro: Object.values(erros)[0] || null,
  };
}

/**
 * Validação offline do formulário de Cadastro de Usuário.
 */
export function validarFormularioCadastro({ nome, cpf, telefone, email, senha }) {
  const erros = {};
  const nomeLimpo = String(nome || "").trim();

  if (!nomeLimpo) {
    erros.nome = "Informe seu nome completo.";
  } else if (nomeLimpo.length < 3) {
    erros.nome = "O nome deve ter pelo menos 3 caracteres.";
  } else if (nomeLimpo.length > 100) {
    erros.nome = "O nome deve ter no máximo 100 caracteres.";
  }

  const cpfLimpo = String(cpf || "").replace(/\D/g, "");
  if (!cpfLimpo) {
    erros.cpf = "Informe seu CPF.";
  } else if (cpfLimpo.length !== 11) {
    erros.cpf = "O CPF deve conter exatamente 11 dígitos.";
  } else if (!validarCPF(cpfLimpo)) {
    erros.cpf = "CPF inválido. Verifique os dígitos informados.";
  }

  if (telefone && !validarTelefone(telefone)) {
    erros.telefone = "Telefone inválido. Informe DDD + número (10 ou 11 dígitos).";
  }

  const emailLimpo = String(email || "").trim();
  if (!emailLimpo) {
    erros.email = "Informe seu e-mail.";
  } else if (!validarEmail(emailLimpo)) {
    erros.email = "Digite um e-mail válido.";
  } else if (emailLimpo.length > 150) {
    erros.email = "E-mail muito longo (máximo 150 caracteres).";
  }

  if (!senha) {
    erros.senha = "Informe uma senha.";
  } else if (senha.length < 6) {
    erros.senha = "A senha deve ter pelo menos 6 caracteres.";
  } else if (!/[A-Z]/.test(senha)) {
    erros.senha = "A senha deve conter pelo menos uma letra maiúscula.";
  } else if (!/[0-9]/.test(senha)) {
    erros.senha = "A senha deve conter pelo menos um número.";
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    primeiroErro: Object.values(erros)[0] || null,
  };
}

/**
 * Validação offline do formulário de Perfil.
 */
export function validarFormularioPerfil({ nome, email, telefone, cpf, novaSenha }) {
  const erros = {};
  const nomeLimpo = String(nome || "").trim();

  if (!nomeLimpo) {
    erros.nome = "Informe seu nome completo.";
  } else if (nomeLimpo.length < 3) {
    erros.nome = "O nome deve ter pelo menos 3 caracteres.";
  } else if (nomeLimpo.length > 100) {
    erros.nome = "O nome deve ter no máximo 100 caracteres.";
  }

  const emailLimpo = String(email || "").trim();
  if (!emailLimpo) {
    erros.email = "Informe seu e-mail.";
  } else if (!validarEmail(emailLimpo)) {
    erros.email = "Digite um e-mail válido.";
  }

  if (telefone && !validarTelefone(telefone)) {
    erros.telefone = "Digite um telefone válido com DDD.";
  }

  const cpfLimpo = String(cpf || "").replace(/\D/g, "");
  if (cpfLimpo && !validarCPF(cpfLimpo)) {
    erros.cpf = "CPF inválido. Verifique os dígitos.";
  }

  if (novaSenha && novaSenha.length > 0) {
    if (novaSenha.length < 6) {
      erros.novaSenha = "A nova senha deve ter pelo menos 6 caracteres.";
    } else if (!/[A-Z]/.test(novaSenha) || !/[0-9]/.test(novaSenha)) {
      erros.novaSenha = "Inclua ao menos 1 letra maiúscula e 1 número.";
    }
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    primeiroErro: Object.values(erros)[0] || null,
  };
}

/**
 * Validação offline do formulário de Movimentação.
 */
export function validarFormularioMovimentacao({
  localSelecionado,
  observacao,
  patrimoniosLista = [],
}) {
  const erros = {};

  if (!localSelecionado?.id) {
    erros.localDestino = "Selecione o local de destino.";
  } else if (patrimoniosLista.length > 0) {
    const todosNoMesmoDestino = patrimoniosLista.every(
      (p) => p?.local?.id && p.local.id === localSelecionado.id
    );
    if (todosNoMesmoDestino) {
      erros.localDestino =
        patrimoniosLista.length === 1
          ? "O patrimônio já está localizado neste ambiente."
          : "Todos os patrimônios selecionados já estão neste local.";
    }
  }

  const obsLimpa = String(observacao || "").trim();
  if (obsLimpa.length > 500) {
    erros.observacao = "A justificativa deve ter no máximo 500 caracteres.";
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    primeiroErro: Object.values(erros)[0] || null,
  };
}

/**
 * Validação offline do formulário de Manutenção.
 */
export function validarFormularioManutencao({ descricao, patrimonioId }) {
  const erros = {};

  if (!patrimonioId) {
    erros.patrimonio = "Patrimônio não identificado.";
  }

  const descLimpa = String(descricao || "").trim();
  if (!descLimpa) {
    erros.descricao = "Descreva o motivo ou defeito encontrado.";
  } else if (descLimpa.length < 10) {
    erros.descricao = "Forneça mais detalhes (mínimo de 10 caracteres).";
  } else if (descLimpa.length > 500) {
    erros.descricao = "A descrição deve ter no máximo 500 caracteres.";
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    primeiroErro: Object.values(erros)[0] || null,
  };
}
