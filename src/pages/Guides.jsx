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

function getCategoryIcon(category) {
  const normalizedCategory = category.toLowerCase();
  if (normalizedCategory.includes("fruit")) return FaAppleAlt;
  if (normalizedCategory.includes("root")) return FaCarrot;
  if (normalizedCategory.includes("grain") || normalizedCategory.includes("legume")) return FaSeedling;
  return FaLeaf;
}

function PdfViewer({ url, title }) {
  const [useGoogle, setUseGoogle] = useState(false);

  if (!url) {
    return <p className="pdf-empty">No PDF available for this guide yet.</p>;
  }

  const src = useGoogle
    ? `https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(url)}`
    : `${url}#toolbar=1&view=FitH`;

  return (
    <div className="pdf-viewer">
      <div className="pdf-viewer-bar">
        <strong>PDF Guide</strong>
        <div className="pdf-viewer-links">
          <button type="button" onClick={() => setUseGoogle((v) => !v)}>
            {useGoogle ? "Use standard viewer" : "Not showing? Try alternate viewer"}
          </button>
          <a href={url} target="_blank" rel="noopener noreferrer">
            Open in new tab ↗
          </a>
        </div>
      </div>
      <iframe key={src} src={src} title={title} className="pdf-iframe" />
    </div>
  );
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
const [selectedCategory, setSelectedCategory] = useState("All Crops");  
const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const guidesPerPage = 4;

  useEffect(() => {
    async function loadGuides() {
      try {
        const snap = await getDocs(collection(db, "guide_data"));
        const data = snap.docs.map((d) => {
          const payload = d.data();
          return {
            id: d.id,
            ...payload,
            category: payload.category || "N/A",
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

const guideCategories = Array.from(
  new Set(guides.map((g) => g.category).filter((c) => c && c !== "N/A"))
).sort((a, b) => a.localeCompare(b));

const sidebarCategories = [
  { value: "All Crops", label: "All Crops", icon: FaLeaf },
  ...guideCategories.map((c) => ({
    value: c,
    label: c.split("/")[0].trim(),
    icon: getCategoryIcon(c),
  })),
];

const filteredGuides = guides.filter((guide) => {
  const normalizedSearch = search.trim().toLowerCase();
  const matchesSearch =
    !normalizedSearch ||
    guide.title?.toLowerCase().includes(normalizedSearch) ||
    guide.crop_type?.toLowerCase().includes(normalizedSearch);

  const matchesCategory =
    selectedCategory === "All Crops" || guide.category === selectedCategory;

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
  {sidebarCategories.map(({ value, label, icon: Icon }) => (
    <button
      key={value}
      className={`guides-category-button${selectedCategory === value ? " active" : ""}`}
      onClick={() => handleFilterChange(search, value)}
      aria-pressed={selectedCategory === value}
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </button>
  ))}
</nav>
          </aside>

          <main className="guides-main">
            <div className="guides-main-heading">
             <h2>
                {selectedCategory === "All Crops"
                  ? "Popular Crops"
                  : selectedCategory.split("/")[0].trim()}
              </h2>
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
       <div className="guides-modal" onClick={() => setSelectedGuide(null)}>
  <div className="guides-modal-content" onClick={(e) => e.stopPropagation()}>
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
   <PdfViewer
  key={selectedGuide.id}
  url={selectedGuide.pdfURL}
  title={`PDF Guide: ${selectedGuide.title}`}
/>
          
          </div>
        </div>
      )}

      </div>
    </>
  );
}