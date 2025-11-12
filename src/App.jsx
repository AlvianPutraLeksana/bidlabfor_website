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
      <Route
        path="/"
        element={token ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        path="/dashboard"
        element={token ? <Dashboard /> : <Navigate to="/" replace />}
      />
      <Route
        path="/data"
        element={token ? <Data /> : <Navigate to="/" replace />}
      />
      <Route
        path="/agenda-perkara"
        element={token ? <AgendaPerkara /> : <Navigate to="/" replace />}
      />
      <Route
        path="/about-visi-misi"
        element={token ? <AboutVisiMisi /> : <Navigate to="/" replace />}
      />
    </Routes>
  );
}

export default App;
