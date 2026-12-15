import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { dados } from '../lib/dados';
import Marca from '../components/Marca';

// Só aceita voltar para caminhos internos (evita redirecionar para outro site).
const destinoSeguro = (v) => (v && v.startsWith('/') && !v.startsWith('//') ? v : '/restaurantes');

export default function Entrar() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const [modo, setModo] = useState(params.get('modo') === 'cadastro' ? 'cadastro' : 'entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const cadastro = modo === 'cadastro';

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    setAviso('');
    try {
      if (cadastro) {
        const r = await dados.cadastrar(email, senha);
        if (r?.precisaConfirmar) {
          setAviso('Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre aqui.');
          setModo('entrar');
          return;
        }
      } else {
        await dados.entrar(email, senha);
      }
      navegar(destinoSeguro(params.get('volta')), { replace: true });
    } catch (err) {
      setErro(cadastro ? err.message : 'E-mail ou senha incorretos.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="grao grid min-h-screen place-items-center p-6">
      <form onSubmit={enviar} className="w-full max-w-sm animate-sobe space-y-4 rounded-3xl bg-creme p-8 shadow-xl ring-1 ring-tinta/10">
        <Link to="/"><Marca className="text-4xl" /></Link>
        <h1 className="titulo text-2xl font-black">{cadastro ? 'Crie sua conta' : 'Entrar'}</h1>
        <p className="text-tinta/70">
          {cadastro ? 'Em seguida você cadastra o seu restaurante. Leva um minuto.' : 'Acesse a cozinha e o painel do seu restaurante.'}
        </p>
        {dados.modo === 'demo' && (
          <p className="rounded-xl bg-mostarda/30 p-3 text-sm">Modo demonstração: qualquer e-mail e senha funcionam.</p>
        )}
        <div>
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input id="email" type="email" required autoComplete="username" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="senha">Senha</label>
          <input id="senha" type="password" required minLength={8} autoComplete={cadastro ? 'new-password' : 'current-password'} className="campo" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {erro && <p role="alert" className="text-sm font-medium text-tomate">{erro}</p>}
        {aviso && <p role="status" className="text-sm font-medium text-manjericao">{aviso}</p>}
        <button className="botao-principal w-full" disabled={enviando}>
          {enviando ? 'Aguarde…' : cadastro ? 'Criar conta' : 'Entrar'}
        </button>
        <button type="button" onClick={() => setModo(cadastro ? 'entrar' : 'cadastro')} className="w-full text-sm font-semibold text-tinta/60 hover:text-tinta">
          {cadastro ? 'Já tenho conta' : 'Ainda não tenho conta'}
        </button>
      </form>
    </main>
  );
}
