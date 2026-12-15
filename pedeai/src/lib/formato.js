const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const dinheiro = (centavos) => brl.format((centavos || 0) / 100);

// "12,90" ou "12.90" -> 1290
export function paraCentavos(texto) {
  const n = Number(String(texto).replace(/\s|R\$/g, '').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export const centavosParaTexto = (c) => (c / 100).toFixed(2).replace('.', ',');

export function minutosDesde(iso, agora = Date.now()) {
  return Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60000));
}

export const STATUS = {
  novo: { rotulo: 'Recebido', proximo: 'preparo', acao: 'Começar preparo' },
  preparo: { rotulo: 'Em preparo', proximo: 'pronto', acao: 'Marcar pronto' },
  pronto: { rotulo: 'Pronto', proximo: 'entregue', acao: 'Entregue na mesa' },
  entregue: { rotulo: 'Entregue', proximo: null, acao: null },
};
