import React, { useState, useEffect } from "react";
import "./Dashboard.css";
import puslabforLogo from "../assets/PusLabFor.png";
import gambar1 from "../assets/Gambar 1.png";
import gambar2 from "../assets/Gambar 2.png";
import gambar3 from "../assets/Gambar 3.png";
import gambar4 from "../assets/Gambar 4.png";
import gambar5 from "../assets/Gambar 5.png";
import facebookLogo from "../assets/facebook.png";
import instagramLogo from "../assets/instagram.png";
import linkedinLogo from "../assets/linkedin.png";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hoveredService, setHoveredService] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const handleNavigateToData = () => {
    navigate("/data");
    setDropdownOpen(false);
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

    // Auto-rotate testimonials
    const testimonialInterval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % 3);
    }, 5000);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClickOutside);
      observer.disconnect();
      clearInterval(testimonialInterval);
    };
  }, []);

  const dasarHukumData = [
    "KEP/1348/XII/2017",
    "Perpol No. 14 Tahun 2018",
    "Perkap No. 10 Tahun 2009",
    "Perkaba No. 1 Tahun 2022",
  ];

  const pemeriksaanLabfor = [
    "Dokumen dan barang bukti palsu (DOKUPALFOR)",
    "Bahaya kimia dan biologi forensik (KIMBAFOR)",
    "Balistik dan metalurgi (BALMETFOR)",
    "Narkotika dan obat-obatan terlarang (NARKOBAFOR)",
    "Fisika dan komputer forensik (FISKOMFOR)",
  ];

  const services = [
    {
      id: "hukum",
      icon: "⚖️",
      title: "Dasar Hukum",
      description: "Landasan regulasi forensik",
      color: "blue",
    },
    {
      id: "tugas",
      icon: "💼",
      title: "Tugas",
      description: "Pelaksanaan forensik digital",
      color: "indigo",
    },
    {
      id: "fungsi",
      icon: "🎯",
      title: "Fungsi",
      description: "Analisis & investigasi",
      color: "purple",
    },
    {
      id: "peran",
      icon: "👥",
      title: "Peran",
      description: "Mendukung penegakan hukum",
      color: "violet",
    },
  ];

  const tugasData = [
    "Melaksanakan pemeriksaan laboratorium forensik terhadap barang bukti",
    "Memberikan keterangan ahli di pengadilan",
    "Melakukan penelitian dan pengembangan di bidang forensik",
    "Memberikan pelatihan dan pendidikan forensik",
    "Melakukan kerjasama dengan institusi dalam dan luar negeri",
  ];

  const fungsiData = [
    "Pelaksanaan pemeriksaan laboratorium forensik",
    "Pengelolaan barang bukti dan chain of custody",
    "Penyusunan laporan hasil pemeriksaan forensik",
    "Pengembangan metode dan teknik pemeriksaan forensik",
    "Kalibrasi dan pemeliharaan peralatan laboratorium",
  ];

  const peranData = [
    "Mendukung proses penyidikan dengan bukti ilmiah",
    "Memberikan kepastian hukum melalui analisis forensik",
    "Meningkatkan kualitas penegakan hukum di Indonesia",
    "Menjadi rujukan nasional dalam bidang forensik",
    "Berkontribusi dalam pengungkapan kasus-kasus kriminal",
  ];

  const statistics = [
    { value: "15+", label: "Tahun Pengalaman", icon: "📅" },
    { value: "10K+", label: "Kasus Ditangani", icon: "📊" },
    { value: "50+", label: "Tenaga Ahli", icon: "👨‍🔬" },
    { value: "99%", label: "Tingkat Akurasi", icon: "✅" },
  ];

  const testimonials = [
    {
      name: "Dr. Ahmad Suryanto",
      role: "Kepala Divisi Digital Forensik",
      text: "Teknologi dan metode yang digunakan sangat profesional dan akurat dalam setiap penanganan kasus.",
    },
    {
      name: "Komisaris Besar Retno W.",
      role: "Direktur Reserse Kriminal",
      text: "Dukungan dari Puslabfor sangat membantu dalam mengungkap berbagai kasus kejahatan digital.",
    },
    {
      name: "Prof. Bambang Hartono",
      role: "Ahli Forensik Digital",
      text: "Standar internasional dan integritas tinggi menjadi keunggulan utama laboratorium ini.",
    },
  ];

  return (
    <div className="dashboard-wrapper">
      {/* Cursor Follower */}
      <div
        className="cursor-follower"
        style={{
          left: `${mousePosition.x}px`,
          top: `${mousePosition.y}px`,
        }}
      />

      {/* Floating Particles Background */}
      <div className="floating-shapes">
        {[...Array(15)].map((_, i) => (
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
                <button className="nav-link active">Beranda</button>
              </li>
              <li className="nav-dropdown">
                <button className="nav-link" onClick={toggleDropdown}>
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
                      onClick={handleNavigateToData}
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
      <section className="hero-astra">
        <div className="hero-overlay">
          <div className="gradient-orb orb-1"></div>
          <div className="gradient-orb orb-2"></div>
          <div className="gradient-orb orb-3"></div>
          <div className="particles">
            {[...Array(30)].map((_, i) => (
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
            <div className="hero-badge animate-badge">
              Laboratorium Forensik Digital Terpercaya
            </div>

            <h1 className="hero-title">
              <span className="title-word" style={{ animationDelay: "0.1s" }}>
                Mendukung
              </span>{" "}
              <span className="title-word" style={{ animationDelay: "0.2s" }}>
                Penegakan
              </span>{" "}
              <span className="title-word" style={{ animationDelay: "0.3s" }}>
                Hukum
              </span>
              <br />
              <span className="title-word" style={{ animationDelay: "0.4s" }}>
                dengan
              </span>{" "}
              <span
                className="title-word highlight"
                style={{ animationDelay: "0.5s" }}
              >
                Teknologi Forensik
              </span>{" "}
              <span className="title-word" style={{ animationDelay: "0.6s" }}>
                Modern
              </span>
            </h1>

            <p className="hero-description">
              Pusat Laboratorium Forensik Polri memberikan dukungan ilmiah dalam
              penegakan hukum dengan profesionalisme tinggi, teknologi terkini,
              dan integritas penuh.
            </p>

            <div className="hero-actions">
              <button
                className="btn-primary btn-shine"
                onClick={() => navigate("/data")}
              >
                <span>Mulai Eksplorasi</span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    d="M7 10l5 5 5-5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    transform="rotate(-90 10 10)"
                  />
                </svg>
              </button>
              <button className="btn-secondary btn-glass">
                <span>Pelajari Lebih Lanjut</span>
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Bar */}
        <div className="stats-bar">
          <div className="stats-container">
            {statistics.map((stat, index) => (
              <div
                key={index}
                className="stat-item"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="stat-icon-wrapper">
                  <span className="stat-icon">{stat.icon}</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stat.value}</div>
                  <div className="stat-label">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== MAIN CONTENT ===== */}
      <main className="main-content">
        {/* Services Section */}
        <section className="services-section animate-on-scroll">
          <div className="section-header">
            <h2 className="section-title">Pusat Laboratorium Forensik</h2>
            <p className="section-description">
              Puslabfor menyediakan berbagai layanan forensik dengan standar
              internasional untuk mendukung penegakan hukum
            </p>
          </div>

          <div className="services-grid">
            {services.map((service, index) => (
              <div
                key={service.id}
                className={`service-card service-${service.color}`}
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => setHoveredService(service.id)}
              >
                <div className="service-glow"></div>
                <div className="service-icon-box">
                  <div className="service-icon">{service.icon}</div>
                </div>
                <h3 className="service-title">{service.title}</h3>
                <p className="service-description">{service.description}</p>
                <div className="service-arrow">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 12h14m-7-7l7 7-7 7"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            ))}
          </div>

          {/* Popup Modal */}
          {hoveredService && (
            <div
              className="service-popup-overlay"
              onClick={() => setHoveredService(null)}
            >
              <div
                className="service-popup"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="popup-close"
                  onClick={() => setHoveredService(null)}
                >
                  ×
                </button>

                {hoveredService === "hukum" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">⚖️</div>
                      <h3>Dasar Hukum</h3>
                    </div>

                    <div className="popup-body">
                      <div className="popup-section">
                        <ol className="popup-list-numbered">
                          {dasarHukumData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="popup-section highlight">
                        <div className="highlight-box">
                          <strong>LABFOR</strong> (Laboratorium Forensik)
                          berperan sebagai pelaksana utama Puslabfor dalam
                          lingkup kawenangan wilayah
                        </div>
                      </div>

                      <div className="popup-section">
                        <h4>Pemeriksaan Laboratorium Forensik terhadap:</h4>
                        <ul className="popup-list">
                          {pemeriksaanLabfor.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="popup-section">
                        <p className="popup-text">
                          Menjadi pendukung teknis ilmiah dalam penyidikan
                          melalui analisis forensik, serta memberikan kontribusi
                          dalam pelatihan dan peningkatan kapasitas penegakan
                          hukum.
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {hoveredService === "tugas" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">💼</div>
                      <h3>Tugas</h3>
                    </div>

                    <div className="popup-body">
                      <div className="popup-section">
                        <h4>Tugas Pokok Puslabfor:</h4>
                        <ul className="popup-list">
                          {tugasData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="popup-section highlight">
                        <div className="highlight-box">
                          Puslabfor bertugas melaksanakan pemeriksaan
                          laboratorium forensik untuk mendukung proses penegakan
                          hukum dengan metode ilmiah dan standar internasional.
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {hoveredService === "fungsi" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">🎯</div>
                      <h3>Fungsi</h3>
                    </div>

                    <div className="popup-body">
                      <div className="popup-section">
                        <h4>Fungsi Utama Puslabfor:</h4>
                        <ul className="popup-list">
                          {fungsiData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="popup-section highlight">
                        <div className="highlight-box">
                          Fungsi utama adalah memastikan integritas barang bukti
                          dan menghasilkan laporan forensik yang akurat untuk
                          mendukung proses peradilan.
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {hoveredService === "peran" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">👥</div>
                      <h3>Peran</h3>
                    </div>

                    <div className="popup-body">
                      <div className="popup-section">
                        <h4>Peran Strategis Puslabfor:</h4>
                        <ul className="popup-list">
                          {peranData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="popup-section highlight">
                        <div className="highlight-box">
                          Puslabfor memiliki peran strategis sebagai institusi
                          pendukung penegakan hukum melalui bukti ilmiah yang
                          dapat dipertanggungjawabkan di pengadilan.
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* About Section */}
        <section className="about-section animate-on-scroll">
          <div className="about-grid">
            <div className="about-content">
              <h2 className="section-title">Layanan Forensik Digital</h2>
              <p className="about-text">
                Kegiatan <strong>Pusat Laboratorium Forensik</strong> mencakup
                penyimpanan, pengamanan, dan analisis terhadap berbagai jenis
                barang bukti elektronik yang berkaitan dengan tindak pidana.
              </p>
              <p className="about-text">
                Barang bukti tersebut dapat berupa perangkat seperti{" "}
                <strong>komputer, laptop, server, mobile phone, tablet</strong>,
                serta media penyimpanan seperti
                <strong> harddisk, flashdisk, memory card, dan SIM card</strong>
                .
              </p>
              <p className="about-text">
                Selain itu, alat perekam seperti{" "}
                <strong>DVR/NVR, video dan audio recorder</strong>
                juga termasuk dalam kategori barang bukti elektronik yang harus
                ditangani secara forensik untuk menjaga integritas data dan
                mendukung proses pembuktian hukum.
              </p>
              <a
                href="https://www.polri.go.id"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-link"
              >
                Pelajari Lebih Lanjut
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    d="M7 10l5 5 5-5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    transform="rotate(-90 10 10)"
                  />
                </svg>
              </a>
            </div>

            <div className="about-images">
              <div className="image-main">
                <img src={gambar2} alt="Lab Forensik" />
                <div className="image-badge">Laboratorium Digital</div>
              </div>
              <div className="image-grid-small">
                {[gambar5, gambar3, gambar1, gambar4].map((img, i) => (
                  <div key={i} className="image-small">
                    <img src={img} alt={`Forensik ${i + 1}`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="testimonials-section animate-on-scroll">
          <div className="section-header center">
            <h2 className="section-title">Apa Kata Mereka</h2>
            <p className="section-description">
              Kepercayaan dan kepuasan para profesional adalah bukti dedikasi
              kami
            </p>
          </div>

          <div className="testimonials-wrapper">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className={`testimonial-card ${
                  index === activeTestimonial ? "active" : ""
                }`}
              >
                <div className="testimonial-quote">"</div>
                <p className="testimonial-text">{testimonial.text}</p>
                <div className="testimonial-author">
                  <div className="author-avatar">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div className="author-info">
                    <h4>{testimonial.name}</h4>
                    <p>{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="testimonial-dots">
            {testimonials.map((_, index) => (
              <button
                key={index}
                className={`dot ${index === activeTestimonial ? "active" : ""}`}
                onClick={() => setActiveTestimonial(index)}
              />
            ))}
          </div>
        </section>

        {/* Contact Section */}
        <section className="contact-section animate-on-scroll">
          <div className="contact-grid">
            <div className="contact-card">
              <div className="contact-icon">📍</div>
              <h3>Lokasi Kami</h3>
              <div className="map-wrapper">
                <iframe
                  title="Lokasi"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3960.089632091993!2d110.44386567475776!3d-6.998725793002451!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e708d0060c17e31%3A0x1c0f86408c184b40!2sGedung%20Wira%20Rupa%20Jati%20Semarang!5e0!3m2!1sen!2sid!4v1760413419808!5m2!1sen!2sid"
                  allowFullScreen
                  loading="lazy"
                ></iframe>
              </div>
              <p className="contact-address">
                <strong>Gedung Wira Rupa Jati</strong>
                <br />
                Semarang, Jawa Tengah
              </p>
            </div>

            <div className="contact-card">
              <div className="contact-icon">☎️</div>
              <h3>Hubungi Kami</h3>
              <div className="contact-list">
                {[
                  { icon: "📧", text: "info@puslabfor.polri.go.id" },
                  { icon: "📞", text: "(024) 123-4567" },
                  { icon: "📱", text: "+62 812-3456-7890" },
                  { icon: "🕒", text: "Senin - Jumat, 08:00 - 16:00" },
                ].map((item, i) => (
                  <div key={i} className="contact-item">
                    <span>{item.icon}</span>
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="contact-card">
              <div className="contact-icon">🌐</div>
              <h3>Sosial Media</h3>
              <div className="social-grid">
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                >
                  <img src={facebookLogo} alt="Facebook" />
                </a>
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                >
                  <img src={instagramLogo} alt="Instagram" />
                </a>
                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                >
                  <img src={linkedinLogo} alt="LinkedIn" />
                </a>
                <a
                  href="https://www.twitter.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                >
                  <span className="social-emoji">🐦</span>
                </a>
              </div>
            </div>
          </div>
        </section>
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

export default Dashboard;
