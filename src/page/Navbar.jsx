import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import puslabforLogo from "../assets/PusLabFor.png";
import "./Dashboard.css";
import "./Navbar.css";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
    if (!mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  };

  const toggleMobileDropdown = () => {
    setMobileDropdownOpen(!mobileDropdownOpen);
  };

  const handleNavigateToData = () => {
    navigate("/data");
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    setMobileDropdownOpen(false);
    document.body.style.overflow = "";
  };

  const handleNavigateToAgenda = () => {
    navigate("/agenda-perkara");
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    setMobileDropdownOpen(false);
    document.body.style.overflow = "";
  };

  const handleNavigateToDashboard = () => {
    navigate("/dashboard");
    setMobileMenuOpen(false);
    setMobileDropdownOpen(false);
    document.body.style.overflow = "";
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    const handleClickOutside = (event) => {
      if (!event.target.closest(".nav-dropdown")) {
        setDropdownOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 768 && mobileMenuOpen) {
        setMobileMenuOpen(false);
        document.body.style.overflow = "";
      }
    };

    window.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleResize);
    document.addEventListener("click", handleClickOutside);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("click", handleClickOutside);
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <nav className={`navbar-astra ${scrolled ? "scrolled" : ""}`}>
        <div className="navbar-container">
          <div className="navbar-content">
            <div className="logo-section" onClick={() => navigate("/dashboard")}>
              <img src={puslabforLogo} alt="Logo" className="logo-img" />
              <div className="logo-text">
                <h2>BidLabfor Polda Jateng</h2>
                <p>Digital Forensik Jawa Tengah</p>
              </div>
            </div>

            {/* Desktop Menu */}
            <ul className="nav-menu">
              <li>
                <button
                  className={`nav-link ${
                    location.pathname === "/dashboard" ? "active" : ""
                  }`}
                  onClick={() => navigate("/dashboard")}
                >
                  Beranda
                </button>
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
                      Data Statistik
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={handleNavigateToAgenda}
                    >
                      <span className="dropdown-icon">📋</span>
                      Agenda Perkara
                    </button>
                  </div>
                )}
              </li>
            </ul>

            {/* Burger Menu Button */}
            <button
              className={`burger-menu-btn ${mobileMenuOpen ? "active" : ""}`}
              onClick={toggleMobileMenu}
              aria-label="Toggle menu"
            >
              <span className="burger-line"></span>
              <span className="burger-line"></span>
              <span className="burger-line"></span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div
        className={`mobile-menu-overlay ${mobileMenuOpen ? "active" : ""}`}
        onClick={toggleMobileMenu}
      ></div>

      {/* Mobile Menu Sidebar */}
      <div className={`mobile-menu ${mobileMenuOpen ? "active" : ""}`}>
        <div className="mobile-menu-header">
          <div className="mobile-logo-section" onClick={handleNavigateToDashboard}>
            <img src={puslabforLogo} alt="Logo" className="mobile-logo-img" />
            <div className="mobile-logo-text">
              <h2>BidLabfor Polda Jateng</h2>
              <p>Digital Forensik Jawa Tengah</p>
            </div>
          </div>
          <button
            className="mobile-menu-close"
            onClick={toggleMobileMenu}
            aria-label="Close menu"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <ul className="mobile-nav-menu">
          <li>
            <button
              className={`mobile-nav-link ${
                location.pathname === "/dashboard" ? "active" : ""
              }`}
              onClick={handleNavigateToDashboard}
            >
              <span className="mobile-nav-icon">🏠</span>
              <span>Beranda</span>
            </button>
          </li>
          <li>
            <button
              className="mobile-nav-link"
              onClick={toggleMobileDropdown}
            >
              <span className="mobile-nav-icon">ℹ️</span>
              <span>Informasi</span>
              <svg
                className={`dropdown-icon ${mobileDropdownOpen ? "open" : ""}`}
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
            {mobileDropdownOpen && (
              <div className="mobile-dropdown-container">
                <button
                  className="mobile-nav-link"
                  onClick={handleNavigateToData}
                >
                  <span className="mobile-nav-icon">📊</span>
                  <span>Data Statistik</span>
                </button>
                <button
                  className="mobile-nav-link"
                  onClick={handleNavigateToAgenda}
                >
                  <span className="mobile-nav-icon">📋</span>
                  <span>Agenda Perkara</span>
                </button>
              </div>
            )}
          </li>
        </ul>
      </div>
    </>
  );
};

export default Navbar;
