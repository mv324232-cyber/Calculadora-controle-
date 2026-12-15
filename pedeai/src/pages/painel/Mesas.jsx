import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ExternalLink, Printer, Trash2 } from 'lucide-react';
import { useAoVivo, useRestaurante } from '../../lib/dados';
import Marca from '../../components/Marca';
import { Titulo } from './Contas';

export const linkDaMesa = (slug, numero) => `${window.location.origin}/r/${slug}/mesa/${numero}`;

export default function Mesas() {
  const { api, info } = useRestaurante();
  const mesas = useAoVivo((r) => r.mesas());
  const [numero, setNumero] = useState('');
  const [erro, setErro] = useState('');

  const lista = mesas.valor ?? [];
  const proxima = lista.reduce((m, x) => Math.max(m, x.numero), 0) + 1;

  async function criar(e) {
    e.preventDefault();
    const n = Number(numero || proxima);
    if (!Number.isInteger(n) || n < 1) return setErro('Número de mesa inválido.');
    try {
      await api.criarMesa(n);
      setNumero('');
      setErro('');
    } catch (err) {
      setErro(err.message);
    }
  }

  async function remover(m) {
    if (!confirm(`Remover a mesa ${m.numero}? O QR code impresso dela deixa de funcionar.`)) return;
    try { await api.removerMesa(m.id); } catch (err) { alert(err.message); }
  }

  return (
    <>
      <Titulo titulo="Mesas e QR codes" sub="Imprima e cole um QR em cada mesa. O cliente aponta a câmera e já pede.">
        <button onClick={() => window.print()} className="botao-escuro"><Printer size={18} /> Imprimir todos</button>
      </Titulo>

      <form onSubmit={criar} className="nao-imprimir mb-8 flex flex-wrap items-center gap-2">
        <input type="number" min={1} className="campo w-40 font-mono" placeholder={`Nº ${proxima}`} value={numero} onChange={(e) => setNumero(e.target.value)} />
        <button className="botao-claro">Adicionar mesa</button>
        {erro && <p role="alert" className="text-sm font-medium text-tomate">{erro}</p>}
      </form>

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3 print:gap-8">
        {lista.map((m) => <CartaoQR key={m.id} mesa={m} info={info} onRemover={() => remover(m)} />)}
      </div>
    </>
  );
}

function CartaoQR({ mesa, info, onRemover }) {
  const [img, setImg] = useState('');
  const link = linkDaMesa(info.slug, mesa.numero);

  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, width: 480, color: { dark: '#1C1A17', light: '#FBF7EF' } }).then(setImg);
  }, [link]);

  return (
    <article className="group relative break-inside-avoid rounded-3xl bg-creme p-5 text-center shadow-sm ring-1 ring-tinta/10">
      <p className="titulo truncate text-xl font-black">{info.nome}</p>
      {img && <img src={img} alt={`QR code da mesa ${mesa.numero}`} className="mx-auto my-3 w-full max-w-[180px]" />}
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-tinta/50">Aponte a câmera e peça</p>
      <p className="titulo text-4xl font-black text-tomate">Mesa {mesa.numero}</p>
      <p className="mt-2 text-[10px] text-tinta/40">pedidos por <Marca className="text-[11px]" /></p>
      <div className="nao-imprimir absolute right-3 top-3 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
        <a href={link} target="_blank" rel="noreferrer" aria-label={`Abrir mesa ${mesa.numero}`} className="grid h-8 w-8 place-items-center rounded-full bg-papel hover:bg-tinta hover:text-creme"><ExternalLink size={15} /></a>
        <button onClick={onRemover} aria-label={`Remover mesa ${mesa.numero}`} className="grid h-8 w-8 place-items-center rounded-full bg-papel hover:bg-tomate hover:text-creme"><Trash2 size={15} /></button>
      </div>
    </article>
  );
}
