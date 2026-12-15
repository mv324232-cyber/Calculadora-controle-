import { useCallback, useEffect, useRef, useState } from 'react';
import { local } from './local';
import { criarSupabase } from './supabase';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const dados = url && chave ? criarSupabase(url, chave) : local;

// Carrega algo e recarrega sozinho quando qualquer dado muda (tempo real).
export function useAoVivo(carregar, deps = []) {
  const [valor, setValor] = useState(null);
  const [erro, setErro] = useState(null);
  const carregarRef = useRef(carregar);
  carregarRef.current = carregar;

  const recarregar = useCallback(async () => {
    try {
      setValor(await carregarRef.current());
      setErro(null);
    } catch (e) {
      console.error(e);
      setErro(e.message || 'Erro ao carregar.');
    }
  }, []);

  useEffect(() => {
    recarregar();
    return dados.assinar(recarregar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { valor, erro, recarregar };
}
