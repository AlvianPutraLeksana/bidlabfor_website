import React, { useState, useEffect } from "react";
import "./Data.css";
import Navbar from "./Navbar";
import puslabforLogo from "../assets/PusLabFor.png";

const Data = () => {
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    officers: 7,
  });

  useEffect(() => {
    fetchAgendaPerkara();
    const interval = setInterval(() => {
      fetchAgendaPerkara();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // ✅ Konversi URL absolut backend → path relatif agar lewat Vite proxy (hindari CORS)
  // Contoh: "http://puslabfor-backend-production.up.railway.app/api/agenda-perkara?page=2"
  //       → "/api/agenda-perkara?page=2"
  const toRelativeUrl = (url) => {
    if (!url || url === "null") return null;
    try {
      const parsed = new URL(url);
      // Ambil hanya pathname + search (query string), buang domain
      return parsed.pathname + parsed.search;
    } catch {
      // Jika sudah relatif atau invalid, kembalikan apa adanya
      return url;
    }
  };

  const fetchAgendaPerkara = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Token tidak ditemukan. Silakan login kembali.");
      }

      const collected = [];
      const MAX_PAGES = 500;

      // ✅ Helper: ekstrak items & next URL dari berbagai struktur response Laravel
      const parseResponse = (responseData) => {
        let items = [];
        let nextUrl = null;

        const root = responseData;

        if (Array.isArray(root)) {
          return { items: root, nextUrl: null };
        }

        // Cari paginator: bisa di root atau root.data
        const paginator =
          root?.data &&
          typeof root.data === "object" &&
          !Array.isArray(root.data)
            ? root.data
            : root;

        if (Array.isArray(paginator?.data)) {
          items = paginator.data;
        } else if (Array.isArray(root?.data)) {
          items = root.data;
        }

        // Ambil raw next URL lalu konversi ke relatif
        const rawNext =
          paginator?.next_page_url ||
          paginator?.links?.next ||
          root?.next_page_url ||
          root?.links?.next ||
          null;

        nextUrl = toRelativeUrl(rawNext);

        // Fallback: hitung dari current_page & last_page
        if (!nextUrl) {
          const cur =
            paginator?.current_page ??
            paginator?.meta?.current_page ??
            root?.current_page;
          const last =
            paginator?.last_page ??
            paginator?.meta?.last_page ??
            root?.last_page;
          if (cur && last && cur < last) {
            nextUrl = `/api/agenda-perkara?page=${cur + 1}`;
          }
        }

        return { items, nextUrl };
      };

      // ✅ Loop ambil SEMUA halaman via Vite proxy (path relatif)
      let pageNum = 1;
      let url = `/api/agenda-perkara?page=1`;

      for (let i = 0; i < MAX_PAGES; i++) {
        console.log(`📄 Fetching page ${pageNum}: ${url}`);

        const resp = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!resp.ok) {
          if (resp.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/";
            return;
          }
          throw new Error(`HTTP Error: ${resp.status} - ${resp.statusText}`);
        }

        const data = await resp.json();

        if (i === 0) {
          console.log("📥 Raw response page 1:", data);
        }

        const { items, nextUrl } = parseResponse(data);

        console.log(
          `  ✅ Page ${pageNum}: ${items.length} items, next: ${nextUrl}`
        );

        if (items.length > 0) {
          collected.push(...items);
        }

        if (!nextUrl) break;

        url = nextUrl; // sudah relatif, aman lewat Vite proxy
        pageNum++;
      }

      console.log(`📊 Total semua data terkumpul: ${collected.length} rows`);

      if (collected.length === 0) {
        setTableData([]);
        calculateStats([]);
        setLoading(false);
        return;
      }

      // ✅ Helper: ambil timestamp terbaik dari item untuk sorting
      const getItemDate = (item) => {
        const raw =
          item.terima_berkas_tanggal_masuk_subbid ||
          item.tanggal_laporan ||
          item.tanggal_surat_permintaan ||
          item.created_at ||
          null;
        if (!raw) return 0;
        const d = new Date(raw);
        return isNaN(d.getTime()) ? 0 : d.getTime();
      };

      // ✅ Sort: terbaru paling atas (descending)
      const sortedData = [...collected].sort(
        (a, b) => getItemDate(b) - getItemDate(a)
      );

      // ✅ Transform semua data
      const transformedData = sortedData.map((item, index) => {
        let status = "Proses";
        const statusValue = item.status_kasus || "";
        if (statusValue === "Complete" || statusValue === "Completed") {
          status = "Selesai";
        }

        return {
          id:
            item.no_lab ||
            item.no_buku_dfat ||
            item.id ||
            `CASE-${index + 1}`,
          jenis: item.kasus || "Forensik Digital",
          tanggal: formatDate(
            item.terima_berkas_tanggal_masuk_subbid || item.tanggal_laporan
          ),
          status,
          petugas:
            item.asal_surat_lembaga_pengirim ||
            item.nama_penyidik_pengirim ||
            "Tim Forensik",
          priority: item.prioritas || "Biasa",
          fullData: item,
          _sortDate: getItemDate(item),
        };
      });

      console.log("✅ Total transformed:", transformedData.length);

      setTableData(transformedData);
      calculateStats(transformedData);
      setLoading(false);
    } catch (err) {
      console.error("❌ ERROR:", err.message);

      if (err.message.includes("Failed to fetch") || err.name === "TypeError") {
        setError("Tidak dapat terhubung ke server. Periksa koneksi.");
      } else if (err.message.includes("401")) {
        setError("Token authentication gagal. Silakan login ulang.");
      } else if (err.message.includes("404")) {
        setError("Endpoint tidak ditemukan. Pastikan backend berjalan.");
      } else {
        setError(err.message);
      }

      setTableData([]);
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";
    const options = { day: "numeric", month: "short", year: "numeric" };
    return date.toLocaleDateString("id-ID", options);
  };

  const calculateStats = (data) => {
    const total = data.length;
    const inProgress = data.filter((item) => item.status === "Proses").length;
    const completed = data.filter((item) => item.status === "Selesai").length;
    setStats({ total, inProgress, completed, officers: 7 });
  };

  const generateMonthlyData = () => {
    const monthNames = [
      "Jan","Feb","Mar","Apr","Mei","Jun",
      "Jul","Agu","Sep","Okt","Nov","Des",
    ];
    const monthlyCounts = Array(12).fill(0);

    tableData.forEach((item) => {
      const dateStr =
        item.fullData.terima_berkas_tanggal_masuk_subbid ||
        item.fullData.tanggal_laporan;
      if (dateStr) {
        const date = new Date(dateStr);
        const monthIndex = date.getMonth();
        if (monthIndex >= 0 && monthIndex < 12) {
          monthlyCounts[monthIndex]++;
        }
      }
    });

    return monthNames.map((month, index) => ({
      month,
      cases: monthlyCounts[index],
    }));
  };

  const generatePieData = () => {
    if (tableData.length === 0) {
      return [
        { label: "Forensik Digital", percentage: 0, color: "#0066ff", count: 0 },
        { label: "Analisis DNA", percentage: 0, color: "#00d9ff", count: 0 },
        { label: "Toksikologi", percentage: 0, color: "#00ff88", count: 0 },
      ];
    }

    const kasusCount = {};
    tableData.forEach((item) => {
      const jenis = item.jenis || "Lainnya";
      kasusCount[jenis] = (kasusCount[jenis] || 0) + 1;
    });

    const total = tableData.length;
    const colors = [
      "#0066ff","#00d9ff","#00ff88","#ff6b6b","#ffd93d","#a29bfe",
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

  // ✅ Ambil 10 data TERBARU (tableData sudah sorted descending)
  const latestTenData = tableData.slice(0, 10);

  useEffect(() => {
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

    return () => observer.disconnect();
  }, [tableData]);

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

        {/* Stats Cards */}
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

        {/* Charts */}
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

        {/* ✅ Tabel: 10 data TERBARU, diurutkan terbaru di atas */}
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
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div>
              <h3 className="chart-title" style={{ marginBottom: "4px" }}>
                10 Kasus Terbaru
              </h3>
              <p
                style={{
                  color: "rgba(255,255,255,0.5)",
                  fontSize: "13px",
                  margin: 0,
                }}
              >
                Diurutkan dari yang paling baru · Total seluruh kasus:{" "}
                <strong style={{ color: "#00d9ff" }}>{stats.total}</strong>
              </p>
            </div>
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

          {latestTenData.length === 0 && !loading ? (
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
                    {["#", "No. Kasus", "Jenis Kasus", "Tanggal Masuk", "Status", "Prioritas", "Pengirim"].map(
                      (col, i) => (
                        <th
                          key={i}
                          style={{
                            padding: "15px",
                            textAlign: i === 0 || i === 4 || i === 5 ? "center" : "left",
                            color: "rgba(255,255,255,0.6)",
                            fontWeight: 600,
                            fontSize: "13px",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {col}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {latestTenData.map((item, index) => (
                    <tr
                      key={index}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.05)",
                        transition: "background 0.2s ease",
                        background:
                          index === 0
                            ? "rgba(0, 217, 255, 0.05)"
                            : "transparent",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background =
                          "rgba(255,255,255,0.05)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background =
                          index === 0
                            ? "rgba(0, 217, 255, 0.05)"
                            : "transparent";
                      }}
                    >
                      <td style={{ padding: "15px", textAlign: "center" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "28px",
                            height: "28px",
                            borderRadius: "50%",
                            background:
                              index === 0
                                ? "linear-gradient(135deg, #0066ff, #00d9ff)"
                                : "rgba(255,255,255,0.1)",
                            fontSize: "12px",
                            fontWeight: "700",
                          }}
                        >
                          {index + 1}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "15px",
                          fontFamily: "monospace",
                          fontSize: "13px",
                          color: "#00d9ff",
                        }}
                      >
                        {item.id}
                      </td>
                      <td style={{ padding: "15px" }}>{item.jenis}</td>
                      <td
                        style={{
                          padding: "15px",
                          color: "rgba(255,255,255,0.7)",
                          fontSize: "13px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.tanggal}
                      </td>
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
                            whiteSpace: "nowrap",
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
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "15px",
                          color: "rgba(255,255,255,0.8)",
                          fontSize: "13px",
                        }}
                      >
                        {item.petugas}
                      </td>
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