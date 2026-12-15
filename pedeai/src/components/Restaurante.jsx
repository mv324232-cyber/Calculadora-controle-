import { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { apiDoRestaurante, RestauranteContexto } from '../lib/dados';
import Marca from './Marca';

// Envolve todas as telas de /r/:slug e fornece os dados daquele restaurante.
export default function Restaurante() {
  const { slug } = useParams();
  const api = useMemo(() => apiDoRestaurante(slug), [slug]);
  const [info, setInfo] = useState(undefined);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    setInfo(undefined);
    setErro(false);
    api.info().then(setInfo).catch(() => setErro(true));
  }, [api]);

  if (erro) return <Aviso titulo="Sem conexão" texto="Não conseguimos carregar agora. Verifique a internet e recarregue a página." />;
  if (info === undefined) return <div className="grao min-h-screen" />;
  if (!info) return <Aviso titulo="Restaurante não encontrado" texto="Confira o endereço ou o QR code. Se o problema continuar, fale com o estabelecimento." />;

  return (
    <RestauranteContexto.Provider value={{ api, info, base: `/r/${info.slug}` }}>
      <Outlet />
    </RestauranteContexto.Provider>
  );
}

export function Aviso({ titulo, texto, children }) {
  return (
    <main className="grao grid min-h-screen place-items-center p-8 text-center">
      <div className="max-w-sm animate-sobe">
        <Link to="/"><Marca className="text-3xl" /></Link>
        <h1 className="titulo mt-8 text-3xl font-black">{titulo}</h1>
        <p className="mt-3 text-tinta/70">{texto}</p>
        {children}
      </div>
    </main>
  );
}
