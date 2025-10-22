import React, { useState, useEffect } from "react";
import "./Data.css";
import Navbar from "./Navbar";
import puslabforLogo from "../assets/PusLabFor.png";

const Data = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [, setTableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [_error, setError] = useState(null);

  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    officers: 15,
  });

  // Fetch data from API
  useEffect(() => {
    fetchAgendaPerkara();
  }, []);

  const fetchAgendaPerkara = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://08221d829988.ngrok-free.app/api/agenda-perkara",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const result = await response.json();
      console.log("API Response:", result);

      let dataArray = [];

      if (Array.isArray(result)) {
        dataArray = result;
      } else if (result.data && Array.isArray(result.data)) {
        dataArray = result.data;
      } else if (
        result.agenda_perkara &&
        Array.isArray(result.agenda_perkara)
      ) {
        dataArray = result.agenda_perkara;
      } else if (typeof result === "object" && result !== null) {
        dataArray = [result];
      } else {
        throw new Error("Invalid data format from API");
      }

      console.log("Data Array:", dataArray);

      const transformedData = dataArray.map((item) => ({
        id: item.no || item.no_lab || "N/A",
        jenis: item.kasus || "Forensik Digital",
        tanggal: formatDate(
          item.tanggal_lp || item.terima_berkas_tanggal_masuk_subbid
        ),
        status: item.status_kasus === "In Progress" ? "Proses" : "Selesai",
        petugas: item.asal_kesatuan || item.asal_surat || "Tim Forensik",
        priority: determinePriority(item.kasus),
        fullData: item,
      }));

      console.log("Transformed Data:", transformedData);

      setTableData(transformedData);
      calculateStats(transformedData);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(err.message);
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const options = { day: "numeric", month: "short", year: "numeric" };
    return date.toLocaleDateString("id-ID", options);
  };

  const determinePriority = (kasus) => {
    const highPriorityCases = [
      "pembunuhan",
      "terorisme",
      "narkoba",
      "perusakan",
    ];
    const mediumPriorityCases = [
      "pencurian",
      "penipuan",
      "penggelapan",
      "demo",
    ];

    const kasusLower = (kasus || "").toLowerCase();

    if (highPriorityCases.some((keyword) => kasusLower.includes(keyword))) {
      return "High";
    } else if (
      mediumPriorityCases.some((keyword) => kasusLower.includes(keyword))
    ) {
      return "Medium";
    }
    return "Low";
  };

  const calculateStats = (data) => {
    const total = data.length;
    const inProgress = data.filter((item) => item.status === "Proses").length;
    const completed = data.filter((item) => item.status === "Selesai").length;

    setStats({
      total,
      inProgress,
      completed,
      officers: 15,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);

    const observerOptions = {
      threshold: 0.1,
      rootMargin: "0px 0px -100px 0px",
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    }, observerOptions);

    document.querySelectorAll(".animate-on-scroll").forEach((el) => {
      observer.observe(el);
    });

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      observer.disconnect();
    };
  }, []);

  const caseData = [
    { month: "Jan", cases: 35 },
    { month: "Feb", cases: 42 },
    { month: "Mar", cases: 28 },
    { month: "Apr", cases: 38 },
    { month: "Mei", cases: 45 },
    { month: "Jun", cases: 52 },
  ];

  const maxCases = Math.max(...caseData.map((d) => d.cases));

  const pieData = [
    { label: "Forensik Digital", percentage: 62, color: "#0066ff" },
    { label: "Analisis DNA", percentage: 25, color: "#00d9ff" },
    { label: "Toksikologi", percentage: 13, color: "#00ff88" },
  ];

  return (
    <div className="data-wrapper">
      {/* Loading Overlay */}
      {loading && <div className="loading-overlay">Memuat...</div>}

      {/* Cursor Follower */}
      <div
        className="cursor-follower"
        style={{
          left: `${mousePosition.x}px`,
          top: `${mousePosition.y}px`,
        }}
      />

      {/* Floating Shapes Background */}
      <div className="floating-shapes">
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className="shape"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 10}s`,
              animationDuration: `${15 + Math.random() * 10}s`,
            }}
          />
        ))}
      </div>

      {/* ===== NAVBAR - GANTI DENGAN COMPONENT ===== */}
      <Navbar />

      {/* ===== HERO SECTION ===== */}
      <section className="hero-data">
        <div className="hero-overlay">
          <div className="gradient-orb orb-1"></div>
          <div className="gradient-orb orb-2"></div>
          <div className="gradient-orb orb-3"></div>
          <div className="particles">
            {[...Array(20)].map((_, i) => (
              <div
                key={i}
                className="particle"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: `${3 + Math.random() * 4}s`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-icon">
              <img src={puslabforLogo} alt="Icon" className="hero-logo-img" />
            </div>
            <h1 className="hero-title">Data Kasus Forensik</h1>
            <p className="hero-subtitle">
              Informasi dan Statistik Kasus Laboratorium Digital
            </p>
          </div>
        </div>
      </section>

      {/* ===== MAIN CONTENT ===== */}
      <main className="data-content">
        {/* Date Badge */}
        <div className="date-badge animate-on-scroll">
          <span className="date-day">20 Oktober</span>
          <span className="date-year">2025</span>
        </div>

        {/* Statistics Cards */}
        <div className="stats-grid animate-on-scroll">
          <div className="stat-card">
            <div className="stat-icon-wrapper">
              <span className="stat-icon">📊</span>
            </div>
            <div className="stat-info">
              <h4>Total Kasus</h4>
              <p className="stat-number">{stats.total}</p>
              <span className="stat-label">Tahun 2025</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper">
              <span className="stat-icon">⏳</span>
            </div>
            <div className="stat-info">
              <h4>Dalam Proses</h4>
              <p className="stat-number">{stats.inProgress}</p>
              <span className="stat-label">Sedang ditangani</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper">
              <span className="stat-icon">✅</span>
            </div>
            <div className="stat-info">
              <h4>Selesai</h4>
              <p className="stat-number">{stats.completed}</p>
              <span className="stat-label">Kasus selesai</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper">
              <span className="stat-icon">👥</span>
            </div>
            <div className="stat-info">
              <h4>Tim Forensik</h4>
              <p className="stat-number">{stats.officers}</p>
              <span className="stat-label">Petugas aktif</span>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="charts-container animate-on-scroll">
          {/* Bar Chart */}
          <div className="chart-section">
            <h3 className="chart-title">Statistik Kasus per Bulan</h3>
            <div className="bar-chart">
              {caseData.map((data, index) => (
                <div key={index} className="bar-wrapper">
                  <div
                    className="bar"
                    style={{ height: `${(data.cases / maxCases) * 100}%` }}
                  >
                    <span className="bar-value">{data.cases}</span>
                  </div>
                  <span className="bar-label">{data.month}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pie Chart */}
          <div className="chart-section">
            <h3 className="chart-title">Distribusi Jenis Kasus</h3>
            <div className="pie-chart-container">
              <svg viewBox="0 0 100 100" className="pie-svg">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#0066ff"
                  strokeWidth="20"
                  strokeDasharray="157 251"
                  transform="rotate(-90 50 50)"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#00d9ff"
                  strokeWidth="20"
                  strokeDasharray="63 345"
                  strokeDashoffset="-157"
                  transform="rotate(-90 50 50)"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#00ff88"
                  strokeWidth="20"
                  strokeDasharray="31 377"
                  strokeDashoffset="-220"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div className="pie-center-text">
                <div className="pie-total">{stats.total}</div>
                <div className="pie-label">Total Kasus</div>
              </div>
            </div>
            <div className="pie-legend">
              {pieData.map((item, index) => (
                <div key={index} className="legend-item">
                  <span
                    className="legend-color"
                    style={{ background: item.color }}
                  ></span>
                  <span className="legend-text">{item.label}</span>
                  <span className="legend-percentage">{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="footer-astra">
        <div className="footer-container">
          <div className="footer-content">
            <div className="footer-logo">
              <img src={puslabforLogo} alt="Logo" />
              <p>Puslabfor POLRI</p>
            </div>
            <p className="footer-text">
              © 2025 Puslabfor POLRI - Bidang Laboratorium Digital Forensik
            </p>
            <p className="footer-tagline">
              Melayani dengan Integritas dan Profesionalisme
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Data;
