import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Clock, LayoutDashboard, ReceiptText, Volume2, VolumeX } from 'lucide-react';
import { useAoVivo, useRestaurante } from '../lib/dados';
import { minutosDesde, STATUS } from '../lib/formato';
import Marca from '../components/Marca';

const COLUNAS = [
  { status: 'novo', titulo: 'Novos', cor: 'bg-tomate' },
  { status: 'preparo', titulo: 'Em preparo', cor: 'bg-mostarda' },
  { status: 'pronto', titulo: 'Prontos', cor: 'bg-manjericao' },
];

function apito() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  [0, 0.18].forEach((t) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.15);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + t);
    o.stop(ctx.currentTime + t + 0.16);
  });
  setTimeout(() => ctx.close(), 600);
}

export default function Cozinha() {
  const { api, info, base } = useRestaurante();
  const pedidos = useAoVivo((r) => r.pedidosAbertos());
  const chamados = useAoVivo((r) => r.chamadosAbertos());
  const [agora, setAgora] = useState(Date.now());
  const [som, setSom] = useState(false);
  const vistos = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  // Apita quando chega pedido ou chamado novo.
  const lista = pedidos.valor ?? [];
  const avisos = chamados.valor ?? [];
  useEffect(() => {
    if (!pedidos.valor || !chamados.valor) return;
    const ids = new Set([...lista.filter((p) => p.status === 'novo').map((p) => p.id), ...avisos.map((c) => c.id)]);
    if (vistos.current && som && [...ids].some((id) => !vistos.current.has(id))) apito();
    vistos.current = ids;
  }, [pedidos.valor, chamados.valor]); // eslint-disable-line react-hooks/exhaustive-deps

  const ordenados = [...lista].sort((a, b) => a.criado_em.localeCompare(b.criado_em));

  return (
    <div className="min-h-screen bg-carvao text-creme">
      <header className="flex flex-wrap items-center gap-4 border-b border-white/10 px-6 py-4">
        <Marca claro className="text-2xl" />
        <span className="font-mono text-xs uppercase tracking-[.25em] text-creme/50">Cozinha · {info.nome}</span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => { setSom(!som); if (!som) apito(); }} className={`botao py-2 text-sm ${som ? 'bg-manjericao text-creme' : 'bg-grafite text-creme/70'}`}>
            {som ? <Volume2 size={16} /> : <VolumeX size={16} />} {som ? 'Som ligado' : 'Ligar som'}
          </button>
          <Link to={`${base}/painel`} className="botao bg-grafite py-2 text-sm text-creme/70 hover:text-creme"><LayoutDashboard size={16} /> Painel</Link>
        </div>
      </header>

      {avisos.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-white/10 bg-grafite px-6 py-3">
          {avisos.map((c) => (
            <button key={c.id} onClick={() => api.atenderChamado(c.id)} title="Marcar como atendido" className="flex animate-chega items-center gap-2 rounded-full bg-mostarda px-4 py-2 text-sm font-bold text-tinta hover:brightness-110">
              {c.tipo === 'conta' ? <ReceiptText size={16} /> : <BellRing size={16} />}
              Mesa {c.mesa} · {c.tipo === 'conta' ? 'pediu a conta' : 'chamou o garçom'}
              <span className="font-mono text-xs opacity-70">{minutosDesde(c.criado_em, agora)} min</span>
            </button>
          ))}
        </div>
      )}

      {pedidos.erro && <p className="px-6 pt-4 text-tomate">Falha ao carregar pedidos: {pedidos.erro}</p>}

      <main className="grid gap-6 p-6 lg:grid-cols-3">
        {COLUNAS.map((col) => {
          const doStatus = ordenados.filter((p) => p.status === col.status);
          return (
            <section key={col.status} aria-label={col.titulo}>
              <h2 className="mb-4 flex items-center gap-3">
                <span className={`h-3 w-3 rounded-full ${col.cor}`} />
                <span className="titulo text-2xl font-black">{col.titulo}</span>
                <span className="font-mono text-sm text-creme/40">{doStatus.length}</span>
              </h2>
              <div className="space-y-5">
                {doStatus.length === 0 && <p className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-creme/30">Nada por aqui</p>}
                {doStatus.map((p) => <Ticket key={p.id} pedido={p} agora={agora} api={api} />)}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}

function Ticket({ pedido, agora, api }) {
  const [salvando, setSalvando] = useState(false);
  const min = minutosDesde(pedido.criado_em, agora);
  const atrasado = pedido.status !== 'pronto' && min >= 15;
  const etapa = STATUS[pedido.status];

  async function avancar() {
    setSalvando(true);
    try {
      await api.mudarStatus(pedido.id, etapa.proximo);
    } catch (e) {
      alert(`Não foi possível atualizar: ${e.message}`);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <article className="serrilha-baixo animate-chega bg-creme text-tinta shadow-[0_10px_30px_rgba(0,0,0,.45)]">
      <div className={`flex items-center justify-between px-5 py-3 ${atrasado ? 'bg-tomate text-creme' : 'border-b-2 border-dashed border-tinta/15'}`}>
        <div className="flex items-baseline gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[.2em] opacity-60">Mesa</span>
          <span className="titulo text-4xl font-black leading-none">{pedido.mesa}</span>
        </div>
        <span className="flex items-center gap-1 font-mono text-sm">
          <Clock size={14} /> {min} min
        </span>
      </div>
      <ul className="space-y-2 px-5 py-4 font-mono">
        {pedido.itens.map((item, i) => (
          <li key={i}>
            <div className="flex gap-3 text-[17px] font-medium">
              <span className="w-7 shrink-0 text-tomate">{item.quantidade}×</span>
              <span>{item.nome}</span>
            </div>
            {item.observacao && <p className="ml-10 mt-0.5 inline-block bg-mostarda/40 px-1.5 text-sm">→ {item.observacao}</p>}
          </li>
        ))}
      </ul>
      {pedido.observacao && <p className="mx-5 mb-3 border-l-4 border-mostarda pl-3 text-sm italic">{pedido.observacao}</p>}
      {etapa.proximo && (
        <div className="px-5 pb-2">
          <button onClick={avancar} disabled={salvando} className={`w-full ${pedido.status === 'pronto' ? 'botao-escuro' : 'botao-principal'} py-3`}>
            {etapa.acao}
          </button>
        </div>
      )}
    </article>
  );
}
