export default function Marca({ className = '', claro = false }) {
  return (
    <span className={`titulo inline-flex items-baseline font-black tracking-tight ${className}`}>
      <span className={claro ? 'text-creme' : 'text-tinta'}>Pede</span>
      <span className="text-tomate">aí</span>
      <span className="ml-0.5 inline-block h-[.32em] w-[.32em] -translate-y-[.9em] rounded-full bg-mostarda" />
    </span>
  );
}
