// Modo demonstração: tudo fica no localStorage do navegador e as abas
// abertas (mesa, cozinha, painel) se sincronizam via BroadcastChannel.
// Cada restaurante tem a sua própria "base" local, como no Supabase.

const PREFIXO = 'pedeai:v2:';
const CHAVE_LISTA = `${PREFIXO}restaurantes`;
const chaveDb = (slug) => `${PREFIXO}db:${slug}`;

const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('pedeai') : null;
const ouvintes = new Set();
const novoId = () => crypto.randomUUID();

function avisar() {
  ouvintes.forEach((fn) => fn());
}
canal?.addEventListener('message', avisar);
window.addEventListener('storage', (e) => e.key?.startsWith(PREFIXO) && avisar());

function publicar() {
  canal?.postMessage('mudou');
  avisar();
}

function lerJson(chave, padrao) {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : padrao;
  } catch (e) {
    console.error('Pedeaí: dados locais corrompidos em', chave, e);
    return padrao;
  }
}

function cardapioExemplo() {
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
  };
}

function novaBase(id, slug, nome) {
  return {
    info: { id, slug, nome },
    ...cardapioExemplo(),
    mesas: Array.from({ length: 8 }, (_, i) => ({ id: novoId(), numero: i + 1 })),
    pedidos: [],
    chamados: [],
  };
}

function lista() {
  const atual = lerJson(CHAVE_LISTA, null);
  if (atual) return atual;
  // Primeira visita: cria o restaurante de demonstração.
  const demo = { id: novoId(), slug: 'demo', nome: 'Lanchonete Demonstração', papel: 'dono' };
  localStorage.setItem(CHAVE_LISTA, JSON.stringify([demo]));
  localStorage.setItem(chaveDb('demo'), JSON.stringify(novaBase(demo.id, demo.slug, demo.nome)));
  return [demo];
}

function escopo(slug) {
  const ler = () => {
    lista();
    return lerJson(chaveDb(slug), null);
  };

  function gravar(alterar) {
    const db = ler();
    if (!db) throw new Error('Restaurante não encontrado.');
    const resultado = alterar(db);
    localStorage.setItem(chaveDb(slug), JSON.stringify(db));
    publicar();
    return resultado;
  }

  return {
    slug,
    demo: true,
    assinar(fn) {
      ouvintes.add(fn);
      return () => ouvintes.delete(fn);
    },

    async info() {
      return ler()?.info ?? null;
    },
    async souEquipe() {
      return Boolean(ler());
    },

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
        const recentes = db.pedidos.filter((p) => p.mesa === mesa && Date.now() - new Date(p.criado_em) < 5 * 60000);
        if (recentes.length >= 10) throw new Error('Muitos pedidos seguidos. Aguarde um instante ou chame o garçom.');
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
  };
}

export const local = {
  modo: 'demo',

  // No modo demonstração a equipe já está "logada".
  async sessao() { return { email: 'demo@pedeai' }; },
  async entrar() {},
  async cadastrar() {},
  async sair() {},

  async meusRestaurantes() {
    return lista();
  },
  async criarRestaurante(nome, slug) {
    const atual = lista();
    if (atual.some((r) => r.slug === slug)) throw new Error('Este endereço já está em uso.');
    const r = { id: novoId(), slug, nome, papel: 'dono' };
    localStorage.setItem(chaveDb(slug), JSON.stringify(novaBase(r.id, slug, nome)));
    localStorage.setItem(CHAVE_LISTA, JSON.stringify([...atual, r]));
    publicar();
    return r.id;
  },
  async reiniciarDemo() {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIXO)).forEach((k) => localStorage.removeItem(k));
    lista();
    publicar();
  },

  restaurante: escopo,
};
