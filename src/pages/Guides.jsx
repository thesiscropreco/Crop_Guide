import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaAppleAlt,
  FaCarrot,
  FaChevronRight,
  FaFlask,
  FaLeaf,
  FaLightbulb,
  FaSeedling,
  FaSearch,
  FaThermometerHalf,
  FaTint,
} from "react-icons/fa";

import GuidesNavbar from "../components/Navbar.jsx";
import "../css/Guides.css";
import { NotificationBell } from "../components/NotificationBell.jsx";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase.js";
import UserNavbar from "../components/UserNavbar.jsx";
import FarmBG from "../images/FarmBG.png";

function normalizeCategory(category) {
  const normalizedCategory = String(category || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

  if (normalizedCategory.includes("vegetable")) return "vegetables";
  if (normalizedCategory.includes("fruit")) return "fruits";
  if (normalizedCategory.includes("grain")) return "grains";
  if (normalizedCategory.includes("legume")) return "legumes";
  if (normalizedCategory.includes("root")) return "root crops";
  if (normalizedCategory.includes("herb")) return "herbs";

  const categoryAliases = {
    vegetable: "vegetables",
    vegetables: "vegetables",
    fruit: "fruits",
    fruits: "fruits",
    grain: "grains",
    grains: "grains",
    legume: "legumes",
    legumes: "legumes",
    herb: "herbs",
    herbs: "herbs",
    "root crop": "root crops",
    "root crops": "root crops",
  };

  return categoryAliases[normalizedCategory] || normalizedCategory;
}

function normalizeCropName(name) {
  return String(name || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function Guides() {
  const navigate = useNavigate();

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) {
      navigate("/", { replace: true });
      return;
    }
  }, [navigate]);

  const [guides, setGuides] = useState([]);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Vegetables");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const guidesPerPage = 4;

  useEffect(() => {
    async function loadGuides() {
      try {
        const [guidesSnapshot, cropNamesSnapshot] = await Promise.all([
          getDocs(collection(db, "guide_data")),
          getDocs(collection(db, "crop_name")),
        ]);
        const cropCategories = new Map(
          cropNamesSnapshot.docs.map((document) => {
            const crop = document.data();
            return [
              normalizeCropName(crop.crop_name),
              normalizeCategory(crop.crop_type_name),
            ];
          })
        );
        const data = guidesSnapshot.docs.map((document) => {
          const payload = document.data();
          const categoryFields = [
            payload.category,
            payload.crop_category,
            payload.cropCategory,
            payload.crop_type_name,
            payload.cropType,
            payload.crop_type,
          ];
          const category = categoryFields
            .map(normalizeCategory)
            .find((value) =>
              ["vegetables", "fruits", "grains", "legumes", "root crops", "herbs"].includes(value)
            );
          const cropCategory =
            cropCategories.get(normalizeCropName(payload.title)) ||
            cropCategories.get(normalizeCropName(payload.crop_type));

          return {
            id: document.id,
            ...payload,
            category: category || cropCategory || payload.category || "N/A",
          };
        });
        setGuides(data);
        setLoadError("");
      } catch (error) {
        console.error("loadGuides:", error);
        setLoadError("Crop guides could not be loaded. Please try again later.");
      } finally {
        setLoading(false);
      }
    }
    loadGuides();
  }, []);

  const preferredCategories = [
    { label: "All Crops", icon: FaLeaf },
    { label: "Vegetables", icon: FaLeaf },
    { label: "Fruits", icon: FaAppleAlt },
    { label: "Grains", icon: FaSeedling },
    { label: "Legumes", icon: FaSeedling },
    { label: "Root Crops", icon: FaCarrot },
    { label: "Herbs", icon: FaLeaf },
  ];

  const filteredGuides = guides.filter((guide) => {
    const normalizedSearch = search.trim().toLowerCase();
    const matchesSearch =
      !normalizedSearch ||
      guide.title?.toLowerCase().includes(normalizedSearch) ||
      guide.crop_type?.toLowerCase().includes(normalizedSearch);

    const matchesCategory =
      selectedCategory === "All Crops" ||
      normalizeCategory(guide.category) === normalizeCategory(selectedCategory);

    return matchesSearch && matchesCategory;
  });

  const totalPages = Math.ceil(filteredGuides.length / guidesPerPage);
  const indexOfLastGuide = currentPage * guidesPerPage;
  const indexOfFirstGuide = indexOfLastGuide - guidesPerPage;
  const currentGuides = filteredGuides.slice(indexOfFirstGuide, indexOfLastGuide);

  const handleFilterChange = (newSearch = search, newCategory = selectedCategory) => {
    setSearch(newSearch);
    setSelectedCategory(newCategory);
    setCurrentPage(1);
  };

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  return (
    <>
      <div className="guides-container">
        <GuidesNavbar />

        <div className="guides-content">
          {/* Header Section */}
        <div className="guides-header">
          <div className="guides-header-copy">
            <h1 className="guides-page-title">Crop Guide</h1>
            <p>Track your farm’s data, growth, and harvest history in one place.</p>
          </div>
          <div className="guides-header-actions">
            <NotificationBell />
            <UserNavbar />
          </div>
        </div>

        <div className="guides-layout">
          <label className="guides-search">
            <FaSearch aria-hidden="true" />
            <span className="visually-hidden">Search for a crop</span>
            <input
              type="search"
              placeholder="Select for crop..."
              value={search}
              onChange={(event) => handleFilterChange(event.target.value, selectedCategory)}
            />
          </label>
          <aside className="guides-sidebar" aria-label="Crop guide filters">
            <nav className="guides-category-list" aria-label="Crop categories">
              {preferredCategories.map(({ label, icon }) => (
                <button
                  key={label}
                  className={`guides-category-button${selectedCategory === label ? " active" : ""}`}
                  onClick={() => handleFilterChange(search, label)}
                  aria-pressed={selectedCategory === label}
                >
                  {React.createElement(icon, { "aria-hidden": true })}
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </aside>

          <main className="guides-main">
            <div className="guides-main-heading">
              <h2>{selectedCategory === "All Crops" ? "Popular Crops" : selectedCategory}</h2>
              <span>{filteredGuides.length} guide{filteredGuides.length !== 1 ? "s" : ""}</span>
            </div>

            {loadError ? (
              <div className="no-guides-found" role="alert">{loadError}</div>
            ) : loading ? (
              <p className="guides-loading" role="status">Loading crop guides...</p>
            ) : (
              <>
                <div className="guides-cards-list">
                  {currentGuides.length > 0 ? (
                    currentGuides.map((guide, index) => (
                      <article
                        key={guide.id}
                        className="guides-card-wrapper"
                        onClick={() => setSelectedGuide(guide)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedGuide(guide);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Open ${guide.title} crop guide`}
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <div className="guide-card-container">
                          <img
                            src={guide.imgURL || FarmBG}
                            alt={guide.title || "Crop"}
                            className="crop-image"
                            onError={(event) => {
                              event.currentTarget.src = FarmBG;
                            }}
                          />
                          <div className="guide-card-body">
                            <h3 className="crop-name">{guide.title}</h3>
                            <p className="guide-description">
                              {guide.description || guide.crop_type || "Open this guide to learn more about growing this crop."}
                            </p>
                            <div className="guide-crop-details">
                              {guide.temperature && (
                                <span><FaThermometerHalf aria-hidden="true" />Temperature {guide.temperature}</span>
                              )}
                              {guide.humidity && (
                                <span><FaTint aria-hidden="true" />Humidity {guide.humidity}</span>
                              )}
                              {(guide.soil_ph || guide.ph) && (
                                <span><FaFlask aria-hidden="true" />Soil pH {guide.soil_ph || guide.ph}</span>
                              )}
                            </div>
                            <span className="guide-view-button">
                              View Guide <FaChevronRight aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="no-guides-found">
                      <h3>No crops found</h3>
                      <p>No guides match your current search and category.</p>
                      <button
                        className="reset-filters-btn"
                        onClick={() => handleFilterChange("", "All Crops")}
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                </div>

                {filteredGuides.length > guidesPerPage && (
                  <div className="pagination" aria-label="Crop guide pages">
                    <button
                      className="pagination-btn"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <div className="pagination-numbers">
                      {Array.from({ length: totalPages }, (_, i) => (
                        <button
                          key={i + 1}
                          className={`pagination-number${currentPage === i + 1 ? " active" : ""}`}
                          onClick={() => handlePageChange(i + 1)}
                          aria-current={currentPage === i + 1 ? "page" : undefined}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                    <button
                      className="pagination-btn"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}

            <aside className="guides-quick-tip">
              <span className="quick-tip-icon"><FaLightbulb aria-hidden="true" /></span>
              <div>
                <h2>Quick Tip</h2>
                <p>Plan ahead for healthier crops. Check each crop’s guide for planting and care requirements before you start.</p>
              </div>
            </aside>
          </main>
        </div>
      </div>

      {selectedGuide && (
        <div className="guides-modal">
          <div className="guides-modal-content">
            <button
              className="guides-close-button"
              onClick={() => setSelectedGuide(null)}
            >
              ×
            </button>

            <div className="modal-header">
              <div className="modal-title-section">
                <h3>{selectedGuide.title}</h3>
                <div className="modal-badges">
                  <span className={`category-badge large ${selectedGuide.category?.toLowerCase() || 'unknown'}`}>
                    {selectedGuide.category}
                  </span>
                </div>
              </div>
            
            </div>

            <div className="modal-details">
              <p>
                <strong>Category:</strong> 
                <span className={`category-badge inline ${selectedGuide.category?.toLowerCase() || 'unknown'}`}>
                  {selectedGuide.category}
                </span>
              </p>
              <p>
                <strong>Crop Type:</strong> {selectedGuide.crop_type}
              </p>
              <p>
                <strong>Description:</strong> {selectedGuide.description}
              </p>
              <p>
                <strong>Date Created:</strong>{" "}
                {selectedGuide.createdAt?.toDate
                  ? selectedGuide.createdAt.toDate().toLocaleDateString()
                  : new Date(selectedGuide.createdAt).toLocaleDateString()}
              </p>
            </div>
    <div className="pdf-actions" style={{backgroundColor:'transparent'}}>
                <a
                  href={selectedGuide.pdfURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pdf-download-btn"
                >
                  📄 Open PDF in New Tab
                </a>
              
              </div>
            <div className="modal-pdf-container">
              {/* Primary PDF Display using iframe for better compatibility */}
              <iframe
                src={selectedGuide.pdfURL}
                width="100%"
                height="600"
                title={`PDF Guide: ${selectedGuide.title}`}
                className="pdf-iframe"
              >
                {/* Fallback for browsers that don't support iframe PDF viewing */}
                <div className="pdf-fallback-content">
                  <h4>📄 PDF Viewer Not Supported</h4>
                  <p>Your browser doesn't support inline PDF viewing.</p>
                </div>
              </iframe>
              
              {/* Universal fallback button - always visible */}
          
            </div>
          </div>
        </div>
      )}

      </div>
    </>
  );
}