import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BellRing, ChefHat, Check, Minus, Plus, ReceiptText, ShoppingBag, X } from 'lucide-react';
import { dados, useAoVivo } from '../lib/dados';
import { dinheiro, STATUS } from '../lib/formato';
import Marca from '../components/Marca';

const chaveMeus = (mesa) => `pedeai:meus:${mesa}`;
const lerMeus = (mesa) => JSON.parse(localStorage.getItem(chaveMeus(mesa)) || '[]');

export default function Mesa() {
  const mesa = Number(useParams().numero);
  const cardapio = useAoVivo(() => dados.cardapio());
  const mesas = useAoVivo(() => dados.mesas());

  const [carrinho, setCarrinho] = useState({}); // produto_id -> { quantidade, observacao }
  const [observacao, setObservacao] = useState('');
  const [abrirSacola, setAbrirSacola] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [meus, setMeus] = useState(() => lerMeus(mesa));

  const acompanhamento = useAoVivo(
    async () => ({ consultados: meus, vivos: await dados.statusPedidos(meus) }),
    [meus.join()],
  );

  // O cliente anônimo não recebe eventos em tempo real no Supabase: consulta a cada 15 s.
  useEffect(() => {
    const t = setInterval(acompanhamento.recarregar, 15000);
    return () => clearInterval(t);
  }, [acompanhamento.recarregar]);

  // Pedidos de contas já fechadas somem do acompanhamento. Só confia numa
  // resposta que consultou exatamente a lista atual (evita apagar um pedido
  // recém-criado por causa de uma consulta antiga que chegou atrasada).
  useEffect(() => {
    const r = acompanhamento.valor;
    if (!r || meus.length === 0 || r.consultados.join() !== meus.join()) return;
    const ids = new Set(r.vivos.map((v) => v.id));
    if (ids.size !== meus.length) {
      const restantes = meus.filter((id) => ids.has(id));
      localStorage.setItem(chaveMeus(mesa), JSON.stringify(restantes));
      setMeus(restantes);
    }
  }, [acompanhamento.valor]); // eslint-disable-line react-hooks/exhaustive-deps

  function mostrar(texto, tipo = 'ok') {
    setAviso({ texto, tipo });
    setTimeout(() => setAviso(null), 3200);
  }

  const produtos = cardapio.valor?.produtos ?? [];
  const categorias = cardapio.valor?.categorias ?? [];
  const porId = useMemo(() => Object.fromEntries(produtos.map((p) => [p.id, p])), [produtos]);

  const linhas = Object.entries(carrinho)
    .filter(([id]) => porId[id])
    .map(([id, l]) => ({ produto: porId[id], ...l }));
  const qtdTotal = linhas.reduce((s, l) => s + l.quantidade, 0);
  const valorTotal = linhas.reduce((s, l) => s + l.produto.preco * l.quantidade, 0);

  function mudar(id, delta) {
    setCarrinho((c) => {
      const atual = c[id]?.quantidade ?? 0;
      const quantidade = Math.min(50, atual + delta);
      const { [id]: _, ...resto } = c;
      return quantidade <= 0 ? resto : { ...c, [id]: { observacao: c[id]?.observacao ?? '', quantidade } };
    });
  }

  async function enviar() {
    setEnviando(true);
    try {
      const id = await dados.criarPedido({
        mesa,
        observacao: observacao.trim(),
        itens: linhas.map((l) => ({ produto_id: l.produto.id, quantidade: l.quantidade, observacao: l.observacao.trim() })),
      });
      const novos = [...meus, id];
      localStorage.setItem(chaveMeus(mesa), JSON.stringify(novos));
      setMeus(novos);
      setCarrinho({});
      setObservacao('');
      setAbrirSacola(false);
      mostrar('Pedido enviado para a cozinha!');
    } catch (e) {
      mostrar(e.message || 'Não foi possível enviar. Tente de novo.', 'erro');
    } finally {
      setEnviando(false);
    }
  }

  async function chamar(tipo) {
    try {
      await dados.chamar(mesa, tipo);
      mostrar(tipo === 'conta' ? 'Já vamos trazer a sua conta.' : 'O garçom já está a caminho.');
    } catch (e) {
      mostrar(e.message || 'Não foi possível chamar agora.', 'erro');
    }
  }

  if (cardapio.erro || mesas.erro) {
    return <Recado titulo="Sem conexão" texto="Não conseguimos carregar o cardápio. Verifique a internet e recarregue a página." />;
  }
  if (!cardapio.valor || !mesas.valor) return <div className="grao min-h-screen" />;
  if (!mesas.valor.some((m) => m.numero === mesa)) {
    return <Recado titulo="Mesa não encontrada" texto="Este QR code não corresponde a uma mesa ativa. Chame um atendente." />;
  }

  const semCategoria = produtos.filter((p) => !categorias.some((c) => c.id === p.categoria_id));
  const secoes = [
    ...categorias.map((c) => ({ ...c, itens: produtos.filter((p) => p.categoria_id === c.id) })),
    ...(semCategoria.length ? [{ id: 'outros', nome: 'Outros', itens: semCategoria }] : []),
  ].filter((s) => s.itens.length);

  return (
    <div className="grao min-h-screen pb-40">
      <header className="mx-auto max-w-xl px-5 pt-7">
        <div className="flex items-start justify-between">
          <div className="animate-sobe">
            <Marca className="text-3xl" />
            <p className="mt-1 text-sm text-tinta/60">Peça daqui mesmo. A cozinha recebe na hora.</p>
          </div>
          <div className="animate-sobe rotate-3 rounded-2xl border-2 border-dashed border-tomate px-4 py-2 text-center text-tomate [animation-delay:.1s]">
            <div className="text-[10px] font-bold uppercase tracking-[.2em]">Mesa</div>
            <div className="titulo text-4xl font-black leading-none">{mesa}</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 animate-sobe [animation-delay:.15s]">
          <button onClick={() => chamar('garcom')} className="botao-claro py-3 text-sm"><BellRing size={18} /> Chamar garçom</button>
          <button onClick={() => chamar('conta')} className="botao-claro py-3 text-sm"><ReceiptText size={18} /> Pedir a conta</button>
        </div>

        <Acompanhamento pedidos={[...(acompanhamento.valor?.vivos ?? [])].sort((a, b) => meus.indexOf(a.id) - meus.indexOf(b.id))} />
      </header>

      <Categorias secoes={secoes} />

      <main className="mx-auto max-w-xl px-5">
        {secoes.map((s, i) => (
          <section key={s.id} id={`cat-${s.id}`} className="scroll-mt-20 pt-8 animate-sobe" style={{ animationDelay: `${0.2 + i * 0.06}s` }}>
            <h2 className="titulo mb-3 text-2xl font-black">{s.nome}</h2>
            <ul className="divide-y divide-tinta/10">
              {s.itens.map((p) => (
                <ItemCardapio key={p.id} produto={p} quantidade={carrinho[p.id]?.quantidade ?? 0} onMudar={(d) => mudar(p.id, d)} />
              ))}
            </ul>
          </section>
        ))}
      </main>

      {qtdTotal > 0 && !abrirSacola && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button onClick={() => setAbrirSacola(true)} className="mx-auto flex w-full max-w-xl animate-sobe items-center justify-between rounded-full bg-tinta px-6 py-4 text-creme shadow-2xl">
            <span className="flex items-center gap-3 font-semibold">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-tomate text-sm">{qtdTotal}</span>
              Ver pedido
            </span>
            <span className="font-mono">{dinheiro(valorTotal)}</span>
          </button>
        </div>
      )}

      {abrirSacola && (
        <Sacola
          linhas={linhas}
          total={valorTotal}
          observacao={observacao}
          setObservacao={setObservacao}
          onMudar={mudar}
          onObsItem={(id, texto) => setCarrinho((c) => ({ ...c, [id]: { ...c[id], observacao: texto } }))}
          onFechar={() => setAbrirSacola(false)}
          onEnviar={enviar}
          enviando={enviando}
          mesa={mesa}
        />
      )}

      {aviso && (
        <div role="status" className={`fixed left-1/2 top-4 z-50 -translate-x-1/2 animate-sobe rounded-full px-5 py-3 text-sm font-semibold shadow-xl ${aviso.tipo === 'erro' ? 'bg-tomate text-creme' : 'bg-manjericao text-creme'}`}>
          {aviso.texto}
        </div>
      )}
    </div>
  );
}

