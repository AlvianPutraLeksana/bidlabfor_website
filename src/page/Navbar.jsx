import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import puslabforLogo from "../assets/PusLabFor.png";
import "./Dashboard.css";

const taglines = [
  "Digital Forensic",
  "Jawa Tengah",
  "POLDA Jateng",
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [currentTagline, setCurrentTagline] = useState(0);
  const [fade, setFade] = useState(true);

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

  const handleNavigateToAgenda = () => {
    navigate("/agenda-perkara");
    setDropdownOpen(false);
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

    window.addEventListener("scroll", handleScroll);
    document.addEventListener("click", handleClickOutside);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setCurrentTagline((prev) => (prev + 1) % taglines.length);
        setFade(true);
      }, 300); // Waktu fade-out
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <nav className={`navbar-astra ${scrolled ? "scrolled" : ""}`}>
      <div className="navbar-container">
        <div className="navbar-content">
          <div className="logo-section" onClick={() => navigate("/dashboard")}>
            <img src={puslabforLogo} alt="Logo" className="logo-img" />
            <div className="logo-text">
              <h2>PusLabFor POLRI</h2>
              <span
                className={"tagline-rotating" + (fade ? " fade-in" : " fade-out")}
                style={{ display: "block", minHeight: 20 }}
              >
                {taglines[currentTagline]}
              </span>
            </div>
          </div>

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
            <li>
              <button className="btn-logout" onClick={handleLogout}>
                Logout
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
