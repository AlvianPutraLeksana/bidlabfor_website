import React, { useState } from "react";
import axios from "axios";
import { FaUserAlt, FaLock } from "react-icons/fa";
import logo from "../assets/PusLabFor.png";
import forensicImg from "../assets/Forensic.png";
import "./Login.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      // Gunakan path relatif agar request lewat proxy Vite (/api -> VITE_API_BASE_URL)
      // Ini menghindari CORS karena browser tetap request ke origin yang sama (localhost:5173).
      const res = await axios.post(
        "/api/login",
        { email, password },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      console.log("=== LOGIN DEBUG START ===");
      console.log("Response Status:", res.status);
      console.log("Full Response:", res);
      console.log("Response Data:", res.data);

      // Cek berbagai kemungkinan nama field token
      const token =
        res?.data?.token ||
        res?.data?.access_token ||
        res?.data?.authToken ||
        res?.data?.accessToken ||
        res?.data?.jwt ||
        res?.data?.data?.token;

      console.log("Token found:", token);

      if (token && res.status === 200) {
        console.log("✅ LOGIN SUCCESS - Token found!");

        // Simpan token
        localStorage.setItem("token", token);

        // Verify
        const savedToken = localStorage.getItem("token");
        console.log("Token saved successfully:", savedToken === token);

        if (savedToken === token) {
          // Tampilkan pesan sukses
          setSuccess(true);

          // Redirect setelah 500ms
          setTimeout(() => {
            console.log("Redirecting to dashboard...");
            window.location.href = "/dashboard";
          }, 500);
        } else {
          setError("Gagal menyimpan token. Coba lagi.");
        }
      } else {
        console.error("❌ NO TOKEN IN RESPONSE!");
        setError(res?.data?.message || "Login gagal. Token tidak ditemukan.");
      }

      console.log("=== LOGIN DEBUG END ===");
    } catch (error) {
      console.error("=== LOGIN ERROR ===");
      console.error("Error:", error);

      if (error.response) {
        // Server merespon dengan status error (401, 404, 500, dll)
        const status = error.response.status;
        const data = error.response.data;

        console.error("Error Status:", status);
        console.error("Error Data:", data);

        if (status === 401) {
          setError("Email atau password salah! Silakan coba lagi.");
        } else if (status === 404) {
          const dataStr = typeof data === "string" ? data : (data?.toString?.() || "");
          const isNgrokOffline =
            dataStr.includes("ERR_NGROK_3200") || dataStr.includes("is offline");
          setError(
            isNgrokOffline
              ? "Backend/ngrok offline. Jalankan Laravel (php artisan serve) dan ngrok (ngrok http 8000), isi URL ngrok di .env sebagai VITE_API_BASE_URL, lalu restart: npm run dev"
              : "API endpoint tidak ditemukan. Hubungi admin."
          );
        } else if (status === 500) {
          setError("Server error. Hubungi admin.");
        } else {
          setError(data?.message || `Error ${status}: Login gagal.`);
        }
      } else if (error.request) {
        // Request dibuat tapi tidak ada response
        console.error("No response from server");
        setError(
          "Tidak dapat terhubung ke server. Pastikan backend berjalan dan ngrok aktif."
        );
      } else {
        // Error lain saat setup request
        console.error("Request setup error:", error.message);
        setError("Terjadi kesalahan. Silakan coba lagi.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-content">
        {/* BAGIAN KIRI (GAMBAR INDUSTRIAL) */}
        <div className="login-left">
          <div className="overlay"></div>
          <img
            src={forensicImg}
            alt="Forensic Background"
            className="login-image"
          />
          <div className="login-left-text">
            <h1>Forensic Access System</h1>
            <p>Secure, Analyze, Identify — Industrial Standard Access Portal</p>
          </div>
        </div>

        {/* BAGIAN KANAN (FORM LOGIN) */}
        <div className="login-right">
          <div className="login-box">
            <div className="login-logo">
              <img src={logo} alt="System Logo" className="logo-form" />
            </div>

            <h2 className="welcome-text">
              Welcome Pusat Laboratorium Forensic
            </h2>
            <p className="sub-text">Please sign in to continue</p>

            <form onSubmit={handleLogin}>
              <div className="input-group">
                <FaUserAlt className="input-icon" />
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                />
              </div>

              <div className="input-group">
                <FaLock className="input-icon" />
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>

              {error && <p className="error-text">{error}</p>}
              {success && (
                <p className="success-text">Login successful! Redirecting...</p>
              )}

              <button type="submit" className="login-button" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
