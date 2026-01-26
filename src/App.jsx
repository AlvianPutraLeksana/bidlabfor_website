import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./page/Login";
import Dashboard from "./page/Dashboard";
import Data from "./page/Data";
import AgendaPerkara from "./page/AgendaPerkara";
import AboutVisiMisi from "./page/AboutVisiMisi";

function App() {
  const token = localStorage.getItem("token");

  return (
    <Routes>
      {/* Halaman utama langsung ke Dashboard (public) */}
      <Route path="/" element={<Dashboard />} />

      {/* Alias ke Dashboard */}
      <Route path="/dashboard" element={<Dashboard />} />

      {/* Halaman login terpisah; kalau sudah login otomatis diarahkan ke dashboard */}
      <Route
        path="/login"
        element={token ? <Navigate to="/dashboard" replace /> : <Login />}
      />

      {/* Halaman lain dibiarkan public sesuai desain saat ini */}
      <Route path="/data" element={<Data />} />
      <Route path="/about-visi-misi" element={<AboutVisiMisi />} />

      {/* Agenda Perkara: WAJIB LOGIN */}
      <Route
        path="/agenda-perkara"
        element={token ? <AgendaPerkara /> : <Navigate to="/login" replace />}
      />

      {/* Fallback: kalau route tidak dikenal, arahkan ke dashboard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
