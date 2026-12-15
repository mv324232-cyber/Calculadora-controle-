import { useState } from 'react';
import { BellRing, ReceiptText } from 'lucide-react';
import { useAoVivo, useRestaurante } from '../../lib/dados';
import { dinheiro, minutosDesde, STATUS } from '../../lib/formato';

export default function Contas() {
  const { api } = useRestaurante();
  const pedidos = useAoVivo((r) => r.pedidosAbertos());
  const chamados = useAoVivo((r) => r.chamadosAbertos());
  const [fechando, setFechando] = useState(null);

  const porMesa = {};
  (pedidos.valor ?? []).forEach((p) => (porMesa[p.mesa] ??= []).push(p));
  const mesas = Object.keys(porMesa).map(Number).sort((a, b) => a - b);
  const chamadosDa = (m) => (chamados.valor ?? []).filter((c) => c.mesa === m);
  const totalGeral = (pedidos.valor ?? []).reduce((s, p) => s + p.total, 0);

  async function fechar(mesa) {
    if (!confirm(`Fechar a conta da mesa ${mesa}? Os pedidos saem da lista de abertos.`)) return;
    setFechando(mesa);
    try {
      await api.fecharConta(mesa);
    } catch (e) {
      alert(`Não foi possível fechar: ${e.message}`);
    } finally {
      setFechando(null);
    }
  }

  return (
    <>
      <Titulo titulo="Contas abertas" sub={`${mesas.length} ${mesas.length === 1 ? 'mesa ocupada' : 'mesas ocupadas'} · ${dinheiro(totalGeral)} em aberto`} />
      {pedidos.erro && <p className="text-tomate">{pedidos.erro}</p>}
      {mesas.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-tinta/15 p-12 text-center text-tinta/50">
          Nenhuma conta aberta. Assim que uma mesa pedir, ela aparece aqui.
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {mesas.map((m, i) => {
          const lista = porMesa[m];
          const total = lista.reduce((s, p) => s + p.total, 0);
          const avisos = chamadosDa(m);
          return (
            <article key={m} className="serrilha-baixo animate-sobe bg-creme shadow-md" style={{ animationDelay: `${i * 0.05}s` }}>
              <header className="flex items-center justify-between border-b-2 border-dashed border-tinta/15 px-5 py-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[.2em] text-tinta/50">Mesa</span>
                  <span className="titulo text-4xl font-black leading-none">{m}</span>
                </div>
                <div className="flex gap-1">
                  {avisos.map((c) => (
                    <span key={c.id} title={c.tipo === 'conta' ? 'Pediu a conta' : 'Chamou o garçom'} className="grid h-8 w-8 animate-pulse place-items-center rounded-full bg-mostarda">
                      {c.tipo === 'conta' ? <ReceiptText size={15} /> : <BellRing size={15} />}
                    </span>
                  ))}
                </div>
              </header>
              <ul className="space-y-1 px-5 py-4 font-mono text-sm">
                {lista.flatMap((p) => p.itens.map((it, j) => (
                  <li key={`${p.id}-${j}`} className="flex gap-2">
                    <span className="text-tinta/50">{it.quantidade}×</span>
                    <span className="flex-1 truncate">{it.nome}</span>
                    <span>{dinheiro(it.preco * it.quantidade)}</span>
                  </li>
                )))}
              </ul>
              <div className="flex flex-wrap gap-1.5 px-5">
                {lista.map((p) => (
                  <span key={p.id} className="rounded-full bg-tinta/5 px-2.5 py-1 text-xs font-semibold">
                    {STATUS[p.status].rotulo} · {minutosDesde(p.criado_em)} min
                  </span>
                ))}
              </div>
              <footer className="flex items-center justify-between px-5 pb-3 pt-5">
                <span className="titulo text-2xl font-black">{dinheiro(total)}</span>
                <button onClick={() => fechar(m)} disabled={fechando === m} className="botao-escuro py-2 text-sm">Fechar conta</button>
              </footer>
            </article>
          );
        })}
      </div>
    </>
  );
}

export function Titulo({ titulo, sub, children }) {
  return (
    <div className="nao-imprimir mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="titulo text-4xl font-black md:text-5xl">{titulo}</h1>
        {sub && <p className="mt-1 text-tinta/60">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
