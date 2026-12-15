// Modo produção: Supabase (Postgres + tempo real + login da equipe).
// Cada restaurante é isolado pelas regras de linha (RLS) do banco.
import { createClient } from '@supabase/supabase-js';

const TABELAS_AO_VIVO = ['pedidos', 'chamados', 'produtos', 'categorias', 'mesas'];

export function criarSupabase(url, chave) {
  const sb = createClient(url, chave);

  const ok = ({ data, error }) => {
    if (error) throw new Error(error.message);
    return data;
  };

  function escopo(slug) {
    let infoCache;
    const info = () => {
      infoCache ??= sb.from('restaurantes').select('id, slug, nome').eq('slug', slug).maybeSingle()
        .then(ok)
        .catch((e) => { infoCache = undefined; throw e; });
      return infoCache;
    };
    const rid = async () => {
      const r = await info();
      if (!r) throw new Error('Restaurante não encontrado.');
      return r.id;
    };

    return {
      slug,

      assinar(fn) {
        let canal;
        let cancelado = false;
        rid().then((id) => {
          if (cancelado) return;
          canal = sb.channel(`pedeai:${id}`);
          TABELAS_AO_VIVO.forEach((table) =>
            canal.on('postgres_changes', { event: '*', schema: 'public', table, filter: `restaurante_id=eq.${id}` }, fn));
          canal.subscribe();
        }).catch(() => {});
        return () => {
          cancelado = true;
          if (canal) sb.removeChannel(canal);
        };
      },

      info,
      async souEquipe() {
        const usuario = (await sb.auth.getSession()).data.session?.user;
        if (!usuario) return false;
        return ok(await sb.rpc('eh_membro', { p_restaurante: await rid() }));
      },

      async cardapio() {
        const id = await rid();
        const [categorias, produtos] = await Promise.all([
          sb.from('categorias').select('*').eq('restaurante_id', id).order('ordem').then(ok),
          sb.from('produtos').select('*').eq('restaurante_id', id).order('nome').then(ok),
        ]);
        return { categorias, produtos };
      },
      async salvarCategoria({ id, ...c }) {
        ok(id
          ? await sb.from('categorias').update(c).eq('id', id)
          : await sb.from('categorias').insert({ ...c, restaurante_id: await rid() }));
      },
      async removerCategoria(id) {
        ok(await sb.from('categorias').delete().eq('id', id));
      },
      async salvarProduto({ id, ...p }) {
        ok(id
          ? await sb.from('produtos').update(p).eq('id', id)
          : await sb.from('produtos').insert({ ...p, restaurante_id: await rid() }));
      },
      async removerProduto(id) {
        ok(await sb.from('produtos').delete().eq('id', id));
      },

      async mesas() {
        return ok(await sb.from('mesas').select('*').eq('restaurante_id', await rid()).order('numero'));
      },
      async criarMesa(numero) {
        const { error } = await sb.from('mesas').insert({ numero, restaurante_id: await rid() });
        if (error?.code === '23505') throw new Error(`A mesa ${numero} já existe.`);
        if (error) throw new Error(error.message);
      },
      async removerMesa(id) {
        ok(await sb.from('mesas').delete().eq('id', id));
      },

      async criarPedido({ mesa, itens, observacao = '' }) {
        return ok(await sb.rpc('criar_pedido', { p_slug: slug, p_mesa: mesa, p_itens: itens, p_observacao: observacao }));
      },
      async pedidosAbertos() {
        return ok(await sb.from('pedidos').select('*').eq('restaurante_id', await rid()).eq('fechado', false).order('criado_em'));
      },
      async mudarStatus(id, status) {
        ok(await sb.from('pedidos').update({ status }).eq('id', id));
      },
      async statusPedidos(ids) {
        if (!ids.length) return [];
        return ok(await sb.rpc('status_pedidos', { p_ids: ids }));
      },
      async fecharConta(mesa) {
        const id = await rid();
        ok(await sb.from('pedidos').update({ fechado: true }).eq('restaurante_id', id).eq('mesa', mesa).eq('fechado', false));
        ok(await sb.from('chamados').update({ atendido: true }).eq('restaurante_id', id).eq('mesa', mesa).eq('atendido', false));
      },

      async chamar(mesa, tipo) {
        ok(await sb.rpc('chamar', { p_slug: slug, p_mesa: mesa, p_tipo: tipo }));
      },
      async chamadosAbertos() {
        return ok(await sb.from('chamados').select('*').eq('restaurante_id', await rid()).eq('atendido', false).order('criado_em'));
      },
      async atenderChamado(id) {
        ok(await sb.from('chamados').update({ atendido: true }).eq('id', id));
      },
    };
  }

  return {
    modo: 'supabase',

    async sessao() {
      const { data } = await sb.auth.getSession();
      return data.session?.user ?? null;
    },
    async entrar(email, senha) {
      ok(await sb.auth.signInWithPassword({ email, password: senha }));
    },
    async cadastrar(email, senha) {
      const dados = ok(await sb.auth.signUp({ email, password: senha }));
      return { precisaConfirmar: !dados.session };
    },
    async sair() {
      await sb.auth.signOut();
    },

    async meusRestaurantes() {
      return ok(await sb.rpc('meus_restaurantes'));
    },
    async criarRestaurante(nome, slug) {
      return ok(await sb.rpc('criar_restaurante', { p_nome: nome, p_slug: slug }));
    },

    restaurante: escopo,
  };
}
