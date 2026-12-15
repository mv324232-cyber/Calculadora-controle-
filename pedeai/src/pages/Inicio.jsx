import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChefHat, LayoutDashboard, QrCode, RotateCcw, Smartphone, Zap } from 'lucide-react';
import { dados } from '../lib/dados';
import Marca from '../components/Marca';

const DEMO = [
  { to: '/r/demo/mesa/1', icone: Smartphone, titulo: 'Mesa do cliente', texto: 'O que aparece ao escanear o QR code. Abra no celular ou numa aba estreita.', cor: 'bg-tomate text-creme', novaAba: true },
  { to: '/r/demo/cozinha', icone: ChefHat, titulo: 'Tela da cozinha', texto: 'Os pedidos chegam como comandas, na hora. Deixe numa TV ou tablet.', cor: 'bg-tinta text-creme' },
  { to: '/r/demo/painel', icone: LayoutDashboard, titulo: 'Painel do dono', texto: 'Contas por mesa, cardápio, preços e impressão dos QR codes.', cor: 'bg-mostarda text-tinta' },
];

const PASSOS = [
  { icone: QrCode, titulo: 'Cole o QR na mesa', texto: 'Cada mesa tem o seu. Imprima direto do painel.' },
  { icone: Smartphone, titulo: 'O cliente pede', texto: 'Sem baixar app. Ele escolhe, escreve "sem cebola" e envia.' },
  { icone: Zap, titulo: 'Cai na cozinha', texto: 'A comanda aparece na tela na hora, com o número da mesa.' },
];

export default function Inicio() {
  const cadastro = dados.modo === 'demo' ? '/restaurantes' : '/entrar?modo=cadastro';

  async function reiniciar() {
    if (confirm('Apagar todos os dados de demonstração deste navegador?')) await dados.reiniciarDemo();
  }

  return (
    <main className="grao min-h-screen overflow-hidden">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <nav className="flex items-center justify-between">
          <Marca className="text-3xl" />
          <Link to="/restaurantes" className="text-sm font-semibold text-tinta/70 hover:text-tinta">Entrar</Link>
        </nav>

        <section className="py-16 md:py-24">
          <p className="animate-sobe font-mono text-xs uppercase tracking-[.25em] text-tomate">Pedidos na mesa por QR code</p>
          <h1 className="titulo mt-5 max-w-3xl animate-sobe text-5xl font-black leading-[1.02] [animation-delay:.06s] md:text-7xl">
            O cliente pede pela mesa. <span className="italic text-tomate">A cozinha recebe na hora.</span>
          </h1>
          <p className="mt-6 max-w-xl animate-sobe text-lg text-tinta/70 [animation-delay:.12s]">
            Menos erro de anotação, menos corrida de garçom e mesa girando mais rápido. Para restaurantes, bares e lanchonetes.
          </p>
          <div className="mt-9 flex flex-wrap gap-3 animate-sobe [animation-delay:.18s]">
            <Link to={cadastro} className="botao-principal px-7 py-4 text-lg">Cadastrar meu restaurante <ArrowRight size={20} /></Link>
            <a href="#demo" className="botao-claro px-7 py-4 text-lg">Ver funcionando</a>
          </div>
        </section>

        <section className="grid gap-4 border-y-2 border-dashed border-tinta/15 py-10 md:grid-cols-3">
          {PASSOS.map(({ icone: Icone, titulo, texto }, i) => (
            <div key={titulo} className="flex gap-4">
              <span className="titulo text-5xl font-black text-tinta/15">{i + 1}</span>
              <div>
                <h2 className="flex items-center gap-2 font-semibold"><Icone size={18} className="text-tomate" /> {titulo}</h2>
                <p className="mt-1 text-sm text-tinta/65">{texto}</p>
              </div>
            </div>
          ))}
        </section>

        <section id="demo" className="scroll-mt-8 py-16">
          <h2 className="titulo text-4xl font-black">Experimente agora</h2>
          <p className="mt-2 max-w-xl text-tinta/70">
            Abra a mesa e a cozinha lado a lado, faça um pedido e veja ele chegar. Os dados de teste ficam só no seu navegador.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {DEMO.map(({ to, icone: Icone, titulo, texto, cor, novaAba }, i) => (
              <Link
                key={to}
                to={to}
                target={novaAba ? '_blank' : undefined}
                className="group serrilha-baixo animate-sobe bg-creme p-6 shadow-md transition hover:-translate-y-1 hover:shadow-xl"
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${cor}`}><Icone size={22} /></span>
                <h3 className="titulo mt-5 flex items-center gap-2 text-2xl font-black">
                  {titulo} <ArrowUpRight size={20} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </h3>
                <p className="mt-2 pb-2 text-tinta/65">{texto}</p>
              </Link>
            ))}
          </div>
          {dados.modo === 'demo' && (
            <button onClick={reiniciar} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-tinta/50 hover:text-tinta">
              <RotateCcw size={14} /> Recomeçar demonstração
            </button>
          )}
        </section>

        <footer className="border-t border-tinta/10 py-8 text-sm text-tinta/50">
          <Marca className="text-lg" /> · Pedidos na mesa para restaurantes e lanchonetes
        </footer>
      </div>
    </main>
  );
}
