// Modo demonstração: tudo fica no localStorage do navegador e as abas
// abertas (mesa, cozinha, painel) se sincronizam via BroadcastChannel.

const CHAVE = 'pedeai:db:v1';
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('pedeai') : null;
const ouvintes = new Set();

const novoId = () => crypto.randomUUID();

function dadosIniciais() {
  const cat = (nome, ordem) => ({ id: novoId(), nome, ordem });
  const lanches = cat('Lanches', 1);
  const porcoes = cat('Porções', 2);
  const bebidas = cat('Bebidas', 3);
  const doces = cat('Sobremesas', 4);
  const p = (categoria, nome, descricao, preco) => ({
    id: novoId(), categoria_id: categoria.id, nome, descricao, preco, disponivel: true,
  });
  return {
    categorias: [lanches, porcoes, bebidas, doces],
    produtos: [
      p(lanches, 'X-Salada da Casa', 'Pão de brioche, blend 160 g, queijo prato, alface, tomate e maionese verde.', 3290),
      p(lanches, 'X-Bacon Defumado', 'Blend 160 g, bacon em tiras, cheddar e cebola caramelizada.', 3690),
      p(lanches, 'Frango Crocante', 'Sobrecoxa empanada, picles, repolho roxo e molho de mel com mostarda.', 3190),
      p(porcoes, 'Batata Rústica', 'Com alecrim, alho e maionese da casa. Serve 2.', 2490),
      p(porcoes, 'Isca de Tilápia', '400 g com molho tártaro e limão.', 4890),
      p(bebidas, 'Refrigerante lata', 'Coca-Cola, Guaraná ou Sprite.', 690),
      p(bebidas, 'Suco natural', 'Laranja, limão, abacaxi com hortelã ou maracujá. 400 ml.', 990),
      p(bebidas, 'Chope pilsen', 'Caneca de 300 ml, bem gelado.', 1190),
      p(doces, 'Petit gâteau', 'Com sorvete de creme e calda de chocolate.', 2290),
    ],
    mesas: Array.from({ length: 8 }, (_, i) => ({ id: novoId(), numero: i + 1 })),
    pedidos: [],
    chamados: [],
  };
}

function ler() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) return JSON.parse(bruto);
  } catch (e) {
    console.error('Pedeaí: dados locais corrompidos, recriando demonstração.', e);
  }
  const db = dadosIniciais();
  localStorage.setItem(CHAVE, JSON.stringify(db));
  return db;
}

function avisar() {
  ouvintes.forEach((fn) => fn());
}

function gravar(alterar) {
  const db = ler();
  const resultado = alterar(db);
  localStorage.setItem(CHAVE, JSON.stringify(db));
  canal?.postMessage('mudou');
  avisar();
  return resultado;
}

canal?.addEventListener('message', avisar);
window.addEventListener('storage', (e) => e.key === CHAVE && avisar());

export const local = {
  modo: 'demo',

  assinar(fn) {
    ouvintes.add(fn);
    return () => ouvintes.delete(fn);
  },

  // Autenticação: no modo demonstração a equipe já está "logada".
  async sessao() { return { email: 'demo@pedeai' }; },
  async entrar() {},
  async sair() {},

  async cardapio() {
    const { categorias, produtos } = ler();
    return { categorias: [...categorias].sort((a, b) => a.ordem - b.ordem), produtos };
  },
  async salvarCategoria(c) {
    return gravar((db) => {
      if (c.id) Object.assign(db.categorias.find((x) => x.id === c.id), c);
      else db.categorias.push({ ...c, id: novoId(), ordem: c.ordem ?? db.categorias.length + 1 });
    });
  },
  async removerCategoria(id) {
    return gravar((db) => {
      db.categorias = db.categorias.filter((c) => c.id !== id);
      db.produtos.forEach((p) => p.categoria_id === id && (p.categoria_id = null));
    });
  },
  async salvarProduto(p) {
    return gravar((db) => {
      if (p.id) Object.assign(db.produtos.find((x) => x.id === p.id), p);
      else db.produtos.push({ disponivel: true, descricao: '', ...p, id: novoId() });
    });
  },
  async removerProduto(id) {
    return gravar((db) => { db.produtos = db.produtos.filter((p) => p.id !== id); });
  },

  async mesas() {
    return [...ler().mesas].sort((a, b) => a.numero - b.numero);
  },
  async criarMesa(numero) {
    return gravar((db) => {
      if (db.mesas.some((m) => m.numero === numero)) throw new Error(`A mesa ${numero} já existe.`);
      db.mesas.push({ id: novoId(), numero });
    });
  },
  async removerMesa(id) {
    return gravar((db) => { db.mesas = db.mesas.filter((m) => m.id !== id); });
  },

  async criarPedido({ mesa, itens, observacao = '' }) {
    return gravar((db) => {
      if (!db.mesas.some((m) => m.numero === mesa)) throw new Error('Mesa inexistente.');
      const linhas = itens.map((i) => {
        const prod = db.produtos.find((p) => p.id === i.produto_id && p.disponivel);
        if (!prod) throw new Error('Um dos produtos ficou indisponível.');
        return { produto_id: prod.id, nome: prod.nome, preco: prod.preco, quantidade: i.quantidade, observacao: i.observacao || '' };
      });
      const pedido = {
        id: novoId(), mesa, itens: linhas, observacao,
        total: linhas.reduce((s, l) => s + l.preco * l.quantidade, 0),
        status: 'novo', fechado: false, criado_em: new Date().toISOString(),
      };
      db.pedidos.push(pedido);
      return pedido.id;
    });
  },
  async pedidosAbertos() {
    return ler().pedidos.filter((p) => !p.fechado);
  },
  async mudarStatus(id, status) {
    return gravar((db) => { db.pedidos.find((p) => p.id === id).status = status; });
  },
  async statusPedidos(ids) {
    return ler().pedidos.filter((p) => ids.includes(p.id) && !p.fechado).map(({ id, status }) => ({ id, status }));
  },
  async fecharConta(mesa) {
    return gravar((db) => {
      db.pedidos.forEach((p) => p.mesa === mesa && (p.fechado = true));
      db.chamados.forEach((c) => c.mesa === mesa && (c.atendido = true));
    });
  },

  async chamar(mesa, tipo) {
    return gravar((db) => {
      if (db.chamados.some((c) => c.mesa === mesa && c.tipo === tipo && !c.atendido)) return;
      db.chamados.push({ id: novoId(), mesa, tipo, atendido: false, criado_em: new Date().toISOString() });
    });
  },
  async chamadosAbertos() {
    return ler().chamados.filter((c) => !c.atendido);
  },
  async atenderChamado(id) {
    return gravar((db) => { db.chamados.find((c) => c.id === id).atendido = true; });
  },

  async reiniciarDemo() {
    localStorage.removeItem(CHAVE);
    ler();
    canal?.postMessage('mudou');
    avisar();
  },
};
