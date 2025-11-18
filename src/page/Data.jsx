import React, { useState, useEffect } from "react";
import "./Data.css";
import Navbar from "./Navbar";
import puslabforLogo from "../assets/PusLabFor.png";

const Data = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    officers: 7,
  });

  // Fetch data from API
  useEffect(() => {
    fetchAgendaPerkara();
    // Auto refresh setiap 30 detik untuk real-time
    const interval = setInterval(() => {
      fetchAgendaPerkara();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchAgendaPerkara = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      const API_URL = "https://c50fbb92d367.ngrok-free.app/api/agenda-perkara";

      console.log("🔄 Fetching from:", API_URL);
      console.log("🔑 Token:", token ? "✅ Available" : "❌ Missing");

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });

      console.log("📡 Response status:", response.status);

      if (!response.ok) {
        throw new Error(
          `HTTP Error: ${response.status} - ${response.statusText}`
        );
      }

      const result = await response.json();
      console.log("✅ API Response:", result);
      console.log("📊 Response type:", typeof result);
      console.log("📦 Is array:", Array.isArray(result));

      // Jika response kosong atau null, gunakan mock data
      if (!result || (Array.isArray(result) && result.length === 0)) {
        console.warn("⚠️ Empty response from API, using mock data for testing");
        loadMockData();
        return;
      }

      let dataArray = [];

      // Ekstrak data dari struktur response API Laravel pagination
      if (Array.isArray(result)) {
        console.log("✓ Direct array response");
        dataArray = result;
      } else if (result && typeof result === "object") {
        // Response Laravel dengan pagination: result.data.data
        if (result.data && Array.isArray(result.data.data)) {
          console.log("✓ Found array in result.data.data (Laravel pagination)");
          dataArray = result.data.data;
        } else if (Array.isArray(result.data)) {
          console.log("✓ Found array in result.data");
          dataArray = result.data;
        } else if (Array.isArray(result.agenda_perkara)) {
          console.log("✓ Found array in result.agenda_perkara");
          dataArray = result.agenda_perkara;
        } else if (Array.isArray(result.items)) {
          console.log("✓ Found array in result.items");
          dataArray = result.items;
        } else if (Array.isArray(result.records)) {
          console.log("✓ Found array in result.records");
          dataArray = result.records;
        } else {
          console.log("⚠ Single object response, converting to array");
          dataArray = [result];
        }
      } else {
        throw new Error("Invalid data format from API");
      }

      console.log("📊 Total records found:", dataArray.length);
      console.log("📦 First record:", dataArray[0]);

      const transformedData = dataArray.map((item, index) => {
        console.log(`Processing item ${index}:`, item);

        // Mapping Status: "In Progress" → "Proses" | "Complete" → "Selesai"
        let status = "Proses";
        const statusValue = item.status_kasus || "";

        if (statusValue === "Complete" || statusValue === "Completed") {
          status = "Selesai";
        } else if (statusValue === "In Progress") {
          status = "Proses";
        }

        // Mapping Priority: hanya "Atensi" atau "Biasa"
        let priority = item.prioritas || "Biasa";

        return {
          id:
            item.no_lab || item.no_buku_dfat || item.id || `CASE-${index + 1}`,
          jenis: item.kasus || "Forensik Digital",
          tanggal: formatDate(
            item.terima_berkas_tanggal_masuk_subbid || item.tanggal_laporan
          ),
          status: status,
          petugas:
            item.asal_surat_lembaga_pengirim ||
            item.nama_penyidik_pengirim ||
            "Tim Forensik",
          priority: priority,
          fullData: item,
        };
      });

      console.log("\n=== Final Result ===");
      console.log("Total Transformed:", transformedData.length);

      setTableData(transformedData);
      calculateStats(transformedData);
      setLoading(false);
    } catch (err) {
      console.error("❌ ERROR ===", err);
      console.error("Error name:", err.name);
      console.error("Error message:", err.message);

      let errorMessage = err.message;

      if (err.message.includes("Failed to fetch") || err.name === "TypeError") {
        errorMessage =
          "Tidak dapat terhubung ke server. Menggunakan data testing.";
        console.warn("⚠️ Falling back to mock data");
        loadMockData();
        return;
      } else if (err.message.includes("401")) {
        errorMessage = "Token authentication gagal. Silakan login ulang.";
      } else if (err.message.includes("404")) {
        errorMessage =
          "Endpoint API tidak ditemukan. Cek URL: /api/agenda-perkara";
      }

      setError(errorMessage);
      setLoading(false);
    }
  };

  // Mock data untuk testing saat API tidak tersedia
  const loadMockData = () => {
    const mockData = [
      {
        no_buku_dfat: "001/LABFOR/X/2025",
        no_lab: "2021/FKF/2025",
        kasus: "Demo / Perusakan",
        asal_surat_lembaga_pengirim: "Satreskrim Polresta Semarang",
        nama_penyidik_pengirim: "Budi Santoso",
        tanggal_laporan: "2025-01-15",
        terima_berkas_tanggal_masuk_subbid: "2025-01-16",
        status_kasus: "In Progress",
        prioritas: "Atensi",
      },
      {
        no_buku_dfat: "002/LABFOR/X/2025",
        no_lab: "2022/FKF/2025",
        kasus: "Demo / Perusakan",
        asal_surat_lembaga_pengirim: "Satreskrim Polresta Semarang",
        nama_penyidik_pengirim: "Fakhry",
        tanggal_laporan: "2025-02-12",
        terima_berkas_tanggal_masuk_subbid: "2025-02-12",
        status_kasus: "In Progress",
        prioritas: "Biasa",
      },
      {
        no_buku_dfat: "003/LABFOR/X/2025",
        no_lab: "2023/FKF/2025",
        kasus: "Pencurian",
        asal_surat_lembaga_pengirim: "Polsek Tembalang",
        nama_penyidik_pengirim: "Ahmad Rifai",
        tanggal_laporan: "2025-03-05",
        terima_berkas_tanggal_masuk_subbid: "2025-03-06",
        status_kasus: "Complete",
        prioritas: "Biasa",
      },
    ];

    console.log("🧪 Using mock data:", mockData);

    const transformedData = mockData.map((item, index) => {
      let status = "Proses";
      if (
        item.status_kasus === "Complete" ||
        item.status_kasus === "Completed"
      ) {
        status = "Selesai";
      }

      return {
        id: item.no_lab || `CASE-${index + 1}`,
        jenis: item.kasus || "Forensik Digital",
        tanggal: formatDate(
          item.terima_berkas_tanggal_masuk_subbid || item.tanggal_laporan
        ),
        status: status,
        petugas:
          item.asal_surat_lembaga_pengirim ||
          item.nama_penyidik_pengirim ||
          "Tim Forensik",
        priority: item.prioritas || "Biasa",
        fullData: item,
      };
    });

    setTableData(transformedData);
    calculateStats(transformedData);
    setLoading(false);
    setError("⚠️ Menggunakan data testing (API tidak mengembalikan data)");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const options = { day: "numeric", month: "short", year: "numeric" };
    return date.toLocaleDateString("id-ID", options);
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

  // Generate chart data REAL dari API data (12 bulan penuh: Januari - Desember)
  const generateMonthlyData = () => {
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ];
    const monthlyCounts = Array(12).fill(0);

    // Hitung jumlah kasus per bulan dari data API
    tableData.forEach((item) => {
      if (
        item.fullData.terima_berkas_tanggal_masuk_subbid ||
        item.fullData.tanggal_laporan
      ) {
        const dateStr =
          item.fullData.terima_berkas_tanggal_masuk_subbid ||
          item.fullData.tanggal_laporan;
        const date = new Date(dateStr);
        const monthIndex = date.getMonth(); // 0 = Januari, 8 = September, dll

        if (monthIndex >= 0 && monthIndex < 12) {
          monthlyCounts[monthIndex]++;
        }
      }
    });

    console.log("📊 Monthly Distribution:", monthlyCounts);

    // Return semua 12 bulan dengan data masing-masing
    return monthNames.map((month, index) => ({
      month,
      cases: monthlyCounts[index],
    }));
  };

  // Generate pie chart data REAL dari API berdasarkan jenis kasus
  const generatePieData = () => {
    if (tableData.length === 0) {
      return [
        {
          label: "Forensik Digital",
          percentage: 0,
          color: "#0066ff",
          count: 0,
        },
        { label: "Analisis DNA", percentage: 0, color: "#00d9ff", count: 0 },
        { label: "Toksikologi", percentage: 0, color: "#00ff88", count: 0 },
      ];
    }

    // Hitung berdasarkan jenis kasus dari database
    const kasusCount = {};
    tableData.forEach((item) => {
      const jenis = item.jenis || "Lainnya";
      kasusCount[jenis] = (kasusCount[jenis] || 0) + 1;
    });

    const total = tableData.length;
    const colors = [
      "#0066ff",
      "#00d9ff",
      "#00ff88",
      "#ff6b6b",
      "#ffd93d",
      "#a29bfe",
    ];

    return Object.entries(kasusCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, count], index) => ({
        label,
        count,
        percentage: Math.round((count / total) * 100),
        color: colors[index] || "#6c5ce7",
      }));
  };

  const caseData = generateMonthlyData();
  const pieData = generatePieData();
  const maxCases = Math.max(...caseData.map((d) => d.cases), 1);

  // Calculate pie chart segments for SVG
  const calculatePieSegments = () => {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    let currentOffset = 0;

    return pieData.map((item) => {
      const dashArray = (item.percentage / 100) * circumference;
      const segment = {
        ...item,
        dashArray: `${dashArray} ${circumference}`,
        dashOffset: -currentOffset,
      };
      currentOffset += dashArray;
      return segment;
    });
  };

  const pieSegments = calculatePieSegments();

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

  return (
    <div className="data-wrapper">
      {loading && (
        <div className="loading-overlay">Memuat data real-time...</div>
      )}

      {error && (
        <div
          className="error-banner"
          style={{
            position: "fixed",
            top: "80px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#ff4444",
            color: "white",
            padding: "15px 30px",
            borderRadius: "8px",
            zIndex: 1000,
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          ❌ Error: {error}
          <button
            onClick={fetchAgendaPerkara}
            style={{
              marginLeft: "15px",
              padding: "5px 15px",
              background: "white",
              color: "#ff4444",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Coba Lagi
          </button>
        </div>
      )}

      <div
        className="cursor-follower"
        style={{
          left: `${mousePosition.x}px`,
          top: `${mousePosition.y}px`,
        }}
      />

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

      <Navbar />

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
              Informasi dan Statistik Kasus Laboratorium Digital (Real-time)
            </p>
          </div>
        </div>
      </section>

      <main className="data-content">
        <div className="date-badge animate-on-scroll">
          <span className="date-day">
            {new Date().toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
            })}
          </span>
          <span className="date-year">{new Date().getFullYear()}</span>
        </div>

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

        <div className="charts-container animate-on-scroll">
          <div className="chart-section" style={{ gridColumn: "1 / -1" }}>
            <h3 className="chart-title">
              Statistik Kasus per Bulan (Januari - Desember)
            </h3>
            <div
              className="bar-chart"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(12, 1fr)",
                gap: "10px",
                padding: "20px",
              }}
            >
              {caseData.map((data, index) => (
                <div key={index} className="bar-wrapper">
                  <div
                    className="bar"
                    style={{
                      height: `${
                        maxCases > 0 ? (data.cases / maxCases) * 100 : 0
                      }%`,
                      minHeight: data.cases > 0 ? "40px" : "20px",
                    }}
                  >
                    <span className="bar-value">{data.cases}</span>
                  </div>
                  <span className="bar-label">{data.month}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="chart-section">
            <h3 className="chart-title">Distribusi Jenis Kasus</h3>
            <div className="pie-chart-container">
              <svg viewBox="0 0 100 100" className="pie-svg">
                {pieSegments.map((segment, index) => (
                  <circle
                    key={index}
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={segment.color}
                    strokeWidth="20"
                    strokeDasharray={segment.dashArray}
                    strokeDashoffset={segment.dashOffset}
                    transform="rotate(-90 50 50)"
                  />
                ))}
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
                  <span className="legend-percentage">
                    {item.percentage}% ({item.count})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="table-section animate-on-scroll"
          style={{
            background: "rgba(255, 255, 255, 0.05)",
            backdropFilter: "blur(10px)",
            borderRadius: "20px",
            padding: "30px",
            marginTop: "40px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <h3 className="chart-title">Daftar Kasus Terkini</h3>
            <button
              onClick={fetchAgendaPerkara}
              disabled={loading}
              style={{
                padding: "10px 20px",
                background: "linear-gradient(135deg, #0066ff, #00d9ff)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: loading ? "not-allowed" : "pointer",
                fontSize: "14px",
                fontWeight: "600",
                opacity: loading ? 0.6 : 1,
              }}
            >
              🔄 Refresh Data
            </button>
          </div>

          {tableData.length === 0 && !loading ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px",
                color: "rgba(255,255,255,0.6)",
              }}
            >
              📋 Belum ada data kasus
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  color: "white",
                }}
              >
                <thead>
                  <tr
                    style={{ borderBottom: "2px solid rgba(255,255,255,0.1)" }}
                  >
                    <th style={{ padding: "15px", textAlign: "left" }}>
                      No. Kasus
                    </th>
                    <th style={{ padding: "15px", textAlign: "left" }}>
                      Jenis Kasus
                    </th>
                    <th style={{ padding: "15px", textAlign: "left" }}>
                      Tanggal
                    </th>
                    <th style={{ padding: "15px", textAlign: "center" }}>
                      Status
                    </th>
                    <th style={{ padding: "15px", textAlign: "center" }}>
                      Prioritas
                    </th>
                    <th style={{ padding: "15px", textAlign: "left" }}>
                      Petugas
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((item, index) => (
                    <tr
                      key={index}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.05)",
                        transition: "all 0.3s ease",
                      }}
                    >
                      <td style={{ padding: "15px" }}>{item.id}</td>
                      <td style={{ padding: "15px" }}>{item.jenis}</td>
                      <td style={{ padding: "15px" }}>{item.tanggal}</td>
                      <td style={{ padding: "15px", textAlign: "center" }}>
                        <span
                          style={{
                            padding: "5px 15px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background:
                              item.status === "Proses" ? "#ffa500" : "#00ff88",
                            color: "#000",
                          }}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td style={{ padding: "15px", textAlign: "center" }}>
                        <span
                          style={{
                            padding: "5px 15px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background:
                              item.priority === "Atensi"
                                ? "#ff4444"
                                : "#ffa500",
                            color: "#fff",
                          }}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td style={{ padding: "15px" }}>{item.petugas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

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
