import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAoVivo, useRestaurante } from '../../lib/dados';
import { centavosParaTexto, dinheiro, paraCentavos } from '../../lib/formato';
import { Titulo } from './Contas';

const VAZIO = { nome: '', descricao: '', preco: '', categoria_id: '', disponivel: true };

export default function Cardapio() {
  const { api } = useRestaurante();
  const cardapio = useAoVivo((r) => r.cardapio());
  const [editando, setEditando] = useState(null);
  const [novaCategoria, setNovaCategoria] = useState('');

  if (!cardapio.valor) return cardapio.erro ? <p className="text-tomate">{cardapio.erro}</p> : null;
  const { categorias, produtos } = cardapio.valor;

  const tentar = (fn) => async (...args) => {
    try { await fn(...args); } catch (e) { alert(e.message); }
  };

  const criarCategoria = tentar(async (e) => {
    e.preventDefault();
    if (!novaCategoria.trim()) return;
    await api.salvarCategoria({ nome: novaCategoria.trim(), ordem: categorias.length + 1 });
    setNovaCategoria('');
  });

  const removerCategoria = tentar(async (c) => {
    if (confirm(`Remover a categoria "${c.nome}"? Os produtos dela ficam sem categoria.`)) await api.removerCategoria(c.id);
  });

  const alternar = tentar((p) => api.salvarProduto({ id: p.id, disponivel: !p.disponivel }));
  const remover = tentar(async (p) => {
    if (confirm(`Remover "${p.nome}" do cardápio?`)) await api.removerProduto(p.id);
  });

  const grupos = [
    ...categorias.map((c) => ({ categoria: c, itens: produtos.filter((p) => p.categoria_id === c.id) })),
    { categoria: { id: null, nome: 'Sem categoria' }, itens: produtos.filter((p) => !categorias.some((c) => c.id === p.categoria_id)) },
  ].filter((g) => g.categoria.id || g.itens.length);

  return (
    <>
      <Titulo titulo="Cardápio" sub={`${produtos.length} produtos em ${categorias.length} categorias`}>
        <button onClick={() => setEditando({ ...VAZIO, categoria_id: categorias[0]?.id ?? '' })} className="botao-principal"><Plus size={18} /> Novo produto</button>
      </Titulo>

      <form onSubmit={criarCategoria} className="mb-8 flex gap-2">
        <input className="campo max-w-xs" placeholder="Nova categoria (ex.: Pizzas)" value={novaCategoria} onChange={(e) => setNovaCategoria(e.target.value)} />
        <button className="botao-claro">Adicionar</button>
      </form>

      <div className="space-y-10">
        {grupos.map(({ categoria, itens }) => (
          <section key={categoria.id ?? 'sem'}>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="titulo text-2xl font-black">{categoria.nome}</h2>
              {categoria.id && (
                <button onClick={() => removerCategoria(categoria)} aria-label={`Remover categoria ${categoria.nome}`} className="text-tinta/30 hover:text-tomate"><Trash2 size={16} /></button>
              )}
            </div>
            {itens.length === 0 && <p className="text-sm text-tinta/40">Nenhum produto nesta categoria.</p>}
            <ul className="divide-y divide-tinta/10 rounded-2xl bg-creme ring-1 ring-tinta/10">
              {itens.map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3">
                  <div className={`min-w-0 flex-1 ${p.disponivel ? '' : 'opacity-45'}`}>
                    <p className="font-semibold">{p.nome}</p>
                    <p className="truncate text-sm text-tinta/50">{p.descricao}</p>
                  </div>
                  <span className="font-mono">{dinheiro(p.preco)}</span>
                  <button
                    onClick={() => alternar(p)}
                    role="switch"
                    aria-checked={p.disponivel}
                    aria-label={`${p.nome} disponível`}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${p.disponivel ? 'bg-manjericao' : 'bg-tinta/20'}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-creme shadow transition-all ${p.disponivel ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                  <button onClick={() => setEditando({ ...p, preco: centavosParaTexto(p.preco), categoria_id: p.categoria_id ?? '' })} aria-label={`Editar ${p.nome}`} className="text-tinta/40 hover:text-tinta"><Pencil size={17} /></button>
                  <button onClick={() => remover(p)} aria-label={`Remover ${p.nome}`} className="text-tinta/40 hover:text-tomate"><Trash2 size={17} /></button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {editando && <FormProduto api={api} inicial={editando} categorias={categorias} onFechar={() => setEditando(null)} />}
    </>
  );
}

function FormProduto({ api, inicial, categorias, onFechar }) {
  const [p, setP] = useState(inicial);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const campo = (k) => ({ value: p[k], onChange: (e) => setP({ ...p, [k]: e.target.value }) });

  async function salvar(e) {
    e.preventDefault();
    const preco = paraCentavos(p.preco);
    if (!p.nome.trim()) return setErro('Dê um nome ao produto.');
    if (!Number.isFinite(preco) || preco < 0) return setErro('Preço inválido. Use o formato 24,90.');
    setSalvando(true);
    try {
      await api.salvarProduto({
        ...(p.id ? { id: p.id } : {}),
        nome: p.nome.trim(),
        descricao: p.descricao.trim(),
        preco,
        categoria_id: p.categoria_id || null,
        disponivel: p.disponivel,
      });
      onFechar();
    } catch (err) {
      setErro(err.message);
      setSalvando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-tinta/50 p-4 backdrop-blur-sm" onClick={onFechar}>
      <form onSubmit={salvar} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" className="w-full max-w-md animate-sobe space-y-4 rounded-3xl bg-creme p-7 shadow-2xl">
        <h2 className="titulo text-3xl font-black">{p.id ? 'Editar produto' : 'Novo produto'}</h2>
        <div>
          <label className="rotulo" htmlFor="nome">Nome</label>
          <input id="nome" className="campo" autoFocus maxLength={80} {...campo('nome')} />
        </div>
        <div>
          <label className="rotulo" htmlFor="descricao">Descrição</label>
          <textarea id="descricao" rows={2} className="campo resize-none" maxLength={240} {...campo('descricao')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="rotulo" htmlFor="preco">Preço (R$)</label>
            <input id="preco" inputMode="decimal" className="campo font-mono" placeholder="24,90" {...campo('preco')} />
          </div>
          <div>
            <label className="rotulo" htmlFor="categoria">Categoria</label>
            <select id="categoria" className="campo" {...campo('categoria_id')}>
              <option value="">Sem categoria</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
        </div>
        {erro && <p role="alert" className="text-sm font-medium text-tomate">{erro}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar} className="botao-claro">Cancelar</button>
          <button className="botao-principal" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
}
