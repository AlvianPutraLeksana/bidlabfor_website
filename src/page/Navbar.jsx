import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import puslabforLogo from "../assets/PusLabFor.png";
import "./Dashboard.css";
import "./Navbar.css";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleDropdown = () => {
    setDropdownOpen((prev) => !prev);
  };

  const handleNavigateToDashboard = () => {
    navigate("/dashboard");
    setDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleNavigateToData = () => {
    navigate("/data");
    setDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleNavigateToAgenda = () => {
    navigate("/agenda-perkara");
    setDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    const handleClickOutside = (event) => {
      if (!event.target.closest(".navbar-astra")) {
        setDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    document.addEventListener("click", handleClickOutside);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  return (
    <nav className={`navbar-astra ${scrolled ? "scrolled" : ""}`}>
      <div className="navbar-container">
        <div className="navbar-content">
          <div className="logo-section" onClick={handleNavigateToDashboard}>
            <img src={puslabforLogo} alt="Logo" className="logo-img" />
            <div className="logo-text">
              <h2>BidLabfor Polda Jateng</h2>
              <p>Digital Forensik Jawa Tengah</p>
            </div>
          </div>

          <button
            className={`nav-toggle ${isMobileMenuOpen ? "open" : ""}`}
            type="button"
            aria-label="Toggle navigation"
            onClick={toggleMobileMenu}
          >
            <span />
            <span />
            <span />
          </button>

          <ul className={`nav-menu ${isMobileMenuOpen ? "open" : ""}`}>
            <li>
              <button
                className={`nav-link ${
                  location.pathname === "/dashboard" ? "active" : ""
                }`}
                onClick={handleNavigateToDashboard}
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
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
