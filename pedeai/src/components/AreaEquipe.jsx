import { useEffect, useState } from 'react';
import { dados } from '../lib/dados';
import Marca from './Marca';

// Protege a cozinha e o painel: no Supabase exige login da equipe.
export default function AreaEquipe({ children, escuro = false }) {
  const [usuario, setUsuario] = useState(undefined);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { dados.sessao().then(setUsuario); }, []);

  if (usuario === undefined) return <div className={`min-h-screen ${escuro ? 'bg-carvao' : 'bg-papel'}`} />;
  if (usuario) return children;

  async function entrar(e) {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    try {
      await dados.entrar(email, senha);
      setUsuario(await dados.sessao());
    } catch {
      setErro('E-mail ou senha incorretos.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="grao grid min-h-screen place-items-center p-6">
      <form onSubmit={entrar} className="w-full max-w-sm animate-sobe space-y-4 rounded-3xl bg-creme p-8 shadow-xl ring-1 ring-tinta/10">
        <Marca className="text-4xl" />
        <p className="text-tinta/70">Área da equipe. Entre com o acesso do restaurante.</p>
        <div>
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input id="email" type="email" required autoComplete="username" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="senha">Senha</label>
          <input id="senha" type="password" required autoComplete="current-password" className="campo" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {erro && <p role="alert" className="text-sm font-medium text-tomate">{erro}</p>}
        <button className="botao-principal w-full" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
