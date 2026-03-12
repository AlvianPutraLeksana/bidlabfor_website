import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import puslabforLogo from "../assets/PusLabFor.png";
import Navbar from "./Navbar";
import "./AgendaPerkara.css";

const AgendaPerkara = () => {
  const navigate = useNavigate();
  // Menggunakan path relatif agar di-proxy oleh Vite (hindari CORS)
  const API_BASE = "";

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
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editData, setEditData] = useState(null);

  // Pagination: tampilkan 10 baris per halaman, data tetap diambil seluruhnya dari API
  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  // ✅ FORM DATA STATE - SESUAI DENGAN DATABASE FIELD
  const [formData, setFormData] = useState({
    no: "",
    bulan: "",
    asal_surat_lembaga_pengirim: "",
    asal_kasus: "",
    no_surat_permintaan: "",
    tanggal_surat_permintaan: "",
    no_lab: "",
    no_bb: "",
    kasus: "",
    di_sita_dari_tersangka_saksi: "",
    disita_dari: "",
    no_laporan_polisi: "",
    tanggal_laporan: "",
    terima_berkas_tanggal_masuk_subbid: "",
    selesai_sesuai_bap: "",
    arsip_kembali: "",
    nama_penyidik_pengirim: "",
    ktp_sim_nrp_penyidik_pengirim: "",
    no_hp_telepon_penyidik_pengirim: "",
    nama_petugas_penerima_bb: "",
    ktp_sim_nrp_petugas: "",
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
    prioritas: "Biasa",
  });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Abort request saat refresh/unmount supaya tidak setState setelah component unmount
  const fetchAbortRef = useRef(null);

  // NOTE:
  // Sebelumnya ada auto-logout berbasis timer dan penghapusan token saat unmount.
  // Itu membuat user tiba-tiba logout walaupun token masih valid.
  // Logout sekarang sebaiknya hanya terjadi jika:
  // - user menekan tombol logout, atau
  // - backend mengembalikan 401 (token memang invalid/expired).

  // ✅ FETCH DATA DARI API - FIXED UNTUK NESTED JSON STRUCTURE
  const fetchAgendaPerkara = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Batalkan request sebelumnya (mis. user klik Refresh berkali-kali)
      try {
        fetchAbortRef.current?.abort?.();
      } catch (_) {}
      fetchAbortRef.current = new AbortController();

      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Token tidak ditemukan. Silakan login kembali.");
      }

      const headers = { Authorization: `Bearer ${token}` };
      const collected = [];
      const MAX_PAGES = 500;

      const normalizeNextUrl = (nextUrl) => {
        if (!nextUrl || nextUrl === "null" || nextUrl === "") return null;
        // Laravel kadang mengembalikan absolute URL; untuk Vite proxy kita pakai path relatifnya saja
        if (typeof nextUrl === "string" && /^https?:\/\//i.test(nextUrl)) {
          try {
            const u = new URL(nextUrl);
            return `${u.pathname}${u.search}`;
          } catch (_) {
            return nextUrl;
          }
        }
        return nextUrl;
      };

      // --- Helper: ekstrak items & next URL dari satu response ---
      const parseResponse = (responseData) => {
        let items = [];
        let nextUrl = null;

        // Coba semua kemungkinan struktur Laravel Paginator
        // Struktur 1: { data: { data: [...], next_page_url: "..." } }
        // Struktur 2: { data: [...], next_page_url: "..." }
        // Struktur 3: { data: { data: [...], links: { next: "..." } } }
        // Struktur 4: [...] (array langsung)

        const root = responseData;

        // Jika root langsung array
        if (Array.isArray(root)) {
          return { items: root, nextUrl: null };
        }

        // Cari container paginator: bisa di root atau root.data
        const paginator =
          root?.data && typeof root.data === "object" && !Array.isArray(root.data)
            ? root.data // nested: response.data.data adalah paginator
            : root; // flat: response.data adalah paginator

        // Ambil items
        if (Array.isArray(paginator?.data)) {
          items = paginator.data;
        } else if (Array.isArray(root?.data)) {
          items = root.data;
        }

        // Ambil next URL — cek semua lokasi yang mungkin
        nextUrl =
          paginator?.next_page_url ||
          paginator?.links?.next ||
          root?.next_page_url ||
          root?.links?.next ||
          null;

        nextUrl = normalizeNextUrl(nextUrl);

        // Fallback: jika ada current_page & last_page tapi tidak ada next_page_url
        if (!nextUrl) {
          const cur =
            paginator?.current_page ??
            paginator?.meta?.current_page ??
            root?.current_page;
          const last =
            paginator?.last_page ?? paginator?.meta?.last_page ?? root?.last_page;
          if (cur && last && cur < last) {
            nextUrl = `${API_BASE}/api/agenda-perkara?page=${cur + 1}`;
          }
        }

        return { items, nextUrl };
      };

      // --- Loop ambil semua halaman ---
      let pageNum = 1;
      let url = `${API_BASE}/api/agenda-perkara?page=1`;

      for (let i = 0; i < MAX_PAGES; i++) {
        console.log(`📄 Fetching page ${pageNum}: ${url}`);

        const resp = await axios.get(url, {
          headers,
          signal: fetchAbortRef.current?.signal,
        });

        if (i === 0) {
          console.log("📥 Raw response page 1:", resp.data);
        }

        const { items, nextUrl } = parseResponse(resp.data);

        console.log(
          `  ✅ Page ${pageNum}: ${items.length} items, next: ${nextUrl}`
        );

        if (items.length > 0) {
          collected.push(...items);
        }

        // Jika tidak ada halaman berikutnya, berhenti
        if (!nextUrl) break;

        url = normalizeNextUrl(nextUrl);
        pageNum++;
      }

      console.log(`📊 Total semua data: ${collected.length} rows`);

      if (collected.length === 0) return setTableData([]);

      // Transform data (sama seperti sebelumnya)
      const transformedData = collected.map((item, index) => {
        let totalBB = 0;
        if (item.jumlah_bb) {
          if (typeof item.jumlah_bb === "object" && !Array.isArray(item.jumlah_bb)) {
            totalBB = Object.values(item.jumlah_bb).reduce(
              (sum, val) => sum + (parseInt(val) || 0),
              0
            );
          } else if (typeof item.jumlah_bb === "string") {
            try {
              const parsed = JSON.parse(item.jumlah_bb);
              totalBB = Object.values(parsed).reduce(
                (sum, val) => sum + (parseInt(val) || 0),
                0
              );
            } catch (e) {}
          }
        }

        return {
          id: item.no_lab || item.no || item.id || `TEMP-${index}`,
          jenis: item.kasus || item.jenis_kasus || "N/A",
          tanggal: formatDate(
            item.tanggal_laporan ||
              item.terima_berkas_tanggal_masuk_subbid ||
              item.created_at ||
              item.tanggal_surat_permintaan
          ),
          status: determineStatus(item.status_kasus || item.status),
          petugas:
            item.nama_penyidik_pengirim ||
            item.asal_surat_lembaga_pengirim ||
            item.asal_surat ||
            "N/A",
          priority: item.prioritas || determinePriority(),
          totalBB: totalBB || item.total || 0,
          fullData: item,
        };
      });

      setTableData(transformedData);
    } catch (err) {
      // Abaikan error cancel (mis. unmount / refresh cepat)
      if (err?.code === "ERR_CANCELED" || err?.name === "CanceledError") return;

      console.error("❌ Error fetching agenda perkara:", err);

      if (err.response) {
        if (err.response.status === 401) {
          localStorage.removeItem("token");
          navigate("/");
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
    } finally {
      setLoading(false);
    }
  }, [API_BASE, navigate]);

  // Fetch data from API on component mount
  useEffect(() => {
    console.log("🚀 Component mounted, fetching data...");
    fetchAgendaPerkara();
    return () => {
      try {
        fetchAbortRef.current?.abort?.();
      } catch (_) {}
    };
  }, [fetchAgendaPerkara]);

  // Apply filters and search
  useEffect(() => {
    console.log("🔄 Applying filters...");
    console.log("  - tableData length:", tableData.length);
    console.log("  - searchQuery:", searchQuery);
    console.log("  - filterStatus:", filterStatus);
    console.log("  - filterPriority:", filterPriority);
    applyFilters();
  }, [tableData, searchQuery, filterStatus, filterPriority]);

  // Reset ke halaman 1 saat filter/search berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterPriority]);

  // ✅ EVENT LISTENERS - Only for filter and export dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".filter-dropdown")) {
        setShowFilterMenu(false);
      }
      if (!event.target.closest(".export-dropdown")) {
        setShowExportMenu(false);
      }
    };

    document.addEventListener("click", handleClickOutside);

    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  // ✅ HELPER: Determine Status
  const determineStatus = (statusValue) => {
    if (!statusValue) return "PROSES";

    const statusLower = String(statusValue).toLowerCase();

    if (
      statusLower === "complete" ||
      statusLower === "completed" ||
      statusLower === "selesai"
    ) {
      return "SELESAI";
    }

    return "PROSES";
  };

  // ✅ HELPER: Determine Priority
  const determinePriority = () => {
    return "Biasa";
  };

  // ✅ HELPER: Format Date
  const formatDate = (dateString) => {
    if (!dateString) return "-";

    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "-";

      const options = { day: "numeric", month: "short", year: "numeric" };
      return date.toLocaleDateString("id-ID", options);
    } catch (error) {
      console.error("Error formatting date:", error);
      return "-";
    }
  };

  // ✅ APPLY FILTERS
  const applyFilters = () => {
    console.log("🔍 applyFilters called");
    let filtered = [...tableData];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          String(item.id).toLowerCase().includes(query) ||
          String(item.jenis).toLowerCase().includes(query) ||
          String(item.petugas).toLowerCase().includes(query) ||
          String(item.fullData?.di_sita_dari_tersangka_saksi || "")
            .toLowerCase()
            .includes(query) ||
          String(item.fullData?.no_laporan_polisi || "")
            .toLowerCase()
            .includes(query) ||
          String(item.fullData?.no || "")
            .toLowerCase()
            .includes(query)
      );
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter((item) => item.status === filterStatus);
    }

    if (filterPriority !== "all") {
      filtered = filtered.filter((item) => {
        const priorityUpper = String(item.priority).toUpperCase();
        return priorityUpper === filterPriority;
      });
    }

    console.log("🔍 Filtered results:", filtered.length);
    setFilteredData(filtered);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setFilterStatus("all");
    setFilterPriority("all");
    setShowFilterMenu(false);
  };

  // ✅ FORM HANDLERS
  const handleFormChange = (e) => {
    const { name, value, type } = e.target;

    // Handle jumlah_bb object fields (detail BB)
    if (name.startsWith("jumlah_bb_") && name !== "jumlah_bb_renmin") {
      const bbKey = name.replace("jumlah_bb_", "");
      setFormData((prev) => {
        const newJumlahBB = {
          ...prev.jumlah_bb,
          [bbKey]: parseInt(value) || 0,
        };
        const total = Object.values(newJumlahBB).reduce(
          (sum, val) => sum + val,
          0
        );
        return {
          ...prev,
          jumlah_bb: newJumlahBB,
          total: total,
        };
      });
    } else {
      // Handle regular fields including jumlah_bb_renmin
      setFormData((prev) => ({
        ...prev,
        [name]: type === "number" ? parseInt(value) || 0 : value,
      }));
    }
  };

  const resetForm = () => {
    setFormData({
      no: "",
      bulan: "",
      asal_surat_lembaga_pengirim: "",
      asal_kasus: "",
      no_surat_permintaan: "",
      tanggal_surat_permintaan: "",
      no_lab: "",
      no_bb: "",
      kasus: "",
      di_sita_dari_tersangka_saksi: "",
      disita_dari: "",
      no_laporan_polisi: "",
      tanggal_laporan: "",
      terima_berkas_tanggal_masuk_subbid: "",
      selesai_sesuai_bap: "",
      arsip_kembali: "",
      nama_penyidik_pengirim: "",
      ktp_sim_nrp_penyidik_pengirim: "",
      no_hp_telepon_penyidik_pengirim: "",
      nama_petugas_penerima_bb: "",
      ktp_sim_nrp_petugas: "",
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
      prioritas: "Biasa",
    });
    setSubmitError(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  // ✅ SUBMIT FORM (CREATE OR UPDATE)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setSubmitError(null);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Token tidak ditemukan. Silakan login kembali.");
      }

      const toBackendDate = (value) => {
        if (!value) return null;
        // Expecting HTML date input format: YYYY-MM-DD
        const parts = String(value).split("-");
        if (parts.length === 3) {
          const [year, month, day] = parts;
          return `${day}-${month}-${year}`;
        }
        return value;
      };

      const generateNo = () => {
        const base =
          formData.no ||
          formData.no_lab ||
          `${formData.bulan || "BLN"}-${new Date().getFullYear()}-${Date.now()}`;
        return String(base);
      };

      const existingNoFromEdit =
        (editData && editData.fullData && editData.fullData.no) ||
        (editData && editData.no) ||
        null;

      const basePayload = {
        ...formData,
        // Laravel expects d-m-Y
        tanggal_surat_permintaan: toBackendDate(
          formData.tanggal_surat_permintaan
        ),
        tanggal_laporan: toBackendDate(formData.tanggal_laporan),
        terima_berkas_tanggal_masuk_subbid: toBackendDate(
          formData.terima_berkas_tanggal_masuk_subbid
        ),
        selesai_sesuai_bap: toBackendDate(formData.selesai_sesuai_bap),
        arsip_kembali: toBackendDate(formData.arsip_kembali),
      };

      // Backend mewajibkan field "no" (string) dan menjadi PRIMARY KEY.
      // - CREATE: generate nilai unik berbasis no_buku_dfat / no_lab / timestamp.
      // - UPDATE: pakai nilai "no" lama dari data yang diedit.
      const finalNo =
        isEditMode && editData && editData.id && existingNoFromEdit !== null
          ? String(existingNoFromEdit)
          : generateNo();

      const payload = {
        ...basePayload,
        no: finalNo,
      };

      console.log("📤 Mengirim data ke backend:", payload);

      let response;
      if (isEditMode && editData && editData.id) {
        // UPDATE existing data
        response = await axios.put(
          `${API_BASE}/api/agenda-perkara/${editData.id}`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        console.log("✅ Response UPDATE dari server:", response.data);
        alert("✅ Data berhasil diupdate!");
      } else {
        // CREATE new data
        response = await axios.post(
          `${API_BASE}/api/agenda-perkara`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        console.log("✅ Response CREATE dari server:", response.data);
        alert("✅ Data berhasil ditambahkan!");
      }

      await fetchAgendaPerkara();

      setShowAddModal(false);
      setIsEditMode(false);
      setEditData(null);
      resetForm();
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

  const handleCloseModal = () => {
    setShowAddModal(false);
    setIsEditMode(false);
    setEditData(null);
    resetForm();
  };

  // ✅ HANDLE EDIT
  const handleEditCase = (caseData) => {
    const fd = caseData.fullData || {};

    // Parse jumlah_bb if it's a string
    let parsedJumlahBB = {
      handphone: 0,
      simcard: 0,
      memory_ext: 0,
      flash_drive: 0,
      hdd_ssd: 0,
      dvr_nvr: 0,
      pc_laptop: 0,
      cd_dvd: 0,
      lainnya: 0,
    };

    if (fd.jumlah_bb) {
      if (typeof fd.jumlah_bb === "object" && !Array.isArray(fd.jumlah_bb)) {
        parsedJumlahBB = { ...parsedJumlahBB, ...fd.jumlah_bb };
      } else if (typeof fd.jumlah_bb === "string") {
        try {
          parsedJumlahBB = { ...parsedJumlahBB, ...JSON.parse(fd.jumlah_bb) };
        } catch (error) {
          console.log("Failed to parse jumlah_bb:", error);
        }
      }
    }

    setEditData(fd);
    setFormData({
      no: fd.no || "",
      bulan: fd.bulan || "",
      asal_surat_lembaga_pengirim: fd.asal_surat_lembaga_pengirim || "",
      asal_kasus: fd.asal_kasus || "",
      no_surat_permintaan: fd.no_surat_permintaan || "",
      tanggal_surat_permintaan: fd.tanggal_surat_permintaan || "",
      no_lab: fd.no_lab || "",
      no_bb: fd.no_bb || "",
      kasus: fd.kasus || "",
      di_sita_dari_tersangka_saksi: fd.di_sita_dari_tersangka_saksi || "",
      disita_dari: fd.disita_dari || "",
      no_laporan_polisi: fd.no_laporan_polisi || "",
      tanggal_laporan: fd.tanggal_laporan || "",
      terima_berkas_tanggal_masuk_subbid:
        fd.terima_berkas_tanggal_masuk_subbid || "",
      selesai_sesuai_bap: fd.selesai_sesuai_bap || "",
      arsip_kembali: fd.arsip_kembali || "",
      nama_penyidik_pengirim: fd.nama_penyidik_pengirim || "",
      ktp_sim_nrp_penyidik_pengirim: fd.ktp_sim_nrp_penyidik_pengirim || "",
      no_hp_telepon_penyidik_pengirim: fd.no_hp_telepon_penyidik_pengirim || "",
      nama_petugas_penerima_bb: fd.nama_petugas_penerima_bb || "",
      ktp_sim_nrp_petugas: fd.ktp_sim_nrp_petugas || "",
      jumlah_bb: parsedJumlahBB,
      jenis_bb: fd.jenis_bb || "",
      total: fd.total || 0,
      jumlah_bb_renmin: fd.jumlah_bb_renmin || 0,
      keterangan: fd.keterangan || "",
      status_kasus: fd.status_kasus || "In Progress",
      prioritas: fd.prioritas || "Biasa",
    });
    setIsEditMode(true);
    setShowAddModal(true);
    setSelectedCase(null);
  };

  // ✅ EXPORT FUNCTIONS
  const handleExport = (format) => {
    const dataToExport = filteredData.length > 0 ? filteredData : tableData;

    if (format === "xlsx") {
      exportToXlsx(dataToExport);
      setShowExportMenu(false);
      return;
    }

    if (format === "csv") {
      exportToCsv(dataToExport);
      setShowExportMenu(false);
      return;
    }

    if (format === "both") {
      exportToXlsx(dataToExport);
      exportToCsv(dataToExport);
      setShowExportMenu(false);
    }
  };

  const exportToXlsx = (data) => {
    const year = new Date().getFullYear();
    const title = `DATA KASUS KOMPUTER FORENSIK ${year}`;

    const toDateStr = (value) => {
      if (!value) return "";
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    };

    const getJumlahBB = (fd) => {
      const empty = {
        handphone: 0,
        simcard: 0,
        memory_ext: 0,
        flash_drive: 0,
        hdd_ssd: 0,
        dvr_nvr: 0,
        pc_laptop: 0,
        cd_dvd: 0,
        lainnya: 0,
      };

      if (!fd?.jumlah_bb) return empty;
      if (typeof fd.jumlah_bb === "object" && !Array.isArray(fd.jumlah_bb)) {
        return { ...empty, ...fd.jumlah_bb };
      }
      if (typeof fd.jumlah_bb === "string") {
        try {
          const parsed = JSON.parse(fd.jumlah_bb);
          if (typeof parsed === "object" && parsed && !Array.isArray(parsed)) {
            return { ...empty, ...parsed };
          }
        } catch {
          // ignore
        }
      }
      return empty;
    };

    // Column layout follows the provided Excel example image
    const cols = [
      { label: "No", wch: 4 },
      { label: "Bulan", wch: 10 },
      { label: "No Surat Permintaan", wch: 24 },
      { label: "Tanggal Surat Permintaan", wch: 20 },
      { label: "No. Lab", wch: 14 },
      { label: "Selesai sesuai BAP", wch: 18 },
      { label: "Arsip Kembali", wch: 14 },
      { label: "LP", wch: 18 },
      // Jumlah BB group (9 columns)
      { label: "HP", wch: 8 },
      { label: "SIM", wch: 8 },
      { label: "MEM-EXT", wch: 10 },
      { label: "FLASHDRIVE", wch: 12 },
      { label: "HDD/SSD", wch: 10 },
      { label: "DVR/NVR", wch: 10 },
      { label: "PC/LAPTOP", wch: 12 },
      { label: "CD/DVD", wch: 10 },
      { label: "LAINNYA", wch: 10 },
      { label: "Jumlah BB Renmin", wch: 16 },
      { label: "KET", wch: 20 },
    ];

    // Build AoA with title + 2-level header (merged)
    const headerRowTop = [
      "No",
      "Bulan",
      "No Surat Permintaan",
      "Tanggal Surat Permintaan",
      "No. Lab",
      "Selesai sesuai BAP",
      "Arsip Kembali",
      "LP",
      "Jumlah BB",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Jumlah BB Renmin",
      "KET",
    ];

    const headerRowSub = [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HP",
      "SIM",
      "MEM-EXT",
      "FLASHDRIVE",
      "HDD/SSD",
      "DVR/NVR",
      "PC/LAPTOP",
      "CD/DVD",
      "LAINNYA",
      "",
      "",
    ];

    const rows = [
      [title],
      [],
      headerRowTop,
      headerRowSub,
      ...data.map((row, idx) => {
        const fd = row.fullData || {};
        const bb = getJumlahBB(fd);
        return [
          idx + 1,
          fd.bulan || "",
          fd.no_surat_permintaan || "",
          toDateStr(fd.tanggal_surat_permintaan),
          fd.no_lab || row.id || "",
          toDateStr(fd.selesai_sesuai_bap),
          toDateStr(fd.arsip_kembali),
          fd.no_laporan_polisi || "",
          Number(bb.handphone) || 0,
          Number(bb.simcard) || 0,
          Number(bb.memory_ext) || 0,
          Number(bb.flash_drive) || 0,
          Number(bb.hdd_ssd) || 0,
          Number(bb.dvr_nvr) || 0,
          Number(bb.pc_laptop) || 0,
          Number(bb.cd_dvd) || 0,
          Number(bb.lainnya) || 0,
          Number(fd.jumlah_bb_renmin) || 0,
          fd.keterangan || "",
        ];
      }),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);

    // Merges: title and header groups/rowspans
    const lastCol = cols.length - 1; // 0-based
    ws["!merges"] = [
      // Title merge (row 1)
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } },
      // Rowspan for non-group headers (rows 3-4)
      { s: { r: 2, c: 0 }, e: { r: 3, c: 0 } }, // No
      { s: { r: 2, c: 1 }, e: { r: 3, c: 1 } }, // Bulan
      { s: { r: 2, c: 2 }, e: { r: 3, c: 2 } }, // No Surat
      { s: { r: 2, c: 3 }, e: { r: 3, c: 3 } }, // Tgl Surat
      { s: { r: 2, c: 4 }, e: { r: 3, c: 4 } }, // No Lab
      { s: { r: 2, c: 5 }, e: { r: 3, c: 5 } }, // Selesai BAP
      { s: { r: 2, c: 6 }, e: { r: 3, c: 6 } }, // Arsip
      { s: { r: 2, c: 7 }, e: { r: 3, c: 7 } }, // LP
      // Group header "Jumlah BB" spans 9 columns (I..Q)
      { s: { r: 2, c: 8 }, e: { r: 2, c: 16 } },
      // Rowspan for the last two columns
      { s: { r: 2, c: 17 }, e: { r: 3, c: 17 } }, // Jumlah BB Renmin
      { s: { r: 2, c: 18 }, e: { r: 3, c: 18 } }, // KET
    ];

    ws["!cols"] = cols.map((c) => ({ wch: c.wch }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `DATA ${year}`);

    XLSX.writeFile(
      wb,
      `DATA_KASUS_KOMPUTER_FORENSIK_${year}.xlsx`,
      { bookType: "xlsx", compression: true }
    );
  };

  const exportToCsv = (data) => {
    const year = new Date().getFullYear();

    const toDateStr = (value) => {
      if (!value) return "";
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    };

    const getJumlahBB = (fd) => {
      const empty = {
        handphone: 0,
        simcard: 0,
        memory_ext: 0,
        flash_drive: 0,
        hdd_ssd: 0,
        dvr_nvr: 0,
        pc_laptop: 0,
        cd_dvd: 0,
        lainnya: 0,
      };

      if (!fd?.jumlah_bb) return empty;
      if (typeof fd.jumlah_bb === "object" && !Array.isArray(fd.jumlah_bb)) {
        return { ...empty, ...fd.jumlah_bb };
      }
      if (typeof fd.jumlah_bb === "string") {
        try {
          const parsed = JSON.parse(fd.jumlah_bb);
          if (typeof parsed === "object" && parsed && !Array.isArray(parsed)) {
            return { ...empty, ...parsed };
          }
        } catch {
          // ignore
        }
      }
      return empty;
    };

    const headers = [
      "No",
      "Bulan",
      "No Surat Permintaan",
      "Tanggal Surat Permintaan",
      "No. Lab",
      "Selesai sesuai BAP",
      "Arsip Kembali",
      "LP",
      "HP",
      "SIM",
      "MEM-EXT",
      "FLASHDRIVE",
      "HDD/SSD",
      "DVR/NVR",
      "PC/LAPTOP",
      "CD/DVD",
      "LAINNYA",
      "Jumlah BB Renmin",
      "KET",
    ];

    const escapeCsv = (value) => {
      const s = value == null ? "" : String(value);
      return `"${s.replaceAll('"', '""')}"`;
    };

    const lines = [
      headers.map(escapeCsv).join(","),
      ...data.map((row, idx) => {
        const fd = row.fullData || {};
        const bb = getJumlahBB(fd);
        return [
          idx + 1,
          fd.bulan || "",
          fd.no_surat_permintaan || "",
          toDateStr(fd.tanggal_surat_permintaan),
          fd.no_lab || row.id || "",
          toDateStr(fd.selesai_sesuai_bap),
          toDateStr(fd.arsip_kembali),
          fd.no_laporan_polisi || "",
          Number(bb.handphone) || 0,
          Number(bb.simcard) || 0,
          Number(bb.memory_ext) || 0,
          Number(bb.flash_drive) || 0,
          Number(bb.hdd_ssd) || 0,
          Number(bb.dvr_nvr) || 0,
          Number(bb.pc_laptop) || 0,
          Number(bb.cd_dvd) || 0,
          Number(bb.lainnya) || 0,
          Number(fd.jumlah_bb_renmin) || 0,
          fd.keterangan || "",
        ]
          .map(escapeCsv)
          .join(",");
      }),
    ].join("\n");

    const blob = new Blob(["\ufeff" + lines], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `DATA_KASUS_KOMPUTER_FORENSIK_${year}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportCaseToPDF = (caseData) => {
    exportToPDF(caseData);
  };

  const exportToPDF = (caseData) => {
    const fd = caseData.fullData || {};

    let bbDetails = "";
    if (fd.jumlah_bb && typeof fd.jumlah_bb === "object") {
      const bbItems = [];
      if (fd.jumlah_bb.handphone > 0)
        bbItems.push(`Handphone: ${fd.jumlah_bb.handphone}`);
      if (fd.jumlah_bb.simcard > 0)
        bbItems.push(`SIM Card: ${fd.jumlah_bb.simcard}`);
      if (fd.jumlah_bb.memory_ext > 0)
        bbItems.push(`Memory Ext: ${fd.jumlah_bb.memory_ext}`);
      if (fd.jumlah_bb.flash_drive > 0)
        bbItems.push(`Flash Drive: ${fd.jumlah_bb.flash_drive}`);
      if (fd.jumlah_bb.hdd_ssd > 0)
        bbItems.push(`HDD/SSD: ${fd.jumlah_bb.hdd_ssd}`);
      if (fd.jumlah_bb.dvr_nvr > 0)
        bbItems.push(`DVR/NVR: ${fd.jumlah_bb.dvr_nvr}`);
      if (fd.jumlah_bb.pc_laptop > 0)
        bbItems.push(`PC/Laptop: ${fd.jumlah_bb.pc_laptop}`);
      if (fd.jumlah_bb.cd_dvd > 0)
        bbItems.push(`CD/DVD: ${fd.jumlah_bb.cd_dvd}`);
      if (fd.jumlah_bb.lainnya > 0)
        bbItems.push(`Lainnya: ${fd.jumlah_bb.lainnya}`);
      bbDetails = bbItems.join(", ");
    }

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Kasus ${fd.kasus || caseData.jenis}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; background: #f5f5f5; }
    .container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
    .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #333; }
    .header h1 { color: #333; margin: 10px 0; font-size: 24px; font-weight: bold; }
    .section { margin: 20px 0; }
    .section-title { background: #e0e0e0; padding: 8px 12px; font-weight: bold; margin-bottom: 15px; }
    .field-row { display: flex; margin-bottom: 12px; }
    .field-label { width: 250px; font-weight: 600; color: #333; }
    .field-separator { width: 20px; text-align: center; font-weight: bold; }
    .field-value { flex: 1; color: #555; border-bottom: 1px solid #ddd; }
    .footer { margin-top: 40px; text-align: center; color: #666; font-size: 11px; padding-top: 20px; border-top: 2px solid #ddd; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Detail Agenda Perkara</h1>
      <p>${fd.kasus || caseData.jenis}</p>
    </div>
    <div class="section">
      <div class="section-title">Informasi Umum</div>
      <div class="field-row">
        <div class="field-label">No Lab</div>
        <div class="field-separator">:</div>
        <div class="field-value">${fd.no_lab || caseData.id}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Kasus</div>
        <div class="field-separator">:</div>
        <div class="field-value">${fd.kasus || caseData.jenis}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Status</div>
        <div class="field-separator">:</div>
        <div class="field-value">${caseData.status}</div>
      </div>
    </div>
    <div class="section">
      <div class="section-title">Barang Bukti</div>
      <div class="field-row">
        <div class="field-label">Detail BB</div>
        <div class="field-separator">:</div>
        <div class="field-value">${bbDetails || "-"}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Total BB</div>
        <div class="field-separator">:</div>
        <div class="field-value">${fd.total || caseData.totalBB || "0"}</div>
      </div>
    </div>
    <div class="footer">
      <p>© 2025 Puslabfor POLRI - Digital Forensik</p>
      <p>Dicetak: ${new Date().toLocaleString("id-ID")}</p>
    </div>
  </div>
</body>
</html>`;

    const printWindow = window.open("", "", "height=900,width=800");
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  const displayData =
    filteredData.length > 0 ||
    searchQuery ||
    filterStatus !== "all" ||
    filterPriority !== "all"
      ? filteredData
      : tableData;

  // Pagination: hanya menampilkan 10 baris per halaman, data tetap seluruhnya dari API
  const totalItems = displayData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);
  const paginatedData = displayData.slice(startIndex, endIndex);

  // Jika halaman saat ini melebihi total halaman (mis. setelah filter), kembali ke halaman 1
  useEffect(() => {
    if (totalPages >= 1 && currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  console.log("🖥️ RENDER - displayData:", displayData);
  console.log("🖥️ RENDER - loading:", loading);
  console.log("🖥️ RENDER - error:", error);

  // Animasi muncul elemen saat discroll (mirip Data.jsx)
  useEffect(() => {
    const observerOptions = {
      threshold: 0.12,
      rootMargin: "0px 0px -80px 0px",
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    }, observerOptions);

    const targets = document.querySelectorAll(".animate-on-scroll");
    targets.forEach((el) => observer.observe(el));

    return () => {
      targets.forEach((el) => observer.unobserve(el));
      observer.disconnect();
    };
  }, [displayData, showAddModal, selectedCase]);

  return (
    <div className="agenda-wrapper">
      {/* Floating Shapes Background */}
      <div className="floating-shapes">
        {[...Array(12)].map((_, i) => (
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

      {/* ✅ Navbar Component */}
      <Navbar />

      {/* Hero Section */}
      <section className="hero-agenda">
        <div className="hero-overlay-agenda">
          <div className="gradient-orb-agenda orb-agenda-1" />
          <div className="gradient-orb-agenda orb-agenda-2" />
          <div className="gradient-orb-agenda orb-agenda-3" />
          <div className="particles-agenda">
            {[...Array(22)].map((_, i) => (
              <div
                key={i}
                className="particle-agenda"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${i * 0.18}s`,
                  animationDuration: `${3 + Math.random() * 4}s`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="hero-container-agenda">
          <div className="hero-content-agenda animate-on-scroll">
            <h1 className="page-title">Agenda Perkara</h1>
            <p className="page-subtitle">
              Daftar agenda perkara laboratorium forensik digital
            </p>
          </div>
        </div>
      </section>

      <main className="agenda-content">
        <div className="table-container animate-on-scroll">
          <div className="table-header">
            <div className="header-actions">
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
                        <option value="ATENSI">Atensi</option>
                        <option value="BIASA">Biasa</option>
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
                      onClick={() => handleExport("xlsx")}
                    >
                      <span className="export-icon">📊</span>
                      <div>
                        <div className="export-title">Export XLSX</div>
                        <div className="export-desc">
                          Format Excel sesuai template
                        </div>
                      </div>
                    </button>

                    <button
                      className="export-item"
                      onClick={() => handleExport("csv")}
                    >
                      <span className="export-icon">🧾</span>
                      <div>
                        <div className="export-title">Export CSV</div>
                        <div className="export-desc">
                          Format tabel (tanpa merge)
                        </div>
                      </div>
                    </button>

                    <button
                      className="export-item"
                      onClick={() => handleExport("both")}
                    >
                      <span className="export-icon">📦</span>
                      <div>
                        <div className="export-title">Export XLSX + CSV</div>
                        <div className="export-desc">
                          Sekali klik, keluar 2 file
                        </div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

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

              <button className="btn-logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>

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
            <div className="table-content-with-pagination">
              <div className="table-wrapper">
                <table className="agenda-table">
                  <thead>
                    <tr>
                      <th>NO. BUKU DFAT</th>
                      <th>BULAN</th>
                      <th>NO. LAB</th>
                      <th>ASAL SURAT / PENGIRIM</th>
                      <th>JENIS KASUS</th>
                      <th>TERSANGKA / SAKSI</th>
                      <th>NAMA PENYIDIK</th>
                      <th>NAMA PETUGAS</th>
                      <th>STATUS</th>
                      <th>PRIORITAS</th>
                      <th>AKSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((row, index) => (
                    <tr key={index}>
                      <td>
                        <span className="case-id">
                          {row.fullData?.no || "-"}
                        </span>
                      </td>
                      <td>{row.fullData?.bulan || "-"}</td>
                      <td>
                        <span className="case-id">{row.id}</span>
                      </td>
                      <td>
                        {row.fullData?.asal_surat_lembaga_pengirim ||
                          row.petugas}
                      </td>
                      <td>
                        <div className="case-type">
                          <span className="type-icon">🔬</span>
                          {row.jenis}
                        </div>
                      </td>
                  <td>
                    {row.fullData?.disita_dari ||
                      row.fullData?.di_sita_dari_tersangka_saksi ||
                      "-"}
                  </td>
                      <td>{row.fullData?.nama_penyidik_pengirim || "-"}</td>
                      <td>{row.fullData?.nama_petugas_penerima_bb || "-"}</td>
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
                      <td>
                        <span
                          className={`priority-badge ${
                            row.priority.toUpperCase() === "ATENSI"
                              ? "priority-atensi"
                              : "priority-biasa"
                          }`}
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

            {totalItems > 0 && (
              <div className="pagination-container">
                <div className="pagination-info">
                  Menampilkan {totalItems === 0 ? 0 : startIndex + 1}–
                  {endIndex} dari {totalItems} kasus
                  {totalPages > 1 && (
                    <span className="pagination-page-indicator">
                      {" "}
                      (Halaman {currentPage} dari {totalPages})
                    </span>
                  )}
                </div>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="pagination-btn pagination-prev"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    aria-label="Halaman sebelumnya"
                  >
                    Sebelumnya
                  </button>
                  <div className="pagination-pages">
                    {(() => {
                      const pages = Array.from(
                        { length: totalPages },
                        (_, i) => i + 1
                      );
                      const showPages =
                        totalPages <= 7
                          ? pages
                          : pages.filter(
                              (p) =>
                                p === 1 ||
                                p === totalPages ||
                                Math.abs(p - currentPage) <= 2
                            );
                      const withEllipsis = [];
                      showPages.forEach((p, i) => {
                        if (i > 0 && showPages[i - 1] !== p - 1) {
                          withEllipsis.push("ellipsis");
                        }
                        withEllipsis.push(p);
                      });
                      return withEllipsis.map((p, i) =>
                        p === "ellipsis" ? (
                          <span
                            key={`ellipsis-${i}`}
                            className="pagination-ellipsis"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={p}
                            type="button"
                            className={`pagination-page ${p === currentPage ? "active" : ""}`}
                            onClick={() => setCurrentPage(p)}
                            aria-label={`Halaman ${p}`}
                            aria-current={p === currentPage ? "page" : undefined}
                          >
                            {p}
                          </button>
                        )
                      );
                    })()}
                  </div>
                  <button
                    type="button"
                    className="pagination-btn pagination-next"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage >= totalPages}
                    aria-label="Halaman berikutnya"
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            )}
          </div>
          )}
        </div>
      </main>

      {/* Modal Detail Case */}
      {selectedCase && (
        <div className="modal-overlay" onClick={() => setSelectedCase(null)}>
          <div
            className="modal-content modal-large"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: "90vh", overflowY: "auto" }}
          >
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
              {/* Section 1: Informasi Dasar */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">Informasi Dasar</h4>
                    <p className="form-section-subtitle">
                      Data identitas dan nomor referensi perkara
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>No Buku DFAT</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.no || "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Bulan</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.bulan || "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>No Lab</label>
                    <div className="detail-value-display">{selectedCase.id}</div>
                  </div>
                  <div className="form-group">
                    <label>No BB</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.no_bb || "-"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Surat & Laporan */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">Surat & Laporan</h4>
                    <p className="form-section-subtitle">
                      Informasi surat permintaan dan laporan polisi
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Asal Surat/Lembaga Pengirim</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.asal_surat_lembaga_pengirim ||
                        selectedCase.petugas ||
                        "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>No Surat Permintaan</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.no_surat_permintaan || "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal Surat Permintaan</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.tanggal_surat_permintaan
                        ? formatDate(
                            selectedCase.fullData.tanggal_surat_permintaan
                          )
                        : "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>No Laporan Polisi</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.no_laporan_polisi || "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal Laporan</label>
                    <div className="detail-value-display">
                      {selectedCase.tanggal || "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Tanggal Masuk Subbid</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.terima_berkas_tanggal_masuk_subbid
                        ? formatDate(
                            selectedCase.fullData
                              .terima_berkas_tanggal_masuk_subbid
                          )
                        : "-"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Informasi Kasus */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">Informasi Kasus</h4>
                    <p className="form-section-subtitle">
                      Detail kasus dan pihak terkait
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Kasus</label>
                    <div className="detail-value-display">
                      {selectedCase.jenis || "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Tersangka / Saksi</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.di_sita_dari_tersangka_saksi ||
                        "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Asal Kasus</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.asal_kasus || "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Disita Dari</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.disita_dari || "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Selesai Sesuai BAP</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.selesai_sesuai_bap
                        ? formatDate(selectedCase.fullData.selesai_sesuai_bap)
                        : "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Arsip Kembali</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.arsip_kembali
                        ? formatDate(selectedCase.fullData.arsip_kembali)
                        : "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Status</label>
                    <div className="detail-value-display">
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
                  </div>
                  <div className="form-group">
                    <label>Prioritas</label>
                    <div className="detail-value-display">
                      <span
                        className={`priority-badge ${
                          selectedCase.priority.toUpperCase() === "ATENSI"
                            ? "priority-atensi"
                            : "priority-biasa"
                        }`}
                      >
                        {selectedCase.priority}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Data Penyidik */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">
                      Data Penyidik Pengirim
                    </h4>
                    <p className="form-section-subtitle">
                      Informasi penyidik yang mengirim berkas
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nama Penyidik Pengirim</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.nama_penyidik_pengirim || "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>KTP/SIM/NRP Penyidik</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.ktp_sim_nrp_penyidik_pengirim ||
                        "-"}
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>No HP/Telepon Penyidik</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData
                        ?.no_hp_telepon_penyidik_pengirim || "-"}
                    </div>
                  </div>
                  <div className="form-group"></div>
                </div>
              </div>

              {/* Section 5: Data Petugas Penerima */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">
                      Data Petugas Penerima BB
                    </h4>
                    <p className="form-section-subtitle">
                      Informasi petugas yang menerima barang bukti
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nama Petugas Penerima BB</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.nama_petugas_penerima_bb || "-"}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>KTP/SIM/NRP Petugas</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.ktp_sim_nrp_petugas || "-"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 6: Barang Bukti */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <line x1="9" y1="3" x2="9" y2="21" />
                    <line x1="15" y1="3" x2="15" y2="21" />
                    <line x1="3" y1="9" x2="21" y2="9" />
                    <line x1="3" y1="15" x2="21" y2="15" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">Barang Bukti</h4>
                    <p className="form-section-subtitle">
                      Detail jenis dan jumlah barang bukti yang diterima
                    </p>
                  </div>
                </div>
                {selectedCase.fullData?.jumlah_bb && (
                  <div style={{ marginBottom: "1.5rem" }}>
                    <h5
                      style={{
                        marginBottom: "1rem",
                        color: "#60a5fa",
                        fontSize: "0.95rem",
                        fontWeight: 600,
                      }}
                    >
                      Detail Jumlah Barang Bukti
                    </h5>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Handphone</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.handphone || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.handphone || 0;
                          })()}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>SIM Card</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.simcard || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.simcard || 0;
                          })()}
                        </div>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Memory Ext</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.memory_ext || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.memory_ext || 0;
                          })()}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Flash Drive</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.flash_drive || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.flash_drive || 0;
                          })()}
                        </div>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>HDD/SSD</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.hdd_ssd || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.hdd_ssd || 0;
                          })()}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>DVR/NVR</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.dvr_nvr || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.dvr_nvr || 0;
                          })()}
                        </div>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>PC/Laptop</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.pc_laptop || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.pc_laptop || 0;
                          })()}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>CD/DVD</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.cd_dvd || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.cd_dvd || 0;
                          })()}
                        </div>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Lainnya</label>
                        <div className="detail-value-display">
                          {(() => {
                            const jumlahBB =
                              selectedCase.fullData?.jumlah_bb || {};
                            if (typeof jumlahBB === "string") {
                              try {
                                const parsed = JSON.parse(jumlahBB);
                                return parsed.lainnya || 0;
                              } catch {
                                return 0;
                              }
                            }
                            return jumlahBB.lainnya || 0;
                          })()}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Total BB</label>
                        <div className="detail-value-display">
                          {selectedCase.totalBB ||
                            selectedCase.fullData?.total ||
                            "0"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div
                  style={{
                    marginTop: "1rem",
                    paddingTop: "1rem",
                    borderTop: "1px solid rgba(59, 130, 246, 0.2)",
                  }}
                >
                  <div className="form-row">
                    <div className="form-group">
                      <label>Jenis BB</label>
                      <div className="detail-value-display">
                        {selectedCase.fullData?.jenis_bb || "-"}
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Jumlah BB Renmin</label>
                      <div className="detail-value-display">
                        {selectedCase.fullData?.jumlah_bb_renmin || "0"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 7: Status & Keterangan */}
              <div className="form-section">
                <div className="form-section-header">
                  <svg
                    className="form-section-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                  <div>
                    <h4 className="form-section-title">
                      Status & Keterangan
                    </h4>
                    <p className="form-section-subtitle">
                      Status kasus dan informasi tambahan
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div
                    className="form-group"
                    style={{ gridColumn: "1 / -1" }}
                  >
                    <label>Keterangan</label>
                    <div className="detail-value-display">
                      {selectedCase.fullData?.keterangan || "-"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setSelectedCase(null)}
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleEditCase(selectedCase);
                  }}
                  className="btn-submit"
                  style={{
                    background: "linear-gradient(135deg, #3b82f6, #2563eb)",
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    style={{ marginRight: "0.5rem" }}
                  >
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                  Edit Data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleExportCaseToPDF(selectedCase);
                    setSelectedCase(null);
                  }}
                  className="btn-submit"
                  style={{
                    background: "linear-gradient(135deg, #ef4444, #dc2626)",
                    boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)",
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    style={{ marginRight: "0.5rem" }}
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

      {/* Modal Add/Edit Case */}
      {showAddModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div
            className="modal-content modal-large"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: "90vh", overflowY: "auto" }}
          >
            <button className="modal-close" onClick={handleCloseModal}>
              ×
            </button>
            <div className="modal-header">
              <h3>
                {isEditMode
                  ? "Edit Agenda Perkara"
                  : "Tambah Agenda Perkara Baru"}
              </h3>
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
                {/* Section 1: Informasi Dasar */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">Informasi Dasar</h4>
                      <p className="form-section-subtitle">
                        Data identitas dan nomor referensi perkara
                      </p>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        No Buku DFAT{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="no_buku_dfat"
                        value={formData.no}
                        onChange={handleFormChange}
                        placeholder="001/LABFOR/X/2025"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        Bulan <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="bulan"
                        value={formData.bulan}
                        onChange={handleFormChange}
                        placeholder="Januari"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        No Lab <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="no_lab"
                        value={formData.no_lab}
                        onChange={handleFormChange}
                        placeholder="2011/FKF/2025"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        No BB <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="no_bb"
                        value={formData.no_bb}
                        onChange={handleFormChange}
                        placeholder="BB-00111/2025/FKF"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Surat & Laporan */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">Surat & Laporan</h4>
                      <p className="form-section-subtitle">
                        Informasi surat permintaan dan laporan polisi
                      </p>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Asal Surat/Lembaga Pengirim{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="asal_surat_lembaga_pengirim"
                        value={formData.asal_surat_lembaga_pengirim}
                        onChange={handleFormChange}
                        placeholder="Satreskrim Polresta Semarang"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        No Surat Permintaan{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="no_surat_permintaan"
                        value={formData.no_surat_permintaan}
                        onChange={handleFormChange}
                        placeholder="B/222/X/2025/Reskrim"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Tanggal Surat Permintaan{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="date"
                        name="tanggal_surat_permintaan"
                        value={formData.tanggal_surat_permintaan}
                        onChange={handleFormChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        No Laporan Polisi{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="no_laporan_polisi"
                        value={formData.no_laporan_polisi}
                        onChange={handleFormChange}
                        placeholder="LP/A/11/IX/2025/SPKT-DIT"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Tanggal Laporan{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="date"
                        name="tanggal_laporan"
                        value={formData.tanggal_laporan}
                        onChange={handleFormChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        Tanggal Masuk Subbid{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="date"
                        name="terima_berkas_tanggal_masuk_subbid"
                        value={formData.terima_berkas_tanggal_masuk_subbid}
                        onChange={handleFormChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Informasi Kasus */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">Informasi Kasus</h4>
                      <p className="form-section-subtitle">
                        Detail kasus dan pihak terkait
                      </p>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                      Kasus <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="kasus"
                        value={formData.kasus}
                        onChange={handleFormChange}
                        placeholder="Demo / Perusakan"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        Tersangka / Saksi{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="di_sita_dari_tersangka_saksi"
                        value={formData.di_sita_dari_tersangka_saksi}
                        onChange={handleFormChange}
                        placeholder="Ucup"
                        required
                      />
                    </div>
                  </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Asal Kasus</label>
                    <input
                      type="text"
                      name="asal_kasus"
                      value={formData.asal_kasus}
                      onChange={handleFormChange}
                      placeholder="Contoh: Polresta Semarang / Polda Jateng"
                    />
                  </div>
                  <div className="form-group">
                    <label>Disita Dari</label>
                    <input
                      type="text"
                      name="disita_dari"
                      value={formData.disita_dari}
                      onChange={handleFormChange}
                      placeholder="Contoh: Rumah tersangka / TKP"
                    />
                  </div>
                </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Selesai Sesuai BAP{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="date"
                        name="selesai_sesuai_bap"
                        value={formData.selesai_sesuai_bap}
                        onChange={handleFormChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        Arsip Kembali{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="date"
                        name="arsip_kembali"
                        value={formData.arsip_kembali}
                        onChange={handleFormChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Section 4: Data Penyidik */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">
                        Data Penyidik Pengirim
                      </h4>
                      <p className="form-section-subtitle">
                        Informasi penyidik yang mengirim berkas
                      </p>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Nama Penyidik Pengirim{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="nama_penyidik_pengirim"
                        value={formData.nama_penyidik_pengirim}
                        onChange={handleFormChange}
                        placeholder="Aldi"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        KTP/SIM/NRP Penyidik{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="ktp_sim_nrp_penyidik_pengirim"
                        value={formData.ktp_sim_nrp_penyidik_pengirim}
                        onChange={handleFormChange}
                        placeholder="97870"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        No HP/Telepon Penyidik{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="no_hp_telepon_penyidik_pengirim"
                        value={formData.no_hp_telepon_penyidik_pengirim}
                        onChange={handleFormChange}
                        placeholder="0812-1555-4279"
                        required
                      />
                    </div>
                    <div className="form-group"></div>
                  </div>
                </div>

                {/* Section 5: Data Petugas Penerima */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">
                        Data Petugas Penerima BB
                      </h4>
                      <p className="form-section-subtitle">
                        Informasi petugas yang menerima barang bukti
                      </p>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Nama Petugas Penerima BB{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="nama_petugas_penerima_bb"
                        value={formData.nama_petugas_penerima_bb}
                        onChange={handleFormChange}
                        placeholder="Antony"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        KTP/SIM/NRP Petugas{" "}
                        <span className="required-indicator">*</span>
                      </label>
                      <input
                        type="text"
                        name="ktp_sim_nrp_petugas"
                        value={formData.ktp_sim_nrp_petugas}
                        onChange={handleFormChange}
                        placeholder="09897"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Section 6: Barang Bukti */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <line x1="9" y1="3" x2="9" y2="21" />
                      <line x1="15" y1="3" x2="15" y2="21" />
                      <line x1="3" y1="9" x2="21" y2="9" />
                      <line x1="3" y1="15" x2="21" y2="15" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">Barang Bukti</h4>
                      <p className="form-section-subtitle">
                        Detail jenis dan jumlah barang bukti yang diterima
                      </p>
                    </div>
                  </div>
                  <div style={{ marginBottom: "1.5rem" }}>
                    <h5
                      style={{
                        marginBottom: "1rem",
                        color: "#60a5fa",
                        fontSize: "0.95rem",
                        fontWeight: 600,
                      }}
                    >
                      Detail Jumlah Barang Bukti
                    </h5>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Handphone</label>
                        <input
                          type="number"
                          name="jumlah_bb_handphone"
                          value={formData.jumlah_bb.handphone}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>SIM Card</label>
                        <input
                          type="number"
                          name="jumlah_bb_simcard"
                          value={formData.jumlah_bb.simcard}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Memory Ext</label>
                        <input
                          type="number"
                          name="jumlah_bb_memory_ext"
                          value={formData.jumlah_bb.memory_ext}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>Flash Drive</label>
                        <input
                          type="number"
                          name="jumlah_bb_flash_drive"
                          value={formData.jumlah_bb.flash_drive}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>HDD/SSD</label>
                        <input
                          type="number"
                          name="jumlah_bb_hdd_ssd"
                          value={formData.jumlah_bb.hdd_ssd}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>DVR/NVR</label>
                        <input
                          type="number"
                          name="jumlah_bb_dvr_nvr"
                          value={formData.jumlah_bb.dvr_nvr}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>PC/Laptop</label>
                        <input
                          type="number"
                          name="jumlah_bb_pc_laptop"
                          value={formData.jumlah_bb.pc_laptop}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>CD/DVD</label>
                        <input
                          type="number"
                          name="jumlah_bb_cd_dvd"
                          value={formData.jumlah_bb.cd_dvd}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Lainnya</label>
                        <input
                          type="number"
                          name="jumlah_bb_lainnya"
                          value={formData.jumlah_bb.lainnya}
                          onChange={handleFormChange}
                          min="0"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>
                          Total BB{" "}
                          <span
                            style={{
                              fontSize: "0.75rem",
                              color: "#94a3b8",
                              fontStyle: "italic",
                            }}
                          >
                            (Otomatis)
                          </span>
                        </label>
                        <input
                          type="number"
                          name="total"
                          value={formData.total}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: "1rem",
                      paddingTop: "1rem",
                      borderTop: "1px solid rgba(59, 130, 246, 0.2)",
                    }}
                  >
                    <div className="form-row">
                      <div className="form-group">
                        <label>
                          Jenis BB <span className="required-indicator">*</span>
                        </label>
                        <input
                          type="text"
                          name="jenis_bb"
                          value={formData.jenis_bb}
                          onChange={handleFormChange}
                          placeholder="Elektronik"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>
                          Jumlah BB Renmin{" "}
                          <span className="required-indicator">*</span>
                        </label>
                        <input
                          type="number"
                          name="jumlah_bb_renmin"
                          value={formData.jumlah_bb_renmin}
                          onChange={handleFormChange}
                          placeholder="1"
                          min="0"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 7: Status & Keterangan */}
                <div className="form-section">
                  <div className="form-section-header">
                    <svg
                      className="form-section-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                    </svg>
                    <div>
                      <h4 className="form-section-title">
                        Status & Keterangan
                      </h4>
                      <p className="form-section-subtitle">
                        Status kasus dan informasi tambahan
                      </p>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>
                        Status Kasus{" "}
                        <span className="required-indicator">*</span>
                      </label>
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
                    <div className="form-group">
                      <label>
                        Prioritas <span className="required-indicator">*</span>
                      </label>
                      <select
                        name="prioritas"
                        value={formData.prioritas}
                        onChange={handleFormChange}
                        required
                      >
                        <option value="Biasa">Biasa</option>
                        <option value="Atensi">Atensi</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div
                      className="form-group"
                      style={{ gridColumn: "1 / -1" }}
                    >
                      <label>
                        Keterangan <span className="required-indicator">*</span>
                      </label>
                      <textarea
                        name="keterangan"
                        value={formData.keterangan}
                        onChange={handleFormChange}
                        placeholder="Ditemukan Informasi"
                        rows="4"
                        required
                      />
                    </div>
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
                    {submitLoading
                      ? isEditMode
                        ? "Mengupdate..."
                        : "Menyimpan..."
                      : isEditMode
                      ? "Update Data"
                      : "Simpan Data"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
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
