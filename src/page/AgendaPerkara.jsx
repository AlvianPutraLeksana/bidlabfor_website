import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import puslabforLogo from "../assets/PusLabFor.png";
import "./AgendaPerkara.css";

const AgendaPerkara = () => {
  const navigate = useNavigate();

  // ⚠️ GANTI URL NGROK SESUAI DENGAN BACKEND ANDA
  const API_BASE_URL = "https://c6abb00d0625.ngrok-free.app";

  // Setup axios defaults
  axios.defaults.headers.common["ngrok-skip-browser-warning"] = "69420";
  axios.defaults.headers.common["Accept"] = "application/json";
  axios.defaults.headers.common["Content-Type"] = "application/json";

  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [selectedCase, setSelectedCase] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Navbar States
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCase, setEditingCase] = useState(null);

  // ✅ FORM DATA STATE - SESUAI DENGAN VALIDASI BACKEND
  const [formData, setFormData] = useState({
    no: "",
    bulan: "",
    asal_surat: "",
    no_surat_permintaan: "",
    tanggal_surat_permintaan: "",
    no_lab: "",
    no_bb: "",
    kasus: "",
    tersangka_saksi: "",
    no_laporan_polisi: "",
    tanggal_lp: "",
    asal_kesatuan: "",
    terima_berkas_tanggal_masuk_subbid: "",
    selesai_sesuai_bap: "",
    arsip_kembali: "",
    // ✅ jumlah_bb SEBAGAI OBJECT
    jumlah_bb: {
      handphone: 0,
      simcard: 0,
      memory_ext: 0,
      flash_drive: 0,
      hdd_ssd: 0,
      dvr_nvr: 0,
      pc_laptop: 0,
      cd_dvd: 0,
      lainnya: 0,
    },
    jenis_bb: "",
    total: 0,
    jumlah_bb_renmin: 0,
    keterangan: "",
    status_kasus: "In Progress",
    prioritas: "LOW",
  });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Fetch data from API on component mount
  useEffect(() => {
    fetchAgendaPerkara();
  }, []);

  // Apply filters and search
  useEffect(() => {
    applyFilters();
  }, [tableData, searchQuery, filterStatus, filterPriority]);

  // ✅ FETCH DATA DARI API DENGAN AXIOS
  const fetchAgendaPerkara = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Token tidak ditemukan. Silakan login kembali.");
      }

      const response = await axios.get(`${API_BASE_URL}/api/agenda-perkara`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = response.data;
      console.log("📥 API Response:", result);

      // Handle berbagai format response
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
        console.warn("⚠️ Format data tidak dikenali:", result);
        throw new Error("Format data dari API tidak valid");
      }

      if (dataArray.length === 0) {
        console.log("ℹ️ Data kosong dari API");
        setTableData([]);
        setLoading(false);
        return;
      }

      // Transform data untuk tampilan tabel
      const transformedData = dataArray.map((item, index) => ({
        id: item.no || item.no_lab || item.id || `N/A-${index}`,
        jenis: item.kasus || item.jenis_pemeriksaan || "N/A",
        tanggal: formatDate(
          item.tanggal_lp ||
            item.terima_berkas_tanggal_masuk_subbid ||
            item.tanggal ||
            item.created_at
        ),
        status:
          item.status_kasus === "In Progress" || item.status === "PROSES"
            ? "PROSES"
            : "SELESAI",
        petugas: item.asal_kesatuan || item.asal_surat || item.petugas || "N/A",
        priority:
          item.prioritas ||
          determinePriority(item.kasus || item.jenis_pemeriksaan),
        fullData: item,
      }));

      console.log("✅ Transformed Data:", transformedData);
      setTableData(transformedData);
      setLoading(false);
    } catch (err) {
      console.error("❌ Error fetching agenda perkara:", err);

      if (err.response) {
        if (err.response.status === 401) {
          localStorage.removeItem("token");
          window.location.href = "/";
          setError("Sesi expired. Silakan login kembali.");
        } else {
          setError(
            `Error ${err.response.status}: ${
              err.response.data?.message || err.message
            }`
          );
        }
      } else if (err.request) {
        setError(
          "Tidak dapat terhubung ke server. Periksa koneksi internet atau URL ngrok."
        );
      } else {
        setError(err.message);
      }

      setTableData([]);
      setLoading(false);
    }
  };

  // ✅ APPLY FILTERS
  const applyFilters = () => {
    let filtered = [...tableData];

    if (searchQuery) {
      filtered = filtered.filter(
        (item) =>
          item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.jenis.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.petugas.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter((item) => item.status === filterStatus);
    }

    if (filterPriority !== "all") {
      filtered = filtered.filter((item) => item.priority === filterPriority);
    }

    setFilteredData(filtered);
  };

  // ✅ EXPORT FUNCTIONS
  const handleExport = (format) => {
    const dataToExport = filteredData.length > 0 ? filteredData : tableData;

    if (format === "excel") {
      exportToExcel(dataToExport);
      setShowExportMenu(false);
    }
  };

  const handleExportCaseToPDF = (caseData) => {
    exportToPDF(caseData);
  };

  const exportToExcel = (data) => {
    // Helper function untuk format jumlah_bb
    const formatJumlahBBForExcel = (jumlahBB) => {
      if (typeof jumlahBB === "object" && jumlahBB !== null) {
        const items = [];
        if (jumlahBB.handphone > 0)
          items.push(`${jumlahBB.handphone} Handphone`);
        if (jumlahBB.simcard > 0) items.push(`${jumlahBB.simcard} Simcard`);
        if (jumlahBB.memory_ext > 0)
          items.push(`${jumlahBB.memory_ext} Memory Ext`);
        if (jumlahBB.flash_drive > 0)
          items.push(`${jumlahBB.flash_drive} Flash Drive`);
        if (jumlahBB.hdd_ssd > 0) items.push(`${jumlahBB.hdd_ssd} HDD/SSD`);
        if (jumlahBB.dvr_nvr > 0) items.push(`${jumlahBB.dvr_nvr} DVR/NVR`);
        if (jumlahBB.pc_laptop > 0)
          items.push(`${jumlahBB.pc_laptop} PC/Laptop`);
        if (jumlahBB.cd_dvd > 0) items.push(`${jumlahBB.cd_dvd} CD/DVD`);
        if (jumlahBB.lainnya > 0) items.push(`${jumlahBB.lainnya} Lainnya`);
        return items.join(", ") || "-";
      }
      return jumlahBB || "-";
    };

    const headers = [
      "No",
      "Bulan",
      "Asal Surat",
      "No Surat Permintaan",
      "Tanggal Surat Permintaan",
      "No Lab",
      "No BB",
      "Kasus",
      "Tersangka/Saksi",
      "No Laporan Polisi",
      "Tanggal LP",
      "Asal Kesatuan",
      "Tanggal Masuk Subbid",
      "Selesai Sesuai BAP",
      "Arsip Kembali",
      "Detail BB",
      "Jenis BB",
      "Total",
      "Jumlah BB Renmin",
      "Keterangan",
      "Status Kasus",
      "Prioritas",
    ];

    const csvContent = [
      headers.join(","),
      ...data.map((row) => {
        const fullData = row.fullData || {};
        return [
          `"${fullData.no || row.id || ""}"`,
          `"${fullData.bulan || ""}"`,
          `"${fullData.asal_surat || row.petugas || ""}"`,
          `"${fullData.no_surat_permintaan || ""}"`,
          `"${fullData.tanggal_surat_permintaan || ""}"`,
          `"${fullData.no_lab || row.id || ""}"`,
          `"${fullData.no_bb || ""}"`,
          `"${fullData.kasus || row.jenis || ""}"`,
          `"${fullData.tersangka_saksi || ""}"`,
          `"${fullData.no_laporan_polisi || ""}"`,
          `"${fullData.tanggal_lp || row.tanggal || ""}"`,
          `"${fullData.asal_kesatuan || row.petugas || ""}"`,
          `"${fullData.terima_berkas_tanggal_masuk_subbid || ""}"`,
          `"${fullData.selesai_sesuai_bap || ""}"`,
          `"${fullData.arsip_kembali || ""}"`,
          `"${formatJumlahBBForExcel(fullData.jumlah_bb)}"`,
          `"${fullData.jenis_bb || ""}"`,
          `"${fullData.total || "0"}"`,
          `"${fullData.jumlah_bb_renmin || "0"}"`,
          `"${fullData.keterangan || ""}"`,
          `"${row.status || ""}"`,
          `"${row.priority || ""}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob(["\ufeff" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Agenda_Perkara_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = (caseData) => {
    // Helper function untuk format jumlah_bb
    const formatJumlahBB = (jumlahBB) => {
      if (typeof jumlahBB === "object" && jumlahBB !== null) {
        const items = [];
        if (jumlahBB.handphone > 0)
          items.push(`${jumlahBB.handphone} Handphone`);
        if (jumlahBB.simcard > 0) items.push(`${jumlahBB.simcard} Simcard`);
        if (jumlahBB.memory_ext > 0)
          items.push(`${jumlahBB.memory_ext} Memory Ext`);
        if (jumlahBB.flash_drive > 0)
          items.push(`${jumlahBB.flash_drive} Flash Drive`);
        if (jumlahBB.hdd_ssd > 0) items.push(`${jumlahBB.hdd_ssd} HDD/SSD`);
        if (jumlahBB.dvr_nvr > 0) items.push(`${jumlahBB.dvr_nvr} DVR/NVR`);
        if (jumlahBB.pc_laptop > 0)
          items.push(`${jumlahBB.pc_laptop} PC/Laptop`);
        if (jumlahBB.cd_dvd > 0) items.push(`${jumlahBB.cd_dvd} CD/DVD`);
        if (jumlahBB.lainnya > 0) items.push(`${jumlahBB.lainnya} Lainnya`);
        return items.join(", ") || "-";
      }
      return jumlahBB || "-";
    };

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Kasus ${caseData.fullData?.kasus || caseData.jenis}</title>
  <style>
    body { 
      font-family: Arial, sans-serif; 
      padding: 40px;
      background: #f5f5f5;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      padding: 30px;
      box-shadow: 0 0 10px rgba(0,0,0,0.1);
    }
    .header { 
      text-align: center; 
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 3px solid #333;
    }
    .header h1 { 
      color: #333; 
      margin: 10px 0;
      font-size: 24px;
      font-weight: bold;
    }
    .header p { 
      color: #666; 
      margin: 5px 0;
      font-size: 12px;
    }
    .section {
      margin: 20px 0;
    }
    .section-title {
      background: #e0e0e0;
      padding: 8px 12px;
      font-weight: bold;
      font-size: 14px;
      margin-bottom: 15px;
    }
    .field-row {
      display: flex;
      margin-bottom: 12px;
      align-items: flex-start;
    }
    .field-label {
      width: 200px;
      font-weight: 600;
      color: #333;
      font-size: 13px;
      padding-right: 10px;
    }
    .field-separator {
      width: 20px;
      text-align: center;
      font-weight: bold;
    }
    .field-value {
      flex: 1;
      color: #555;
      font-size: 13px;
      border-bottom: 1px solid #ddd;
      padding-bottom: 3px;
    }
    .footer { 
      margin-top: 40px; 
      text-align: center; 
      color: #666; 
      font-size: 11px;
      padding-top: 20px;
      border-top: 2px solid #ddd;
    }
    @media print {
      body { padding: 0; background: white; }
      .container { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Kasus ${caseData.fullData?.kasus || caseData.jenis}</h1>
      <p>Detail Agenda Perkara</p>
    </div>
    
    <div class="section">
      <div class="section-title">Informasi Dasar</div>
      <div class="field-row">
        <div class="field-label">No</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.fullData?.no || "-"}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Bulan</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.fullData?.bulan || "-"}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Kasus</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.kasus || caseData.jenis
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">Status Kasus</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.status}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Prioritas</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.priority}</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Informasi Surat</div>
      <div class="field-row">
        <div class="field-label">Asal Surat</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.asal_surat || caseData.petugas
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">No Surat Permintaan</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.no_surat_permintaan || "-"
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">Tanggal Surat Permintaan</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.tanggal_surat_permintaan
            ? new Date(
                caseData.fullData.tanggal_surat_permintaan
              ).toLocaleDateString("id-ID")
            : "-"
        }</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Informasi Laboratorium</div>
      <div class="field-row">
        <div class="field-label">No Lab</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.no_lab || caseData.id
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">No BB</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.fullData?.no_bb || "-"}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Tersangka / Saksi</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.tersangka_saksi || "-"
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">NO. Laporan POLISI</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.no_laporan_polisi || "-"
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">Tanggal LP</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.tanggal_lp
            ? new Date(caseData.fullData.tanggal_lp).toLocaleDateString("id-ID")
            : caseData.tanggal
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">Asal Kesatuan</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.asal_kesatuan || caseData.petugas
        }</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Timeline Pemeriksaan</div>
      <div class="field-row">
        <div class="field-label">Terima berkas Tanggal masuk SUBBID</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.terima_berkas_tanggal_masuk_subbid
            ? new Date(
                caseData.fullData.terima_berkas_tanggal_masuk_subbid
              ).toLocaleDateString("id-ID")
            : "-"
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">Selesai sesuai BAP</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.selesai_sesuai_bap
            ? new Date(caseData.fullData.selesai_sesuai_bap).toLocaleDateString(
                "id-ID"
              )
            : "-"
        }</div>
      </div>
      <div class="field-row">
        <div class="field-label">Arsip Kembali</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.arsip_kembali
            ? new Date(caseData.fullData.arsip_kembali).toLocaleDateString(
                "id-ID"
              )
            : "-"
        }</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Jumlah BB</div>
      <div class="field-row">
        <div class="field-label">Detail BB</div>
        <div class="field-separator">:</div>
        <div class="field-value">${formatJumlahBB(
          caseData.fullData?.jumlah_bb
        )}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Jenis BB</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.fullData?.jenis_bb || "-"}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Total</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.fullData?.total || "0"}</div>
      </div>
      <div class="field-row">
        <div class="field-label">BB Renmin</div>
        <div class="field-separator">:</div>
        <div class="field-value">${
          caseData.fullData?.jumlah_bb_renmin || "0"
        }</div>
      </div>
    </div>

    ${
      caseData.fullData?.keterangan
        ? `
    <div class="section">
      <div class="section-title">Keterangan</div>
      <div class="field-row">
        <div class="field-value">${caseData.fullData.keterangan}</div>
      </div>
    </div>
    `
        : ""
    }

    <div class="footer">
      <p>© 2025 Puslabfor POLRI - Bidang Laboratorium Digital Forensik</p>
      <p>Dicetak pada: ${new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}</p>
    </div>
  </div>
</body>
</html>`;

    const printWindow = window.open("", "", "height=900,width=800");
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  // ✅ HELPER FUNCTIONS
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
      "demo",
    ];
    const mediumPriorityCases = ["pencurian", "penipuan", "penggelapan"];

    const kasusLower = (kasus || "").toLowerCase();

    if (highPriorityCases.some((keyword) => kasusLower.includes(keyword))) {
      return "HIGH";
    } else if (
      mediumPriorityCases.some((keyword) => kasusLower.includes(keyword))
    ) {
      return "MEDIUM";
    }
    return "LOW";
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setFilterStatus("all");
    setFilterPriority("all");
    setShowFilterMenu(false);
  };

  // ✅ FORM HANDLERS - UPDATED
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    // Handle nested jumlah_bb fields
    if (name.startsWith("jumlah_bb.")) {
      const field = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        jumlah_bb: {
          ...prev.jumlah_bb,
          [field]: parseInt(value) || 0,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  // ✅ HITUNG TOTAL OTOMATIS
  useEffect(() => {
    const total = Object.values(formData.jumlah_bb).reduce(
      (sum, val) => sum + (parseInt(val) || 0),
      0
    );
    setFormData((prev) => ({ ...prev, total }));
  }, [formData.jumlah_bb]);

  const resetForm = () => {
    setFormData({
      no: "",
      bulan: "",
      asal_surat: "",
      no_surat_permintaan: "",
      tanggal_surat_permintaan: "",
      no_lab: "",
      no_bb: "",
      kasus: "",
      tersangka_saksi: "",
      no_laporan_polisi: "",
      tanggal_lp: "",
      asal_kesatuan: "",
      terima_berkas_tanggal_masuk_subbid: "",
      selesai_sesuai_bap: "",
      arsip_kembali: "",
      jumlah_bb: {
        handphone: 0,
        simcard: 0,
        memory_ext: 0,
        flash_drive: 0,
        hdd_ssd: 0,
        dvr_nvr: 0,
        pc_laptop: 0,
        cd_dvd: 0,
        lainnya: 0,
      },
      jenis_bb: "",
      total: 0,
      jumlah_bb_renmin: 0,
      keterangan: "",
      status_kasus: "In Progress",
      prioritas: "LOW",
    });
    setSubmitError(null);
  };

  // ✅ SUBMIT FORM DENGAN AXIOS - UPDATED
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setSubmitError(null);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Token tidak ditemukan. Silakan login kembali.");
      }

      // ✅ Data sudah dalam format yang benar (jumlah_bb sebagai object)
      console.log("📤 Mengirim data:", formData);

      const response = await axios.post(
        `${API_BASE_URL}/api/agenda-perkara`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = response.data;
      console.log("✅ Response dari server:", result);

      const responseData = result.data || result.agenda_perkara || result;

      const newTableData = {
        id: responseData.no_lab || formData.no_lab || `TEMP-${Date.now()}`,
        jenis: responseData.kasus || formData.kasus,
        tanggal: formatDate(responseData.tanggal_lp || formData.tanggal_lp),
        status: formData.status_kasus === "In Progress" ? "PROSES" : "SELESAI",
        petugas:
          responseData.asal_kesatuan ||
          formData.asal_kesatuan ||
          formData.asal_surat,
        priority: formData.prioritas || determinePriority(formData.kasus),
        fullData: responseData,
      };

      console.log("📊 Data baru yang akan ditambahkan ke tabel:", newTableData);

      setTableData((prevData) => {
        const updatedData = [newTableData, ...prevData];
        console.log("📋 Total data setelah update:", updatedData.length);
        return updatedData;
      });

      setShowAddModal(false);
      resetForm();

      alert("✅ Data berhasil ditambahkan!");

      setTimeout(async () => {
        console.log("🔄 Melakukan refresh data dari server...");
        await fetchAgendaPerkara();
      }, 1000);
    } catch (err) {
      console.error("❌ Error submitting form:", err);

      if (err.response) {
        if (err.response.status === 401) {
          localStorage.removeItem("token");
          window.location.href = "/";
          setSubmitError("Sesi expired. Silakan login kembali.");
        } else if (err.response.status === 422) {
          const errors = err.response.data.errors;
          const errorMessages = Object.values(errors).flat().join(", ");
          setSubmitError(`Validasi gagal: ${errorMessages}`);
        } else {
          setSubmitError(
            err.response.data?.message || `Error ${err.response.status}`
          );
        }
      } else if (err.request) {
        setSubmitError(
          "Tidak dapat terhubung ke server. Periksa koneksi internet atau URL ngrok."
        );
      } else {
        setSubmitError(err.message);
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  // ✅ EDIT HANDLER
  const handleEditCase = (caseData) => {
    setEditingCase(caseData);
    const fullData = caseData.fullData || {};

    // Populate form dengan data yang akan diedit
    setFormData({
      no: fullData.no || "",
      bulan: fullData.bulan || "",
      asal_surat: fullData.asal_surat || caseData.petugas || "",
      no_surat_permintaan: fullData.no_surat_permintaan || "",
      tanggal_surat_permintaan: fullData.tanggal_surat_permintaan || "",
      no_lab: fullData.no_lab || caseData.id || "",
      no_bb: fullData.no_bb || "",
      kasus: fullData.kasus || caseData.jenis || "",
      tersangka_saksi: fullData.tersangka_saksi || "",
      no_laporan_polisi: fullData.no_laporan_polisi || "",
      tanggal_lp: fullData.tanggal_lp || "",
      asal_kesatuan: fullData.asal_kesatuan || caseData.petugas || "",
      terima_berkas_tanggal_masuk_subbid:
        fullData.terima_berkas_tanggal_masuk_subbid || "",
      selesai_sesuai_bap: fullData.selesai_sesuai_bap || "",
      arsip_kembali: fullData.arsip_kembali || "",
      jumlah_bb:
        typeof fullData.jumlah_bb === "object" && fullData.jumlah_bb !== null
          ? fullData.jumlah_bb
          : {
              handphone: 0,
              simcard: 0,
              memory_ext: 0,
              flash_drive: 0,
              hdd_ssd: 0,
              dvr_nvr: 0,
              pc_laptop: 0,
              cd_dvd: 0,
              lainnya: 0,
            },
      jenis_bb: fullData.jenis_bb || "",
      total: fullData.total || 0,
      jumlah_bb_renmin: fullData.jumlah_bb_renmin || 0,
      keterangan: fullData.keterangan || "",
      status_kasus:
        fullData.status_kasus ||
        (caseData.status === "PROSES" ? "In Progress" : "Complete"),
      prioritas: fullData.prioritas || caseData.priority || "LOW",
    });

    setSelectedCase(null);
    setShowEditModal(true);
  };

  // ✅ UPDATE HANDLER
  const handleUpdateForm = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setSubmitError(null);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Token tidak ditemukan. Silakan login kembali.");
      }

      console.log("📤 Mengupdate data:", formData);

      const response = await axios.put(
        `${API_BASE_URL}/api/agenda-perkara/${editingCase.fullData?.id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = response.data;
      console.log("✅ Response dari server:", result);

      setShowEditModal(false);
      setEditingCase(null);
      resetForm();

      alert("✅ Data berhasil diupdate!");

      setTimeout(async () => {
        console.log("🔄 Melakukan refresh data dari server...");
        await fetchAgendaPerkara();
      }, 1000);
    } catch (err) {
      console.error("❌ Error updating form:", err);

      if (err.response) {
        if (err.response.status === 401) {
          localStorage.removeItem("token");
          window.location.href = "/";
          setSubmitError("Sesi expired. Silakan login kembali.");
        } else if (err.response.status === 422) {
          const errors = err.response.data.errors;
          const errorMessages = Object.values(errors).flat().join(", ");
          setSubmitError(`Validasi gagal: ${errorMessages}`);
        } else {
          setSubmitError(
            err.response.data?.message || `Error ${err.response.status}`
          );
        }
      } else if (err.request) {
        setSubmitError(
          "Tidak dapat terhubung ke server. Periksa koneksi internet atau URL ngrok."
        );
      } else {
        setSubmitError(err.message);
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditingCase(null);
    resetForm();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    resetForm();
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  // ✅ EVENT LISTENERS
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

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const displayData =
    filteredData.length > 0 ||
    searchQuery ||
    filterStatus !== "all" ||
    filterPriority !== "all"
      ? filteredData
      : tableData;

  return (
    <div className="agenda-wrapper">
      <div
        className="cursor-follower"
        style={{
          left: mousePosition.x + "px",
          top: mousePosition.y + "px",
        }}
      />

      <div className="floating-shapes">
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className="shape"
            style={{
              left: Math.random() * 100 + "%",
              top: Math.random() * 100 + "%",
              animationDelay: Math.random() * 10 + "s",
              animationDuration: 15 + Math.random() * 10 + "s",
            }}
          />
        ))}
      </div>

      {/* NAVBAR */}
      <nav className={`navbar-agenda ${scrolled ? "scrolled" : ""}`}>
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
                      className="dropdown-item"
                      onClick={() => navigate("/data")}
                    >
                      <span className="dropdown-icon">📊</span>
                      Data
                    </button>
                    <button
                      className="dropdown-item active-item"
                      onClick={() => navigate("/agenda-perkara")}
                    >
                      <span className="dropdown-icon">📋</span>
                      Agenda Perkara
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

      {/* MAIN CONTENT */}
      <main className="agenda-content">
        <div className="agenda-header">
          <div className="header-left">
            <h1 className="page-title">Agenda Perkara</h1>
            <p className="page-subtitle">
              Daftar agenda perkara laboratorium forensik digital
            </p>
          </div>
        </div>

        <div className="table-container">
          <div className="table-header">
            <div className="header-actions">
              {/* SEARCH BOX */}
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

              {/* FILTER DROPDOWN */}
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
                        <option value="PROSES">Proses</option>
                        <option value="SELESAI">Selesai</option>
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
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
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

              {/* EXPORT DROPDOWN */}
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
                        <div className="export-desc">Export semua data</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* ADD DATA BUTTON */}
              <button
                className="btn-add-data"
                onClick={() => setShowAddModal(true)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                    clipRule="evenodd"
                  />
                </svg>
                Add Data
              </button>

              {/* REFRESH BUTTON */}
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

          {/* FILTER INFO */}
          {(searchQuery ||
            filterStatus !== "all" ||
            filterPriority !== "all") && (
            <div className="filter-info">
              <span>
                Menampilkan {displayData.length} dari {tableData.length} kasus
              </span>
              <button className="btn-clear-all" onClick={handleClearFilters}>
                Hapus semua filter
              </button>
            </div>
          )}

          {/* LOADING STATE */}
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Memuat data dari API...</p>
            </div>
          ) : error ? (
            <div className="error-state">
              <span className="error-icon">❌</span>
              <h4>Gagal Memuat Data dari API</h4>
              <p className="error-message">{error}</p>
              <button className="btn-retry" onClick={fetchAgendaPerkara}>
                Coba Lagi
              </button>
            </div>
          ) : displayData.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📂</span>
              <p>
                {searchQuery ||
                filterStatus !== "all" ||
                filterPriority !== "all"
                  ? "Tidak ada data yang cocok dengan filter"
                  : "Belum ada data agenda perkara"}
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
              <table className="agenda-table">
                <thead>
                  <tr>
                    <th>NO. KASUS</th>
                    <th>JENIS PEMERIKSAAN</th>
                    <th>TANGGAL</th>
                    <th>STATUS</th>
                    <th>PETUGAS</th>
                    <th>PRIORITAS</th>
                    <th>AKSI</th>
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
                            row.status === "PROSES"
                              ? "status-proses"
                              : "status-selesai"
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

      {/* MODAL DETAIL CASE */}
      {selectedCase && (
        <div className="modal-overlay" onClick={() => setSelectedCase(null)}>
          <div
            className="modal-content modal-large"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedCase(null)}
            >
              ×
            </button>
            <div className="modal-header">
              <h3>Detail Kasus</h3>
              <span className="case-id-modal">
                {selectedCase.fullData?.no || selectedCase.id}
              </span>
            </div>
            <div
              className="modal-body"
              style={{ maxHeight: "70vh", overflowY: "auto" }}
            >
              {/* INFORMASI DASAR */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h4
                  style={{
                    color: "#3b82f6",
                    marginBottom: "1rem",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  Informasi Dasar
                </h4>

                <div className="detail-row">
                  <span className="detail-label">No:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.no || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Bulan:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.bulan || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Jenis Pemeriksaan:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.kasus || selectedCase.jenis}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Tanggal:</span>
                  <span className="detail-value">{selectedCase.tanggal}</span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Status:</span>
                  <span
                    className={`status-badge ${
                      selectedCase.status === "PROSES"
                        ? "status-proses"
                        : "status-selesai"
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
              </div>

              {/* INFORMASI SURAT */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h4
                  style={{
                    color: "#3b82f6",
                    marginBottom: "1rem",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  Informasi Surat
                </h4>

                <div className="detail-row">
                  <span className="detail-label">Asal Surat:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.asal_surat || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">No Surat Permintaan:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.no_surat_permintaan || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">
                    Tanggal Surat Permintaan:
                  </span>
                  <span className="detail-value">
                    {selectedCase.fullData?.tanggal_surat_permintaan
                      ? formatDate(
                          selectedCase.fullData.tanggal_surat_permintaan
                        )
                      : "-"}
                  </span>
                </div>
              </div>

              {/* INFORMASI LABORATORIUM */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h4
                  style={{
                    color: "#3b82f6",
                    marginBottom: "1rem",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  Informasi Laboratorium
                </h4>

                <div className="detail-row">
                  <span className="detail-label">No Lab:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.no_lab || selectedCase.id}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">No BB:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.no_bb || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Tersangka / Saksi:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.tersangka_saksi || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">No. Laporan Polisi:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.no_laporan_polisi || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Tanggal LP:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.tanggal_lp
                      ? formatDate(selectedCase.fullData.tanggal_lp)
                      : selectedCase.tanggal}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Asal Kesatuan:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.asal_kesatuan || "-"}
                  </span>
                </div>
              </div>

              {/* TIMELINE PEMERIKSAAN */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h4
                  style={{
                    color: "#3b82f6",
                    marginBottom: "1rem",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  Timeline Pemeriksaan
                </h4>

                <div className="detail-row">
                  <span className="detail-label">Tanggal Masuk Subbid:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.terima_berkas_tanggal_masuk_subbid
                      ? formatDate(
                          selectedCase.fullData
                            .terima_berkas_tanggal_masuk_subbid
                        )
                      : "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Selesai Sesuai BAP:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.selesai_sesuai_bap
                      ? formatDate(selectedCase.fullData.selesai_sesuai_bap)
                      : "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Arsip Kembali:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.arsip_kembali
                      ? formatDate(selectedCase.fullData.arsip_kembali)
                      : "-"}
                  </span>
                </div>
              </div>

              {/* DETAIL BARANG BUKTI */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h4
                  style={{
                    color: "#3b82f6",
                    marginBottom: "1rem",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  Detail Barang Bukti
                </h4>

                {selectedCase.fullData?.jumlah_bb &&
                typeof selectedCase.fullData.jumlah_bb === "object" ? (
                  <>
                    {selectedCase.fullData.jumlah_bb.handphone > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">Handphone:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.handphone}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.simcard > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">Simcard:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.simcard}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.memory_ext > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">Memory External:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.memory_ext}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.flash_drive > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">Flash Drive:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.flash_drive}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.hdd_ssd > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">HDD / SSD:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.hdd_ssd}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.dvr_nvr > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">DVR / NVR:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.dvr_nvr}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.pc_laptop > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">PC / Laptop:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.pc_laptop}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.cd_dvd > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">CD / DVD:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.cd_dvd}
                        </span>
                      </div>
                    )}
                    {selectedCase.fullData.jumlah_bb.lainnya > 0 && (
                      <div className="detail-row">
                        <span className="detail-label">Lainnya:</span>
                        <span className="detail-value">
                          {selectedCase.fullData.jumlah_bb.lainnya}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="detail-row">
                    <span className="detail-label">Jumlah BB:</span>
                    <span className="detail-value">
                      {selectedCase.fullData?.jumlah_bb || "-"}
                    </span>
                  </div>
                )}

                <div className="detail-row">
                  <span className="detail-label">Jenis BB:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.jenis_bb || "-"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Total BB:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.total || "0"}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="detail-label">Jumlah BB Renmin:</span>
                  <span className="detail-value">
                    {selectedCase.fullData?.jumlah_bb_renmin || "0"}
                  </span>
                </div>
              </div>

              {/* KETERANGAN */}
              {selectedCase.fullData?.keterangan && (
                <div style={{ marginBottom: "1.5rem" }}>
                  <h4
                    style={{
                      color: "#3b82f6",
                      marginBottom: "1rem",
                      fontSize: "1rem",
                      fontWeight: "600",
                    }}
                  >
                    Keterangan
                  </h4>

                  <div className="detail-row">
                    <span
                      className="detail-value"
                      style={{ whiteSpace: "pre-wrap" }}
                    >
                      {selectedCase.fullData.keterangan}
                    </span>
                  </div>
                </div>
              )}

              {/* TOMBOL EXPORT */}
              <div
                style={{
                  marginTop: "2rem",
                  paddingTop: "1.5rem",
                  borderTop: "1px solid rgba(59, 130, 246, 0.2)",
                  display: "flex",
                  justifyContent: "center",
                  gap: "1rem",
                }}
              >
                <button
                  onClick={() => handleEditCase(selectedCase)}
                  style={{
                    padding: "0.75rem 2rem",
                    background: "linear-gradient(135deg, #3b82f6, #2563eb)",
                    border: "none",
                    color: "white",
                    borderRadius: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow =
                      "0 6px 20px rgba(59, 130, 246, 0.5)";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow =
                      "0 4px 12px rgba(59, 130, 246, 0.3)";
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                  Edit Data
                </button>

                <button
                  onClick={() => {
                    handleExportCaseToPDF(selectedCase);
                    setSelectedCase(null);
                  }}
                  style={{
                    padding: "0.75rem 2rem",
                    background: "linear-gradient(135deg, #ef4444, #dc2626)",
                    border: "none",
                    color: "white",
                    borderRadius: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow =
                      "0 6px 20px rgba(239, 68, 68, 0.5)";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow =
                      "0 4px 12px rgba(239, 68, 68, 0.3)";
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Export ke PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ADD DATA */}
      {showAddModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div
            className="modal-content modal-large"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={handleCloseModal}>
              ×
            </button>
            <div className="modal-header">
              <h3>Tambah Agenda Perkara Baru</h3>
            </div>
            <div className="modal-body">
              {submitError && (
                <div
                  style={{
                    padding: "1rem",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: "0.5rem",
                    color: "#ef4444",
                    marginBottom: "1rem",
                  }}
                >
                  {submitError}
                </div>
              )}
              <form className="add-form" onSubmit={handleSubmitForm}>
                <div className="form-row">
                  <div className="form-group">
                    <label>No *</label>
                    <input
                      type="text"
                      name="no"
                      value={formData.no}
                      onChange={handleFormChange}
                      placeholder="Contoh: 002/LABFOR/X/2025"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Bulan *</label>
                    <input
                      type="text"
                      name="bulan"
                      value={formData.bulan}
                      onChange={handleFormChange}
                      placeholder="Contoh: September"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Asal Surat *</label>
                    <input
                      type="text"
                      name="asal_surat"
                      value={formData.asal_surat}
                      onChange={handleFormChange}
                      placeholder="Contoh: Satreskrim Polresta Semarang"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>No Surat Permintaan *</label>
                    <input
                      type="text"
                      name="no_surat_permintaan"
                      value={formData.no_surat_permintaan}
                      onChange={handleFormChange}
                      placeholder="Contoh: B/232/X/2025/Reskrim"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal Surat Permintaan *</label>
                    <input
                      type="date"
                      name="tanggal_surat_permintaan"
                      value={formData.tanggal_surat_permintaan}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>No Lab *</label>
                    <input
                      type="text"
                      name="no_lab"
                      value={formData.no_lab}
                      onChange={handleFormChange}
                      placeholder="Contoh: 2091/FKF/2025"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>No BB *</label>
                    <input
                      type="text"
                      name="no_bb"
                      value={formData.no_bb}
                      onChange={handleFormChange}
                      placeholder="Contoh: BB-00888/2025/FKF"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Kasus *</label>
                    <input
                      type="text"
                      name="kasus"
                      value={formData.kasus}
                      onChange={handleFormChange}
                      placeholder="Contoh: Demo / Perusakan"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tersangka / Saksi *</label>
                    <input
                      type="text"
                      name="tersangka_saksi"
                      value={formData.tersangka_saksi}
                      onChange={handleFormChange}
                      placeholder="Contoh: Budi"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>No Laporan Polisi *</label>
                    <input
                      type="text"
                      name="no_laporan_polisi"
                      value={formData.no_laporan_polisi}
                      onChange={handleFormChange}
                      placeholder="Contoh: LP/A/25/IX/2025/SPKT-DIT"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal LP *</label>
                    <input
                      type="date"
                      name="tanggal_lp"
                      value={formData.tanggal_lp}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Asal Kesatuan *</label>
                    <input
                      type="text"
                      name="asal_kesatuan"
                      value={formData.asal_kesatuan}
                      onChange={handleFormChange}
                      placeholder="Contoh: Ditreskrim Polda Jateng"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal Masuk Subbid *</label>
                    <input
                      type="date"
                      name="terima_berkas_tanggal_masuk_subbid"
                      value={formData.terima_berkas_tanggal_masuk_subbid}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Selesai Sesuai BAP *</label>
                    <input
                      type="date"
                      name="selesai_sesuai_bap"
                      value={formData.selesai_sesuai_bap}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Arsip Kembali *</label>
                    <input
                      type="date"
                      name="arsip_kembali"
                      value={formData.arsip_kembali}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Jenis BB *</label>
                    <input
                      type="text"
                      name="jenis_bb"
                      value={formData.jenis_bb}
                      onChange={handleFormChange}
                      placeholder="Contoh: Elektronik"
                      required
                    />
                  </div>
                </div>

                {/* ✅ SECTION JUMLAH BB - SETIAP FIELD TERPISAH */}
                <div
                  style={{
                    gridColumn: "1 / -1",
                    marginTop: "1.5rem",
                    marginBottom: "1rem",
                  }}
                >
                  <h4
                    style={{
                      color: "#3b82f6",
                      marginBottom: "1rem",
                      fontSize: "1.1rem",
                      fontWeight: "600",
                    }}
                  >
                    Detail Jumlah Barang Bukti
                  </h4>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Handphone *</label>
                    <input
                      type="number"
                      name="jumlah_bb.handphone"
                      value={formData.jumlah_bb.handphone}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Simcard *</label>
                    <input
                      type="number"
                      name="jumlah_bb.simcard"
                      value={formData.jumlah_bb.simcard}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Memory External *</label>
                    <input
                      type="number"
                      name="jumlah_bb.memory_ext"
                      value={formData.jumlah_bb.memory_ext}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Flash Drive *</label>
                    <input
                      type="number"
                      name="jumlah_bb.flash_drive"
                      value={formData.jumlah_bb.flash_drive}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>HDD / SSD *</label>
                    <input
                      type="number"
                      name="jumlah_bb.hdd_ssd"
                      value={formData.jumlah_bb.hdd_ssd}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>DVR / NVR *</label>
                    <input
                      type="number"
                      name="jumlah_bb.dvr_nvr"
                      value={formData.jumlah_bb.dvr_nvr}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>PC / Laptop *</label>
                    <input
                      type="number"
                      name="jumlah_bb.pc_laptop"
                      value={formData.jumlah_bb.pc_laptop}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>CD / DVD *</label>
                    <input
                      type="number"
                      name="jumlah_bb.cd_dvd"
                      value={formData.jumlah_bb.cd_dvd}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Lainnya *</label>
                    <input
                      type="number"
                      name="jumlah_bb.lainnya"
                      value={formData.jumlah_bb.lainnya}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Total BB (Otomatis)</label>
                    <input
                      type="number"
                      name="total"
                      value={formData.total}
                      readOnly
                      style={{
                        background: "rgba(59, 130, 246, 0.1)",
                        cursor: "not-allowed",
                      }}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Jumlah BB Renmin *</label>
                    <input
                      type="number"
                      name="jumlah_bb_renmin"
                      value={formData.jumlah_bb_renmin}
                      onChange={handleFormChange}
                      placeholder="Contoh: 1"
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Status Kasus *</label>
                    <select
                      name="status_kasus"
                      value={formData.status_kasus}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Complete">Complete</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Prioritas *</label>
                    <select
                      name="prioritas"
                      value={formData.prioritas}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                  <div className="form-group"></div>
                </div>

                <div className="form-row">
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label>Keterangan</label>
                    <textarea
                      name="keterangan"
                      value={formData.keterangan}
                      onChange={handleFormChange}
                      placeholder="Contoh: Ditemukan Informasi"
                      rows="3"
                      style={{
                        width: "100%",
                        padding: "0.75rem 1rem",
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(59, 130, 246, 0.3)",
                        borderRadius: "0.5rem",
                        color: "#fff",
                        fontSize: "0.875rem",
                        resize: "vertical",
                      }}
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={handleCloseModal}
                    disabled={submitLoading}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-submit"
                    disabled={submitLoading}
                  >
                    {submitLoading ? "Menyimpan..." : "Simpan Data"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT DATA */}
      {showEditModal && (
        <div className="modal-overlay" onClick={handleCloseEditModal}>
          <div
            className="modal-content modal-large"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={handleCloseEditModal}>
              ×
            </button>
            <div className="modal-header">
              <h3>Edit Agenda Perkara</h3>
              <span className="case-id-modal">{editingCase?.id}</span>
            </div>
            <div className="modal-body">
              {submitError && (
                <div
                  style={{
                    padding: "1rem",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: "0.5rem",
                    color: "#ef4444",
                    marginBottom: "1rem",
                  }}
                >
                  {submitError}
                </div>
              )}
              <form className="add-form" onSubmit={handleUpdateForm}>
                <div className="form-row">
                  <div className="form-group">
                    <label>No Buku DFAT*</label>
                    <input
                      type="text"
                      name="no"
                      value={formData.no}
                      onChange={handleFormChange}
                      placeholder="Contoh: 002/LABFOR/X/2025"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Bulan *</label>
                    <input
                      type="text"
                      name="bulan"
                      value={formData.bulan}
                      onChange={handleFormChange}
                      placeholder="Contoh: September"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Asal Surat *</label>
                    <input
                      type="text"
                      name="asal_surat"
                      value={formData.asal_surat}
                      onChange={handleFormChange}
                      placeholder="Contoh: Satreskrim Polresta Semarang"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>No Surat Permintaan *</label>
                    <input
                      type="text"
                      name="no_surat_permintaan"
                      value={formData.no_surat_permintaan}
                      onChange={handleFormChange}
                      placeholder="Contoh: B/232/X/2025/Reskrim"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal Surat Permintaan *</label>
                    <input
                      type="date"
                      name="tanggal_surat_permintaan"
                      value={formData.tanggal_surat_permintaan}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>No Lab *</label>
                    <input
                      type="text"
                      name="no_lab"
                      value={formData.no_lab}
                      onChange={handleFormChange}
                      placeholder="Contoh: 2091/FKF/2025"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>No BB *</label>
                    <input
                      type="text"
                      name="no_bb"
                      value={formData.no_bb}
                      onChange={handleFormChange}
                      placeholder="Contoh: BB-00888/2025/FKF"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Kasus *</label>
                    <input
                      type="text"
                      name="kasus"
                      value={formData.kasus}
                      onChange={handleFormChange}
                      placeholder="Contoh: Demo / Perusakan"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tersangka / Saksi *</label>
                    <input
                      type="text"
                      name="tersangka_saksi"
                      value={formData.tersangka_saksi}
                      onChange={handleFormChange}
                      placeholder="Contoh: Budi"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>No Laporan Polisi *</label>
                    <input
                      type="text"
                      name="no_laporan_polisi"
                      value={formData.no_laporan_polisi}
                      onChange={handleFormChange}
                      placeholder="Contoh: LP/A/25/IX/2025/SPKT-DIT"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal LP *</label>
                    <input
                      type="date"
                      name="tanggal_lp"
                      value={formData.tanggal_lp}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Asal Kesatuan *</label>
                    <input
                      type="text"
                      name="asal_kesatuan"
                      value={formData.asal_kesatuan}
                      onChange={handleFormChange}
                      placeholder="Contoh: Ditreskrim Polda Jateng"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal Masuk Subbid *</label>
                    <input
                      type="date"
                      name="terima_berkas_tanggal_masuk_subbid"
                      value={formData.terima_berkas_tanggal_masuk_subbid}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Selesai Sesuai BAP *</label>
                    <input
                      type="date"
                      name="selesai_sesuai_bap"
                      value={formData.selesai_sesuai_bap}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Arsip Kembali *</label>
                    <input
                      type="date"
                      name="arsip_kembali"
                      value={formData.arsip_kembali}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Jenis BB *</label>
                    <input
                      type="text"
                      name="jenis_bb"
                      value={formData.jenis_bb}
                      onChange={handleFormChange}
                      placeholder="Contoh: Elektronik"
                      required
                    />
                  </div>
                </div>

                {/* ✅ SECTION JUMLAH BB - SETIAP FIELD TERPISAH */}
                <div
                  style={{
                    gridColumn: "1 / -1",
                    marginTop: "1.5rem",
                    marginBottom: "1rem",
                  }}
                >
                  <h4
                    style={{
                      color: "#3b82f6",
                      marginBottom: "1rem",
                      fontSize: "1.1rem",
                      fontWeight: "600",
                    }}
                  >
                    Detail Jumlah Barang Bukti
                  </h4>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Handphone *</label>
                    <input
                      type="number"
                      name="jumlah_bb.handphone"
                      value={formData.jumlah_bb.handphone}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Simcard *</label>
                    <input
                      type="number"
                      name="jumlah_bb.simcard"
                      value={formData.jumlah_bb.simcard}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Memory External *</label>
                    <input
                      type="number"
                      name="jumlah_bb.memory_ext"
                      value={formData.jumlah_bb.memory_ext}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Flash Drive *</label>
                    <input
                      type="number"
                      name="jumlah_bb.flash_drive"
                      value={formData.jumlah_bb.flash_drive}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>HDD / SSD *</label>
                    <input
                      type="number"
                      name="jumlah_bb.hdd_ssd"
                      value={formData.jumlah_bb.hdd_ssd}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>DVR / NVR *</label>
                    <input
                      type="number"
                      name="jumlah_bb.dvr_nvr"
                      value={formData.jumlah_bb.dvr_nvr}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>PC / Laptop *</label>
                    <input
                      type="number"
                      name="jumlah_bb.pc_laptop"
                      value={formData.jumlah_bb.pc_laptop}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>CD / DVD *</label>
                    <input
                      type="number"
                      name="jumlah_bb.cd_dvd"
                      value={formData.jumlah_bb.cd_dvd}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Lainnya *</label>
                    <input
                      type="number"
                      name="jumlah_bb.lainnya"
                      value={formData.jumlah_bb.lainnya}
                      onChange={handleFormChange}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Total BB (Otomatis)</label>
                    <input
                      type="number"
                      name="total"
                      value={formData.total}
                      readOnly
                      style={{
                        background: "rgba(59, 130, 246, 0.1)",
                        cursor: "not-allowed",
                      }}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Jumlah BB Renmin *</label>
                    <input
                      type="number"
                      name="jumlah_bb_renmin"
                      value={formData.jumlah_bb_renmin}
                      onChange={handleFormChange}
                      placeholder="Contoh: 1"
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Status Kasus *</label>
                    <select
                      name="status_kasus"
                      value={formData.status_kasus}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Complete">Complete</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Prioritas *</label>
                    <select
                      name="prioritas"
                      value={formData.prioritas}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                  <div className="form-group"></div>
                </div>

                <div className="form-row">
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label>Keterangan</label>
                    <textarea
                      name="keterangan"
                      value={formData.keterangan}
                      onChange={handleFormChange}
                      placeholder="Contoh: Ditemukan Informasi"
                      rows="3"
                      style={{
                        width: "100%",
                        padding: "0.75rem 1rem",
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(59, 130, 246, 0.3)",
                        borderRadius: "0.5rem",
                        color: "#fff",
                        fontSize: "0.875rem",
                        resize: "vertical",
                      }}
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={handleCloseEditModal}
                    disabled={submitLoading}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-submit"
                    disabled={submitLoading}
                  >
                    {submitLoading ? "Menyimpan..." : "Update Data"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="footer-agenda">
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

export default AgendaPerkara;
