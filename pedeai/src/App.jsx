import { Navigate, Route, Routes } from 'react-router-dom';
import Inicio from './pages/Inicio';
import Entrar from './pages/Entrar';
import Restaurantes from './pages/Restaurantes';
import Mesa from './pages/Mesa';
import Cozinha from './pages/Cozinha';
import Painel from './pages/Painel';
import Restaurante from './components/Restaurante';
import AreaEquipe from './components/AreaEquipe';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/restaurantes" element={<Restaurantes />} />
      <Route path="/r/:slug" element={<Restaurante />}>
        <Route index element={<Navigate to="painel" replace />} />
        <Route path="mesa/:numero" element={<Mesa />} />
        <Route path="cozinha" element={<AreaEquipe escuro><Cozinha /></AreaEquipe>} />
        <Route path="painel/*" element={<AreaEquipe><Painel /></AreaEquipe>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
