import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { local } from './local';
import { criarSupabase } from './supabase';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const dados = url && chave ? criarSupabase(url, chave) : local;

// O restaurante "demo" roda sempre no navegador, mesmo com o banco ligado,
// para qualquer visitante testar sem conta.
export const SLUG_DEMO = 'demo';
export const apiDoRestaurante = (slug) =>
  slug === SLUG_DEMO ? local.restaurante(slug) : dados.restaurante(slug);

// Restaurante atual (vem da URL /r/:slug). Dá acesso aos dados só dele.
export const RestauranteContexto = createContext(null);

export function useRestaurante() {
  const r = useContext(RestauranteContexto);
  if (!r) throw new Error('useRestaurante fora de /r/:slug');
  return r;
}

// Carrega algo do restaurante e recarrega sozinho quando os dados mudam.
export function useAoVivo(carregar, deps = []) {
  const { api } = useRestaurante();
  const [valor, setValor] = useState(null);
  const [erro, setErro] = useState(null);
  const carregarRef = useRef(carregar);
  carregarRef.current = carregar;

  const recarregar = useCallback(async () => {
    try {
      setValor(await carregarRef.current(api));
      setErro(null);
    } catch (e) {
      console.error(e);
      setErro(e.message || 'Erro ao carregar.');
    }
  }, [api]);

  useEffect(() => {
    recarregar();
    return api.assinar(recarregar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, ...deps]);

  return { valor, erro, recarregar };
}
