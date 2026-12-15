import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, ChefHat, LogOut, Plus } from 'lucide-react';
import { dados } from '../lib/dados';
import Marca from '../components/Marca';

export const paraSlug = (texto) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export default function Restaurantes() {
  const navegar = useNavigate();
  const [usuario, setUsuario] = useState(undefined);
  const [lista, setLista] = useState(null);
  const [nome, setNome] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [erro, setErro] = useState('');
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    dados.sessao().then((u) => {
      setUsuario(u);
      if (u) dados.meusRestaurantes().then(setLista).catch((e) => setErro(e.message));
    });
  }, []);

  if (usuario === undefined) return <div className="grao min-h-screen" />;
  if (!usuario) return <Navigate to="/entrar?volta=/restaurantes" replace />;

  async function criar(e) {
    e.preventDefault();
    const s = paraSlug(slug || nome);
    if (s.length < 3) return setErro('O endereço precisa ter pelo menos 3 letras ou números.');
    setCriando(true);
    setErro('');
    try {
      await dados.criarRestaurante(nome.trim(), s);
      navegar(`/r/${s}/painel`);
    } catch (err) {
      setErro(err.message);
      setCriando(false);
    }
  }

  async function sair() {
    await dados.sair();
    navegar('/');
  }

  return (
    <main className="grao min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <header className="flex items-center justify-between">
          <Link to="/"><Marca className="text-3xl" /></Link>
          {dados.modo === 'supabase' && (
            <button onClick={sair} className="botao-claro py-2 text-sm"><LogOut size={16} /> Sair</button>
          )}
        </header>

        <h1 className="titulo mt-12 text-4xl font-black md:text-5xl">Meus restaurantes</h1>
        {lista && lista.length === 0 && <p className="mt-2 text-tinta/60">Você ainda não tem restaurante. Cadastre o primeiro abaixo.</p>}

        <ul className="mt-8 space-y-3">
          {(lista ?? []).map((r, i) => (
            <li key={r.id} className="animate-sobe" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-creme p-5 ring-1 ring-tinta/10">
                <div className="min-w-0 flex-1">
                  <p className="titulo text-2xl font-black">{r.nome}</p>
                  <p className="font-mono text-sm text-tinta/50">/r/{r.slug} · {r.papel === 'dono' ? 'dono' : 'equipe'}</p>
                </div>
                <Link to={`/r/${r.slug}/cozinha`} className="botao-claro py-2 text-sm"><ChefHat size={16} /> Cozinha</Link>
                <Link to={`/r/${r.slug}/painel`} className="botao-escuro py-2 text-sm">Painel <ArrowRight size={16} /></Link>
              </div>
            </li>
          ))}
        </ul>

        <form onSubmit={criar} className="serrilha-baixo mt-12 space-y-4 bg-creme p-7 shadow-md">
          <h2 className="titulo flex items-center gap-2 text-2xl font-black"><Plus size={22} /> Cadastrar restaurante</h2>
          <div>
            <label className="rotulo" htmlFor="nome">Nome do estabelecimento</label>
            <input id="nome" required minLength={2} maxLength={80} className="campo" placeholder="Ex.: Lanchonete do Zé" value={nome}
              onChange={(e) => { setNome(e.target.value); if (!slugManual) setSlug(paraSlug(e.target.value)); }} />
          </div>
          <div>
            <label className="rotulo" htmlFor="slug">Endereço</label>
            <div className="flex items-center rounded-xl bg-papel ring-1 ring-tinta/15 focus-within:ring-2 focus-within:ring-tomate">
              <span className="pl-4 font-mono text-sm text-tinta/50">{window.location.host}/r/</span>
              <input id="slug" required className="w-full bg-transparent py-3 pr-4 font-mono outline-none" value={slug}
                onChange={(e) => { setSlugManual(true); setSlug(paraSlug(e.target.value)); }} />
            </div>
            <p className="mt-1 text-xs text-tinta/50">É o endereço que vai nos QR codes. Só letras minúsculas, números e hífen.</p>
          </div>
          {erro && <p role="alert" className="text-sm font-medium text-tomate">{erro}</p>}
          <button className="botao-principal" disabled={criando}>{criando ? 'Criando…' : 'Criar restaurante'}</button>
        </form>
      </div>
    </main>
  );
}
