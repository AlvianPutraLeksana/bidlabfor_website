import React, { useState, useEffect } from "react";
import "./Dashboard.css";
import Navbar from "./Navbar";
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
  const [hoveredService, setHoveredService] = useState(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);

  const forensicImages = [gambar1, gambar2, gambar3, gambar4, gambar5];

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

    const testimonialInterval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % 3);
    }, 5000);

    const slideInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % forensicImages.length);
    }, 3000);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      observer.disconnect();
      clearInterval(testimonialInterval);
      clearInterval(slideInterval);
    };
  }, [forensicImages.length]);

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
      id: "filosofi",
      icon: "💡",
      title: "Filosofi",
      description: "Nilai-nilai dasar organisasi",
      color: "indigo",
    },
    {
      id: "visi",
      icon: "🎯",
      title: "Visi",
      description: "Tujuan dan cita-cita",
      color: "purple",
    },
    {
      id: "misi",
      icon: "🚀",
      title: "Misi",
      description: "Komitmen dan dedikasi",
      color: "violet",
    },
  ];

  const filosofiData = [
    "Integritas tinggi dalam setiap pemeriksaan forensik digital",
    "Profesionalisme dalam memberikan layanan terbaik",
    "Akurasi dan keakuratan dalam setiap analisis",
    "Inovasi berkelanjutan dalam teknologi forensik digital",
  ];

  const visiData = [
    "Menjadi pusat laboratorium forensik digital terdepan di Indonesia",
    "Mendukung penegakan hukum melalui bukti digital yang akurat",
    "Memberikan pelayanan forensik digital dengan standar internasional",
    "Mengembangkan teknologi dan metodologi forensik digital terkini",
  ];

  const misiData = [
    "Melaksanakan pemeriksaan laboratorium forensik terhadap barang bukti digital dengan profesionalisme tinggi",
    "Memberikan keterangan ahli di pengadilan yang objektif dan dapat dipertanggungjawabkan",
    "Melakukan penelitian dan pengembangan di bidang forensik digital",
    "Memberikan pelatihan dan pendidikan forensik digital kepada personel dan mitra kerja",
    "Melakukan kerjasama dengan institusi dalam dan luar negeri untuk pengembangan ilmu forensik digital",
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
      text: "Dukungan dari BidLabfor Polda Jateng sangat membantu dalam mengungkap berbagai kasus kejahatan digital.",
    },
    {
      name: "Prof. Bambang Hartono",
      role: "Ahli Forensik Digital",
      text: "Standar internasional dan integritas tinggi menjadi keunggulan utama laboratorium ini.",
    },
  ];

  return (
    <div className="dashboard-wrapper">
      <div
        className="cursor-follower"
        style={{
          left: `${mousePosition.x}px`,
          top: `${mousePosition.y}px`,
        }}
      />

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

      <Navbar />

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
              <span className="title-word highlight">Teknologi Forensic</span>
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
              {/* <button
                className="btn-secondary btn-glass"
                onClick={() => navigate("/about-visi-misi")}
              >
                <span>Pelajari Lebih Lanjut</span>
              </button> */}
            </div>
          </div>

          <div className="hero-visual">
            <div className="forensic-image-container">
              {/* Background Pattern - Grid Lines */}
              <div className="grid-pattern-background">
                <div className="grid-lines-horizontal">
                  {[...Array(8)].map((_, i) => (
                    <div key={`h-${i}`} className="grid-line-h" style={{ top: `${(i + 1) * 12.5}%` }}></div>
                  ))}
                </div>
                <div className="grid-lines-vertical">
                  {[...Array(8)].map((_, i) => (
                    <div key={`v-${i}`} className="grid-line-v" style={{ left: `${(i + 1) * 12.5}%` }}></div>
                  ))}
                </div>
              </div>

              {/* Floating Icons - In Front */}
              {/* <div className="forensic-icons">
                <div className="icon-float">🔬</div>
                <div className="icon-float">💻</div>
                <div className="icon-float">🔐</div>
                <div className="icon-float">📱</div>
              </div> */}

              {/* Main Image */}
              {/* <div className="forensic-image-wrapper">
                <div className="image-slideshow">
                  {forensicImages.map((img, index) => (
                    <img
                      key={index}
                      src={img}
                      alt={`Forensic ${index + 1}`}
                      className={`slide-image ${
                        index === currentSlide ? "active" : ""
                      }`}
                    />
                  ))}
                </div>
                <div className="image-overlay"></div>
              </div> */}
            </div>
          </div>
        </div>

        <div className="stats-bar">
          <div className="stats-container">
            {statistics.map((stat, index) => (
              <div key={index} className="stat-item">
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

      <main className="main-content">
        <section className="services-section animate-on-scroll">
          <div className="section-header">
            <h2 className="section-title">Tentang BidLabfor Polda Jateng</h2>
            <p className="section-description">
              Dasar hukum, filosofi, visi, dan misi yang menjadi landasan
              dalam memberikan layanan forensik digital dengan standar internasional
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
                          berperan sebagai pelaksana utama BidLabfor Polda
                          Jateng dalam lingkup kawenangan wilayah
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
                    </div>
                  </>
                )}

                {hoveredService === "filosofi" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">💡</div>
                      <h3>Filosofi</h3>
                    </div>
                    <div className="popup-body">
                      <div className="popup-section">
                        <h4>Filosofi BidLabfor Polda Jateng:</h4>
                        <ul className="popup-list">
                          {filosofiData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                )}

                {hoveredService === "visi" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">🎯</div>
                      <h3>Visi</h3>
                    </div>
                    <div className="popup-body">
                      <div className="popup-section">
                        <h4>Visi BidLabfor Polda Jateng:</h4>
                        <ul className="popup-list">
                          {visiData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                )}

                {hoveredService === "misi" && (
                  <>
                    <div className="popup-header">
                      <div className="popup-icon">🚀</div>
                      <h3>Misi</h3>
                    </div>
                    <div className="popup-body">
                      <div className="popup-section">
                        <h4>Misi BidLabfor Polda Jateng:</h4>
                        <ul className="popup-list">
                          {misiData.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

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
                juga termasuk dalam kategori barang bukti elektronik.
              </p>
              <button
                onClick={() => navigate("/about-visi-misi")}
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
              </button>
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
                  title="Facebook"
                >
                  <img src={facebookLogo} alt="Facebook" />
                </a>
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  title="Instagram"
                >
                  <img src={instagramLogo} alt="Instagram" />
                </a>
                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  title="LinkedIn"
                >
                  <img src={linkedinLogo} alt="LinkedIn" />
                </a>
                <a
                  href="https://www.twitter.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link social-link-twitter"
                  title="Twitter/X"
                >
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer-astra">
        <div className="footer-container">
          <div className="footer-content">
            <div className="footer-logo">
              <img src={puslabforLogo} alt="Logo" />
              <p>BidLabfor Polda Jateng</p>
            </div>
            <p className="footer-text">
              © 2025 BidLabfor Polda Jateng - Bidang Laboratorium Digital
              Forensik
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
