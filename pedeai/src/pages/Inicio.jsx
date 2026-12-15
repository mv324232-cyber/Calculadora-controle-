import { Link } from 'react-router-dom';
import { ArrowUpRight, ChefHat, LayoutDashboard, RotateCcw, Smartphone } from 'lucide-react';
import { dados } from '../lib/dados';
import Marca from '../components/Marca';

const ATALHOS = [
  { to: '/mesa/1', icone: Smartphone, titulo: 'Mesa do cliente', texto: 'O que aparece ao escanear o QR code. Abra no celular ou numa aba estreita.', cor: 'bg-tomate text-creme' },
  { to: '/cozinha', icone: ChefHat, titulo: 'Tela da cozinha', texto: 'Os pedidos chegam aqui na hora, como comandas. Deixe numa TV ou tablet.', cor: 'bg-tinta text-creme' },
  { to: '/painel', icone: LayoutDashboard, titulo: 'Painel do dono', texto: 'Contas por mesa, cardápio, preços e impressão dos QR codes.', cor: 'bg-mostarda text-tinta' },
];

export default function Inicio() {
  async function reiniciar() {
    if (confirm('Apagar pedidos e voltar ao cardápio de exemplo?')) await dados.reiniciarDemo();
  }

  return (
    <main className="grao min-h-screen overflow-hidden">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Marca className="animate-sobe text-6xl md:text-8xl" />
        <h1 className="titulo mt-6 max-w-2xl animate-sobe text-3xl font-semibold leading-tight [animation-delay:.08s] md:text-5xl">
          O cliente pede pela mesa. <span className="italic text-tomate">A cozinha recebe na hora.</span>
        </h1>
        <p className="mt-5 max-w-xl animate-sobe text-lg text-tinta/70 [animation-delay:.16s]">
          Cardápio por QR code, pedido direto na tela da cozinha e conta por mesa, sem app para baixar.
        </p>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {ATALHOS.map(({ to, icone: Icone, titulo, texto, cor }, i) => (
            <Link
              key={to}
              to={to}
              target={to.startsWith('/mesa') ? '_blank' : undefined}
              className="group serrilha-baixo animate-sobe bg-creme p-6 shadow-md transition hover:-translate-y-1 hover:shadow-xl"
              style={{ animationDelay: `${0.25 + i * 0.08}s` }}
            >
              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${cor}`}><Icone size={22} /></span>
              <h2 className="titulo mt-5 flex items-center gap-2 text-2xl font-black">
                {titulo} <ArrowUpRight size={20} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </h2>
              <p className="mt-2 pb-2 text-tinta/65">{texto}</p>
            </Link>
          ))}
        </div>

        {dados.modo === 'demo' && (
          <div className="mt-12 flex flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed border-tinta/15 px-5 py-4 text-sm text-tinta/70">
            <span className="rounded-full bg-mostarda px-3 py-1 text-xs font-bold uppercase tracking-widest text-tinta">Demonstração</span>
            <span className="flex-1">
              Os dados ficam neste navegador. Abra a mesa e a cozinha em abas lado a lado para ver o pedido chegar em tempo real.
            </span>
            <button onClick={reiniciar} className="botao-claro py-2"><RotateCcw size={15} /> Recomeçar</button>
          </div>
        )}
      </div>
    </main>
  );
}
