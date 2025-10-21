import React, { useState, useEffect } from "react";
import "./Data.css";
import puslabforLogo from "../assets/PusLabFor.png";
import { useNavigate } from "react-router-dom";

const Data = () => {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [selectedCase, setSelectedCase] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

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

  // Apply filters and search
  useEffect(() => {
    applyFilters();
  }, [tableData, searchQuery, filterStatus, filterPriority]);

  const fetchAgendaPerkara = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://a01a796a8711.ngrok-free.app/api/agenda-perkara",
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
      console.log("API Response:", result); // Debug log

      // Handle different response formats
      let dataArray = [];

      if (Array.isArray(result)) {
        // Response is directly an array
        dataArray = result;
      } else if (result.data && Array.isArray(result.data)) {
        // Response is wrapped in {data: [...]}
        dataArray = result.data;
      } else if (
        result.agenda_perkara &&
        Array.isArray(result.agenda_perkara)
      ) {
        // Response is wrapped in {agenda_perkara: [...]}
        dataArray = result.agenda_perkara;
      } else if (typeof result === "object" && result !== null) {
        // Single object, convert to array
        dataArray = [result];
      } else {
        throw new Error("Invalid data format from API");
      }

      console.log("Data Array:", dataArray); // Debug log

      // Transform API data to table format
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

      console.log("Transformed Data:", transformedData); // Debug log

      setTableData(transformedData);
      calculateStats(transformedData);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(err.message);
      setLoading(false);

      // Don't load dummy data, show error instead
      // loadDummyData();
    }
  };

  const loadDummyData = () => {
    const dummyData = [
      {
        id: "KS-2025-001",
        jenis: "Forensik Digital",
        tanggal: "15 Oct 2025",
        status: "Proses",
        petugas: "Dr. Ahmad Suryanto",
        priority: "High",
      },
      {
        id: "KS-2025-002",
        jenis: "Analisis DNA",
        tanggal: "18 Oct 2025",
        status: "Proses",
        petugas: "Dr. Siti Rahayu",
        priority: "Medium",
      },
      {
        id: "KS-2024-998",
        jenis: "Toksikologi",
        tanggal: "10 Oct 2025",
        status: "Selesai",
        petugas: "Dr. Budi Santoso",
        priority: "Low",
      },
      {
        id: "KS-2024-997",
        jenis: "Ballistik",
        tanggal: "08 Oct 2025",
        status: "Selesai",
        petugas: "Dr. Rina Wijaya",
        priority: "High",
      },
      {
        id: "KS-2025-003",
        jenis: "Forensik Digital",
        tanggal: "20 Oct 2025",
        status: "Proses",
        petugas: "Dr. Ahmad Suryanto",
        priority: "Medium",
      },
    ];

    setTableData(dummyData);
    calculateStats(dummyData);
  };

  const applyFilters = () => {
    let filtered = [...tableData];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (item) =>
          item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.jenis.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.petugas.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply status filter
    if (filterStatus !== "all") {
      filtered = filtered.filter((item) => item.status === filterStatus);
    }

    // Apply priority filter
    if (filterPriority !== "all") {
      filtered = filtered.filter((item) => item.priority === filterPriority);
    }

    setFilteredData(filtered);
  };

  const handleExport = (format) => {
    const dataToExport = filteredData.length > 0 ? filteredData : tableData;

    if (format === "excel") {
      exportToExcel(dataToExport);
    } else if (format === "pdf") {
      exportToPDF(dataToExport);
    }

    setShowExportMenu(false);
  };

  const exportToExcel = (data) => {
    // Create CSV content
    const headers = [
      "No. Kasus",
      "Jenis Pemeriksaan",
      "Tanggal",
      "Status",
      "Petugas",
      "Prioritas",
    ];
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        [
          row.id,
          row.jenis,
          row.tanggal,
          row.status,
          row.petugas,
          row.priority,
        ].join(",")
      ),
    ].join("\n");

    // Create blob and download
    const blob = new Blob(["\ufeff" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Data_Kasus_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = (data) => {
    // Create HTML content for PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Data Kasus Forensik</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { color: #1e3a8a; margin: 10px 0; }
          .header p { color: #6b7280; margin: 5px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #1e3a8a; color: white; padding: 12px; text-align: left; }
          td { padding: 10px; border-bottom: 1px solid #e5e7eb; }
          tr:nth-child(even) { background: #f9fafb; }
          .status-proses { background: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 12px; }
          .status-selesai { background: #d1fae5; color: #065f46; padding: 4px 8px; border-radius: 12px; }
          .priority-high { color: #ef4444; font-weight: bold; }
          .priority-medium { color: #f59e0b; font-weight: bold; }
          .priority-low { color: #3b82f6; font-weight: bold; }
          .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>PUSLABFOR POLRI</h1>
          <p>Data Kasus Forensik Digital - Jawa Tengah</p>
          <p>Tanggal: ${new Date().toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>No. Kasus</th>
              <th>Jenis Pemeriksaan</th>
              <th>Tanggal</th>
              <th>Status</th>
              <th>Petugas</th>
              <th>Prioritas</th>
            </tr>
          </thead>
          <tbody>
            ${data
              .map(
                (row) => `
              <tr>
                <td>${row.id}</td>
                <td>${row.jenis}</td>
                <td>${row.tanggal}</td>
                <td><span class="status-${row.status.toLowerCase()}">${
                  row.status
                }</span></td>
                <td>${row.petugas}</td>
                <td><span class="priority-${row.priority.toLowerCase()}">${
                  row.priority
                }</span></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
        <div class="footer">
          <p>© 2025 Puslabfor POLRI - Bidang Laboratorium Digital Forensik</p>
          <p>Melayani dengan Integritas dan Profesionalisme</p>
        </div>
      </body>
      </html>
    `;

    // Open print dialog
    const printWindow = window.open("", "", "height=800,width=1000");
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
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

  const handleClearFilters = () => {
    setSearchQuery("");
    setFilterStatus("all");
    setFilterPriority("all");
    setShowFilterMenu(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    const handleClickOutside = (event) => {
      if (!event.target.closest(".nav-dropdown")) {
        setDropdownOpen(false);
      }
      if (!event.target.closest(".filter-dropdown")) {
        setShowFilterMenu(false);
      }
      if (!event.target.closest(".export-dropdown")) {
        setShowExportMenu(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("click", handleClickOutside);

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
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClickOutside);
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

  const displayData =
    filteredData.length > 0 ||
    searchQuery ||
    filterStatus !== "all" ||
    filterPriority !== "all"
      ? filteredData
      : tableData;

  return (
    <div className="data-wrapper">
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

      {/* ===== NAVBAR ===== */}
      <nav className={`navbar-astra ${scrolled ? "scrolled" : ""}`}>
        <div className="navbar-container">
          <div className="navbar-content">
            <div
              className="logo-section"
              onClick={() => navigate("/dashboard")}
            >
              <img src={puslabforLogo} alt="Logo" className="logo-img" />
              <div className="logo-text">
                <h2>Puslabfor POLRI</h2>
                <p>Digital Forensik Jawa Tengah</p>
              </div>
            </div>

            <ul className="nav-menu">
              <li>
                <button
                  className="nav-link"
                  onClick={() => navigate("/dashboard")}
                >
                  Beranda
                </button>
              </li>
              <li className="nav-dropdown">
                <button className="nav-link active" onClick={toggleDropdown}>
                  Informasi
                  <svg
                    className={`dropdown-icon ${dropdownOpen ? "open" : ""}`}
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                  >
                    <path
                      d="M4 6l4 4 4-4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  </svg>
                </button>
                {dropdownOpen && (
                  <div className="dropdown-menu">
                    <button
                      className="dropdown-item active-item"
                      onClick={() => navigate("/data")}
                    >
                      <span className="dropdown-icon">📊</span>
                      Data
                    </button>
                  </div>
                )}
              </li>
              <li>
                <button className="btn-logout" onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>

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

        {/* Data Table */}
        <div className="data-table-section animate-on-scroll">
          <div className="section-header-table">
            <h3 className="section-title">Data Kasus Terkini</h3>
            <div className="header-actions">
              {/* Search Box */}
              <div className="search-box">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Cari kasus, petugas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
                {searchQuery && (
                  <button
                    className="clear-search"
                    onClick={() => setSearchQuery("")}
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Filter Button */}
              <div className="filter-dropdown">
                <button
                  className="btn-filter"
                  onClick={() => setShowFilterMenu(!showFilterMenu)}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      d="M3 4h14M6 8h8M8 12h4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  Filter
                  {(filterStatus !== "all" || filterPriority !== "all") && (
                    <span className="filter-badge">•</span>
                  )}
                </button>

                {showFilterMenu && (
                  <div className="filter-menu">
                    <div className="filter-group">
                      <label>Status</label>
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="filter-select"
                      >
                        <option value="all">Semua Status</option>
                        <option value="Proses">Proses</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </div>

                    <div className="filter-group">
                      <label>Prioritas</label>
                      <select
                        value={filterPriority}
                        onChange={(e) => setFilterPriority(e.target.value)}
                        className="filter-select"
                      >
                        <option value="all">Semua Prioritas</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>

                    <button
                      className="btn-clear-filter"
                      onClick={handleClearFilters}
                    >
                      Reset Filter
                    </button>
                  </div>
                )}
              </div>

              {/* Export Button */}
              <div className="export-dropdown">
                <button
                  className="btn-export"
                  onClick={() => setShowExportMenu(!showExportMenu)}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Export
                </button>

                {showExportMenu && (
                  <div className="export-menu">
                    <button
                      className="export-item"
                      onClick={() => handleExport("excel")}
                    >
                      <span className="export-icon">📊</span>
                      <div>
                        <div className="export-title">Excel / CSV</div>
                        <div className="export-desc">Format spreadsheet</div>
                      </div>
                    </button>
                    <button
                      className="export-item"
                      onClick={() => handleExport("pdf")}
                    >
                      <span className="export-icon">📄</span>
                      <div>
                        <div className="export-title">PDF</div>
                        <div className="export-desc">Dokumen siap cetak</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Refresh Button */}
              <button className="btn-refresh" onClick={fetchAgendaPerkara}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Filter Info */}
          {(searchQuery ||
            filterStatus !== "all" ||
            filterPriority !== "all") && (
            <div className="filter-info">
              <span>
                Menampilkan {displayData.length} dari {tableData.length} kasus
              </span>
              {(searchQuery ||
                filterStatus !== "all" ||
                filterPriority !== "all") && (
                <button className="btn-clear-all" onClick={handleClearFilters}>
                  Hapus semua filter
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Memuat data dari server...</p>
              <p className="loading-detail">Menghubungi API endpoint...</p>
            </div>
          ) : error ? (
            <div className="error-state">
              <span className="error-icon">❌</span>
              <h4>Gagal Memuat Data</h4>
              <p className="error-message">{error}</p>
              <div className="error-details">
                <p>Kemungkinan penyebab:</p>
                <ul>
                  <li>API endpoint tidak dapat diakses</li>
                  <li>Token authentication tidak valid</li>
                  <li>Format response dari server tidak sesuai</li>
                  <li>CORS policy blocking request</li>
                </ul>
              </div>
              <div className="error-actions">
                <button className="btn-retry" onClick={fetchAgendaPerkara}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Coba Lagi
                </button>
                <button className="btn-load-dummy" onClick={loadDummyData}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path
                      fillRule="evenodd"
                      d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Gunakan Data Demo
                </button>
              </div>
            </div>
          ) : displayData.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📂</span>
              <p>
                {searchQuery ||
                filterStatus !== "all" ||
                filterPriority !== "all"
                  ? "Tidak ada data yang cocok dengan filter"
                  : "Tidak ada data kasus"}
              </p>
              {(searchQuery ||
                filterStatus !== "all" ||
                filterPriority !== "all") && (
                <button className="btn-clear-all" onClick={handleClearFilters}>
                  Hapus filter
                </button>
              )}
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>No. Kasus</th>
                    <th>Jenis Pemeriksaan</th>
                    <th>Tanggal</th>
                    <th>Status</th>
                    <th>Petugas</th>
                    <th>Prioritas</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {displayData.map((row, index) => (
                    <tr key={index}>
                      <td>
                        <span className="case-id">{row.id}</span>
                      </td>
                      <td>
                        <div className="case-type">
                          <span className="type-icon">🔬</span>
                          {row.jenis}
                        </div>
                      </td>
                      <td>{row.tanggal}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            row.status === "Proses"
                              ? "status-progress"
                              : "status-done"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td>{row.petugas}</td>
                      <td>
                        <span
                          className={`priority-badge priority-${row.priority.toLowerCase()}`}
                        >
                          {row.priority}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-detail"
                          onClick={() => setSelectedCase(row)}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="currentColor"
                          >
                            <path d="M8 3C4.5 3 1.5 5.5 0 8c1.5 2.5 4.5 5 8 5s6.5-2.5 8-5c-1.5-2.5-4.5-5-8-5zm0 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                          </svg>
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Case Detail Modal */}
      {selectedCase && (
        <div className="modal-overlay" onClick={() => setSelectedCase(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setSelectedCase(null)}
            >
              ×
            </button>
            <div className="modal-header">
              <h3>Detail Kasus</h3>
              <span className="case-id-modal">{selectedCase.id}</span>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <span className="detail-label">Jenis Pemeriksaan:</span>
                <span className="detail-value">{selectedCase.jenis}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Tanggal:</span>
                <span className="detail-value">{selectedCase.tanggal}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status:</span>
                <span
                  className={`status-badge ${
                    selectedCase.status === "Proses"
                      ? "status-progress"
                      : "status-done"
                  }`}
                >
                  {selectedCase.status}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Petugas:</span>
                <span className="detail-value">{selectedCase.petugas}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Prioritas:</span>
                <span
                  className={`priority-badge priority-${selectedCase.priority.toLowerCase()}`}
                >
                  {selectedCase.priority}
                </span>
              </div>

              {selectedCase.fullData && (
                <>
                  {selectedCase.fullData.tersangka_saksi && (
                    <div className="detail-row">
                      <span className="detail-label">Tersangka/Saksi:</span>
                      <span className="detail-value">
                        {selectedCase.fullData.tersangka_saksi}
                      </span>
                    </div>
                  )}
                  {selectedCase.fullData.no_laporan_polisi && (
                    <div className="detail-row">
                      <span className="detail-label">No. Laporan Polisi:</span>
                      <span className="detail-value">
                        {selectedCase.fullData.no_laporan_polisi}
                      </span>
                    </div>
                  )}
                  {selectedCase.fullData.asal_surat && (
                    <div className="detail-row">
                      <span className="detail-label">Asal Surat:</span>
                      <span className="detail-value">
                        {selectedCase.fullData.asal_surat}
                      </span>
                    </div>
                  )}
                  {selectedCase.fullData.jumlah_bb && (
                    <div className="detail-row">
                      <span className="detail-label">Jumlah Barang Bukti:</span>
                      <span className="detail-value">
                        {selectedCase.fullData.jumlah_bb}
                      </span>
                    </div>
                  )}
                  {selectedCase.fullData.jenis_bb && (
                    <div className="detail-row">
                      <span className="detail-label">Jenis Barang Bukti:</span>
                      <span className="detail-value">
                        {selectedCase.fullData.jenis_bb}
                      </span>
                    </div>
                  )}
                  {selectedCase.fullData.keterangan && (
                    <div className="detail-row">
                      <span className="detail-label">Keterangan:</span>
                      <span className="detail-value">
                        {selectedCase.fullData.keterangan}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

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
