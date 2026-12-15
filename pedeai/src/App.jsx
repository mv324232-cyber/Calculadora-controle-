import { Navigate, Route, Routes } from 'react-router-dom';
import Inicio from './pages/Inicio';
import Mesa from './pages/Mesa';
import Cozinha from './pages/Cozinha';
import Painel from './pages/Painel';
import AreaEquipe from './components/AreaEquipe';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/mesa/:numero" element={<Mesa />} />
      <Route path="/cozinha" element={<AreaEquipe escuro><Cozinha /></AreaEquipe>} />
      <Route path="/painel/*" element={<AreaEquipe><Painel /></AreaEquipe>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