function Categorias({ secoes }) {
  if (secoes.length < 2) return null;
  return (
    <nav className="sticky top-0 z-10 mt-6 border-y border-tinta/10 bg-papel/90 backdrop-blur">
      <div className="sem-barra mx-auto flex max-w-xl gap-2 overflow-x-auto px-5 py-3">
        {secoes.map((s) => (
          <a key={s.id} href={`#cat-${s.id}`} className="whitespace-nowrap rounded-full bg-creme px-4 py-1.5 text-sm font-semibold ring-1 ring-tinta/10 hover:ring-tomate">
            {s.nome}
          </a>
        ))}
      </div>
    </nav>
  );
}

function ItemCardapio({ produto, quantidade, onMudar }) {
  const esgotado = !produto.disponivel;
  return (
    <li className={`flex gap-4 py-4 ${esgotado ? 'opacity-45' : ''}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h3 className="font-semibold leading-snug">{produto.nome}</h3>
          <span className="pontilhado" />
          <span className="font-mono text-[15px] font-medium">{dinheiro(produto.preco)}</span>
        </div>
        {produto.descricao && <p className="mt-1 text-sm leading-relaxed text-tinta/60">{produto.descricao}</p>}
        {esgotado && <p className="mt-1 text-xs font-bold uppercase tracking-widest text-tomate">Esgotado</p>}
      </div>
      {!esgotado && (
        <div className="flex shrink-0 items-start pt-0.5">
          {quantidade === 0 ? (
            <button aria-label={`Adicionar ${produto.nome}`} onClick={() => onMudar(1)} className="grid h-10 w-10 place-items-center rounded-full bg-tomate text-creme shadow-[0_3px_0_#9c2a16] transition active:translate-y-0.5 active:shadow-none">
              <Plus size={20} strokeWidth={2.5} />
            </button>
          ) : (
            <Contador quantidade={quantidade} onMudar={onMudar} nome={produto.nome} />
          )}
        </div>
      )}
    </li>
  );
}

function Contador({ quantidade, onMudar, nome }) {
  return (
    <div className="flex items-center rounded-full bg-tinta text-creme">
      <button aria-label={`Remover um ${nome}`} onClick={() => onMudar(-1)} className="grid h-10 w-10 place-items-center"><Minus size={16} /></button>
      <span className="w-5 text-center font-mono text-sm">{quantidade}</span>
      <button aria-label={`Adicionar mais um ${nome}`} onClick={() => onMudar(1)} className="grid h-10 w-10 place-items-center"><Plus size={16} /></button>
    </div>
  );
}

function Sacola({ linhas, total, observacao, setObservacao, onMudar, onObsItem, onFechar, onEnviar, enviando, mesa }) {
  const painel = useRef(null);
  useEffect(() => {
    painel.current?.focus();
    const esc = (e) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onFechar]);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-tinta/50 backdrop-blur-sm" onClick={onFechar}>
      <div
        ref={painel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Seu pedido"
        onClick={(e) => e.stopPropagation()}
        className="serrilha-cima max-h-[92vh] w-full max-w-xl animate-sobe overflow-y-auto bg-creme px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none"
      >
        <div className="flex items-center justify-between pt-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[.2em] text-tinta/50">Comanda · Mesa {mesa}</p>
            <h2 className="titulo text-3xl font-black">Seu pedido</h2>
          </div>
          <button aria-label="Fechar" onClick={onFechar} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-tinta/15"><X size={18} /></button>
        </div>

        <ul className="mt-5 space-y-5">
          {linhas.map(({ produto, quantidade, observacao: obs }) => (
            <li key={produto.id} className="border-b border-dashed border-tinta/20 pb-5">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{produto.nome}</p>
                  <p className="font-mono text-sm text-tinta/60">{dinheiro(produto.preco * quantidade)}</p>
                </div>
                <Contador quantidade={quantidade} onMudar={(d) => onMudar(produto.id, d)} nome={produto.nome} />
              </div>
              <input
                className="campo mt-3 py-2 text-sm"
                placeholder="Observação (ex.: sem cebola)"
                maxLength={200}
                value={obs}
                onChange={(e) => onObsItem(produto.id, e.target.value)}
              />
            </li>
          ))}
        </ul>

        <label className="rotulo mt-5" htmlFor="obs-geral">Algo mais para a cozinha?</label>
        <textarea id="obs-geral" rows={2} maxLength={300} className="campo resize-none" value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: trazer as bebidas primeiro" />

        <div className="mt-6 flex items-baseline justify-between">
          <span className="text-tinta/60">Total</span>
          <span className="titulo text-3xl font-black">{dinheiro(total)}</span>
        </div>
        <button onClick={onEnviar} disabled={enviando || linhas.length === 0} className="botao-principal mt-5 w-full py-4 text-lg">
          <ChefHat size={20} /> {enviando ? 'Enviando…' : 'Enviar para a cozinha'}
        </button>
      </div>
    </div>
  );
}

function Acompanhamento({ pedidos }) {
  if (!pedidos.length) return null;
  const etapas = ['novo', 'preparo', 'pronto', 'entregue'];
  return (
    <section aria-label="Seus pedidos" className="mt-5 space-y-2">
      {pedidos.map((p, i) => {
        const passo = etapas.indexOf(p.status);
        return (
          <div key={p.id} className="flex animate-chega items-center gap-3 rounded-2xl bg-creme px-4 py-3 ring-1 ring-tinta/10">
            <span className="font-mono text-xs text-tinta/50">#{i + 1}</span>
            <div className="flex flex-1 gap-1">
              {etapas.map((e, j) => (
                <span key={e} className={`h-1.5 flex-1 rounded-full ${j <= passo ? (p.status === 'pronto' ? 'bg-manjericao' : 'bg-tomate') : 'bg-tinta/10'}`} />
              ))}
            </div>
            <span className={`flex items-center gap-1 text-sm font-semibold ${p.status === 'pronto' ? 'text-manjericao' : ''}`}>
              {p.status === 'entregue' ? <Check size={14} /> : p.status === 'novo' ? <ShoppingBag size={14} /> : <ChefHat size={14} />}
              {p.status === 'pronto' ? 'Saindo!' : STATUS[p.status]?.rotulo}
            </span>
          </div>
        );
      })}
    </section>
  );
}

function Recado({ titulo, texto }) {
  return (
    <main className="grao grid min-h-screen place-items-center p-8 text-center">
      <div className="max-w-sm animate-sobe">
        <Marca className="text-3xl" />
        <h1 className="titulo mt-8 text-3xl font-black">{titulo}</h1>
        <p className="mt-3 text-tinta/70">{texto}</p>
      </div>
    </main>
  );
}
