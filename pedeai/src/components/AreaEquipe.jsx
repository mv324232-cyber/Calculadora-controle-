import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { dados, useRestaurante } from '../lib/dados';
import { Aviso } from './Restaurante';

// Protege a cozinha e o painel: exige login e que o usuário seja da equipe
// deste restaurante. A regra de verdade está no banco (RLS); isto só orienta a tela.
export default function AreaEquipe({ children, escuro = false }) {
  const { api, info } = useRestaurante();
  const local = useLocation();
  const [estado, setEstado] = useState('carregando');

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (api.demo) return vivo && setEstado('ok');
      const usuario = await dados.sessao();
      if (!usuario) return vivo && setEstado('sem-login');
      const ok = await api.souEquipe().catch(() => false);
      if (vivo) setEstado(ok ? 'ok' : 'sem-acesso');
    })();
    return () => { vivo = false; };
  }, [api]);

  if (estado === 'carregando') return <div className={`min-h-screen ${escuro ? 'bg-carvao' : 'bg-papel'}`} />;
  if (estado === 'sem-login') return <Navigate to={`/entrar?volta=${encodeURIComponent(local.pathname)}`} replace />;
  if (estado === 'sem-acesso') {
    return (
      <Aviso titulo="Sem acesso" texto={`Sua conta não faz parte da equipe de ${info.nome}. Peça ao dono para adicionar você.`}>
        <Link to="/restaurantes" className="botao-escuro mt-6">Meus restaurantes</Link>
      </Aviso>
    );
  }
  return children;
}
