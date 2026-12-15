// Modo produção: Supabase (Postgres + tempo real + login da equipe).
import { createClient } from '@supabase/supabase-js';

export function criarSupabase(url, chave) {
  const sb = createClient(url, chave);

  const ok = ({ data, error }) => {
    if (error) throw new Error(error.message);
    return data;
  };

  return {
    modo: 'supabase',

    assinar(fn) {
      const canal = sb
        .channel('pedeai')
        .on('postgres_changes', { event: '*', schema: 'public' }, fn)
        .subscribe();
      return () => sb.removeChannel(canal);
    },

    async sessao() {
      const { data } = await sb.auth.getSession();
      return data.session?.user ?? null;
    },
    async entrar(email, senha) {
      ok(await sb.auth.signInWithPassword({ email, password: senha }));
    },
    async sair() {
      await sb.auth.signOut();
    },

    async cardapio() {
      const [categorias, produtos] = await Promise.all([
        sb.from('categorias').select('*').order('ordem').then(ok),
        sb.from('produtos').select('*').order('nome').then(ok),
      ]);
      return { categorias, produtos };
    },
    async salvarCategoria({ id, ...c }) {
      ok(id ? await sb.from('categorias').update(c).eq('id', id) : await sb.from('categorias').insert(c));
    },
    async removerCategoria(id) {
      ok(await sb.from('categorias').delete().eq('id', id));
    },
    async salvarProduto({ id, ...p }) {
      ok(id ? await sb.from('produtos').update(p).eq('id', id) : await sb.from('produtos').insert(p));
    },
    async removerProduto(id) {
      ok(await sb.from('produtos').delete().eq('id', id));
    },

    async mesas() {
      return ok(await sb.from('mesas').select('*').order('numero'));
    },
    async criarMesa(numero) {
      ok(await sb.from('mesas').insert({ numero }));
    },
    async removerMesa(id) {
      ok(await sb.from('mesas').delete().eq('id', id));
    },

    async criarPedido({ mesa, itens, observacao = '' }) {
      return ok(await sb.rpc('criar_pedido', { p_mesa: mesa, p_itens: itens, p_observacao: observacao }));
    },
    async pedidosAbertos() {
      return ok(await sb.from('pedidos').select('*').eq('fechado', false).order('criado_em'));
    },
    async mudarStatus(id, status) {
      ok(await sb.from('pedidos').update({ status }).eq('id', id));
    },
    async statusPedidos(ids) {
      if (!ids.length) return [];
      return ok(await sb.rpc('status_pedidos', { p_ids: ids }));
    },
    async fecharConta(mesa) {
      ok(await sb.from('pedidos').update({ fechado: true }).eq('mesa', mesa).eq('fechado', false));
      ok(await sb.from('chamados').update({ atendido: true }).eq('mesa', mesa).eq('atendido', false));
    },

    async chamar(mesa, tipo) {
      ok(await sb.rpc('chamar', { p_mesa: mesa, p_tipo: tipo }));
    },
    async chamadosAbertos() {
      return ok(await sb.from('chamados').select('*').eq('atendido', false).order('criado_em'));
    },
    async atenderChamado(id) {
      ok(await sb.from('chamados').update({ atendido: true }).eq('id', id));
    },
  };
}
