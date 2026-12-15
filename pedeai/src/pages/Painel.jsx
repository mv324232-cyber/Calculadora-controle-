import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { ChefHat, LogOut, QrCode, ReceiptText, Store, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dados, useRestaurante } from '../lib/dados';
import Marca from '../components/Marca';
import Contas from './painel/Contas';
import Cardapio from './painel/Cardapio';
import Mesas from './painel/Mesas';

const ABAS = [
  { to: 'painel', fim: true, rotulo: 'Contas', icone: ReceiptText },
  { to: 'painel/cardapio', rotulo: 'Cardápio', icone: UtensilsCrossed },
  { to: 'painel/mesas', rotulo: 'Mesas e QR', icone: QrCode },
];

export default function Painel() {
  const { info, base } = useRestaurante();
  const navegar = useNavigate();
  async function sair() {
    await dados.sair();
    navegar('/');
  }

  return (
    <div className="grao min-h-screen md:flex">
      <aside className="nao-imprimir flex items-center gap-2 border-b border-tinta/10 bg-creme px-4 py-3 md:sticky md:top-0 md:h-screen md:w-60 md:flex-col md:items-stretch md:border-b-0 md:border-r md:p-6">
        <Link to="/restaurantes" className="mr-auto md:mb-8 md:mr-0">
          <Marca className="text-2xl md:text-3xl" />
          <span className="mt-1 hidden truncate text-sm font-semibold text-tinta/60 md:block">{info.nome}</span>
        </Link>
        <nav className="flex gap-1 md:flex-col">
          {ABAS.map(({ to, fim, rotulo, icone: Icone }) => (
            <NavLink
              key={to}
              to={`${base}/${to}`}
              end={fim}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-tinta text-creme' : 'text-tinta/70 hover:bg-tinta/5'}`}
            >
              <Icone size={18} /> <span className="hidden sm:inline">{rotulo}</span>
            </NavLink>
          ))}
        </nav>
        <div className="flex gap-1 md:mt-auto md:flex-col">
          <Link to="/restaurantes" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-tinta/70 hover:bg-tinta/5">
            <Store size={18} /> <span className="hidden sm:inline">Meus restaurantes</span>
          </Link>
          <Link to={`${base}/cozinha`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-tinta/70 hover:bg-tinta/5">
            <ChefHat size={18} /> <span className="hidden sm:inline">Tela da cozinha</span>
          </Link>
          {dados.modo === 'supabase' && (
            <button onClick={sair} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-tinta/70 hover:bg-tinta/5">
              <LogOut size={18} /> <span className="hidden sm:inline">Sair</span>
            </button>
          )}
        </div>
      </aside>
      <main className="mx-auto w-full max-w-5xl flex-1 p-5 md:p-10">
        <Routes>
          <Route index element={<Contas />} />
          <Route path="cardapio" element={<Cardapio />} />
          <Route path="mesas" element={<Mesas />} />
        </Routes>
      </main>
    </div>
  );
}
