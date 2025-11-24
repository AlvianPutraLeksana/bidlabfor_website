import React, { useState, useEffect, useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import "./AboutVisiMisi.css";
import puslabforLogo from "../assets/PusLabFor.png";
import gambar2 from "../assets/Gambar 2.png";
import facebookLogo from "../assets/facebook.png";
import instagramLogo from "../assets/instagram.png";
import linkedinLogo from "../assets/linkedin.png";

const AboutVisiMisi = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("filosofi");

  // Scroll to top when component mounts or route changes
  useEffect(() => {
    // Function to scroll to top
    const scrollToTop = () => {
      // Scroll window
      window.scrollTo(0, 0);
      
      // Scroll document element (for better browser compatibility)
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      
      // Scroll body (for better browser compatibility)
      if (document.body) {
        document.body.scrollTop = 0;
      }
    };
    
    // Immediate scroll
    scrollToTop();
    
    // Also scroll after a tiny delay to handle any async rendering
    const timeoutId = setTimeout(scrollToTop, 0);
    
    // Remove hash from URL if present
    if (window.location.hash) {
      window.history.replaceState(null, null, window.location.pathname);
      scrollToTop();
    }
    
    return () => clearTimeout(timeoutId);
  }, []);

  const filosofiContent = [
    "Integritas tinggi dalam setiap pemeriksaan forensik digital",
    "Profesionalisme dalam memberikan layanan terbaik",
    "Akurasi dan keakuratan dalam setiap analisis",
    "Inovasi berkelanjutan dalam teknologi forensik digital",
  ];

  const visiContent = [
    "Menjadi pusat laboratorium forensik digital terdepan di Indonesia",
    "Mendukung penegakan hukum melalui bukti digital yang akurat",
    "Memberikan pelayanan forensik digital dengan standar internasional",
    "Mengembangkan teknologi dan metodologi forensik digital terkini",
  ];

  const misiContent = [
    "Melaksanakan pemeriksaan laboratorium forensik terhadap barang bukti digital dengan profesionalisme tinggi",
    "Memberikan keterangan ahli di pengadilan yang objektif dan dapat dipertanggungjawabkan",
    "Melakukan penelitian dan pengembangan di bidang forensik digital",
    "Memberikan pelatihan dan pendidikan forensik digital kepada personel dan mitra kerja",
    "Melakukan kerjasama dengan institusi dalam dan luar negeri untuk pengembangan ilmu forensik digital",
  ];

  const getTabContent = () => {
    switch (activeTab) {
      case "filosofi":
        return filosofiContent;
      case "visi":
        return visiContent;
      case "misi":
        return misiContent;
      default:
        return filosofiContent;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case "filosofi":
        return "Filosofi";
      case "visi":
        return "Visi";
      case "misi":
        return "Misi";
      default:
        return "Filosofi";
    }
  };

  return (
    <div className="about-visi-misi-wrapper">
      <Navbar />

      {/* Hero Section */}
      <section className="about-hero">
        <div className="hero-image-wrapper">
          <img src={gambar2} alt="Forensic Lab" className="hero-bg-image" />
        </div>
        <div className="hero-content">
          <div className="hero-text">
            <h1>Tentang Laboratorium Forensik</h1>
            <p>Ringkasan Filosofi, Visi, Misi, Sejarah LABFOR</p>
          </div>
        </div>
      </section>

      {/* Filosofi, Visi, Misi Tab Section - Moved to Top */}
      <section className="tab-section tab-section-top">
        <div className="container">
          <div className="tab-header">
            <button
              className={`tab-button ${activeTab === "filosofi" ? "active" : ""}`}
              onClick={() => setActiveTab("filosofi")}
            >
              Filosofi
            </button>
            <button
              className={`tab-button ${activeTab === "visi" ? "active" : ""}`}
              onClick={() => setActiveTab("visi")}
            >
              Visi
            </button>
            <button
              className={`tab-button ${activeTab === "misi" ? "active" : ""}`}
              onClick={() => setActiveTab("misi")}
            >
              Misi
            </button>
          </div>

          <div className="tab-content">
            <h2 className="tab-content-title">{getTabTitle()}</h2>
            <ul className="tab-list">
              {getTabContent().map((item, index) => (
                <li key={index}>
                  <span className="list-number">{index + 1}</span>
                  <span className="list-text">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Mengenal LABFOR Section */}
      <section className="mengenal-labfor-section">
        <div className="container">
          <div className="mengenal-grid">
            <div className="mengenal-left">
              <h2>Mengenal LABFOR</h2>
            </div>
            <div className="mengenal-right">
              <div className="content-block">
                <p>
                  Kegiatan <strong>Pusat Laboratorium Forensik</strong> mencakup
                  penyimpanan, pengamanan, dan analisis terhadap berbagai jenis
                  barang bukti elektronik yang berkaitan dengan tindak pidana.
                  Barang bukti tersebut dapat berupa perangkat seperti{" "}
                  <strong>komputer, laptop, server, mobile phone, tablet</strong>
                  , serta media penyimpanan seperti{" "}
                  <strong>
                    harddisk, flashdisk, memory card, dan SIM card
                  </strong>
                  . Selain itu, alat perekam seperti{" "}
                  <strong>DVR/NVR, video dan audio recorder</strong> juga
                  termasuk dalam kategori barang bukti elektronik.
                </p>
              </div>

              <div className="content-block">
                <h3>Fungsi dan Peran Labfor Polri</h3>
                <p>
                  Labfor Polri memiliki peran penting dalam mendukung proses
                  penyidikan dengan memberikan analisis forensik digital yang
                  akurat dan dapat dipertanggungjawabkan. Setiap pemeriksaan
                  dilakukan dengan mengikuti prosedur yang telah ditetapkan
                  untuk memastikan integritas dan keabsahan barang bukti
                  elektronik.
                </p>
              </div>

              <div className="content-block">
                <h3>Lembaga Hukum</h3>
                <p>
                  Pusat Laboratorium Forensik Polri beroperasi di bawah payung
                  hukum yang jelas dan memiliki kewenangan untuk melakukan
                  pemeriksaan forensik digital sesuai dengan peraturan perundang-undangan
                  yang berlaku, termasuk KEP/1348/XII/2017, Perpol No. 14 Tahun 2018,
                  Perkap No. 10 Tahun 2009, dan Perkaba No. 1 Tahun 2022.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="about-footer">
        <div className="container">
          <div className="footer-grid">
            {/* Lokasi Kami - Combined Card */}
            <div className="footer-column location-card">
              <h3>Lokasi Kami</h3>
              <div className="map-container">
                <iframe
                  title="Lokasi Puslabfor"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3960.089632091993!2d110.44386567475776!3d-6.998725793002451!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e708d0060c17e31%3A0x1c0f86408c184b40!2sGedung%20Wira%20Rupa%20Jati%20Semarang!5e0!3m2!1sen!2sid!4v1760413419808!5m2!1sen!2sid"
                  allowFullScreen
                  loading="lazy"
                ></iframe>
              </div>
              <p className="footer-address">
                <strong>Alamat:</strong> Jl. Gajah Mada No. 67, Kec. Gayamsari,
                Kota Semarang, Jawa Tengah 50241
              </p>
            </div>

            {/* Social Media */}
            <div className="footer-column">
              <h3>Social Media</h3>
              <div className="footer-social">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-link"
                >
                  <img src={instagramLogo} alt="Instagram" />
                </a>
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-link"
                >
                  <img src={facebookLogo} alt="Facebook" />
                </a>
                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-link"
                >
                  <img src={linkedinLogo} alt="LinkedIn" />
                </a>
              </div>
            </div>

            {/* Contact */}
            <div className="footer-column">
              <h3>Contact</h3>
              <div className="contact-info">
                <div className="contact-item">
                  <strong>CUSTOMER CARE</strong>
                  <p>1231231</p>
                </div>
                <div className="contact-item">
                  <strong>WhatsApp:</strong>
                  <p>0812312312312 (Chat Only)</p>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <div className="footer-logo">
              <img src={puslabforLogo} alt="Puslabfor Logo" />
              <p>PusLabFor POLRI</p>
            </div>
            <p className="footer-copyright">
              © 2025 Puslabfor POLRI - Bidang Laboratorium Digital Forensik
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AboutVisiMisi;

