import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import GuidesNavbar from "../components/Navbar.jsx";
import GuidesCard from "../components/GuidesCard";
import "../css/Guides.css";
import { NotificationBell } from "../components/NotificationBell.jsx";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase.js";
import UserNavbar from "../components/UserNavbar.jsx";

export default function Guides() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) {
      navigate("/", { replace: true });
      return;
    }
    setUserId(uid);
  }, [navigate]);

  const [guides, setGuides] = useState([]);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  const [currentPage, setCurrentPage] = useState(1);
  const guidesPerPage = 5;

  useEffect(() => {
    async function loadGuides() {
      const snap = await getDocs(collection(db, "guide_data"));
      const data = snap.docs.map((d) => {
        const payload = d.data();
        return { 
          id: d.id, 
          ...payload,
          category: payload.category || "N/A" 
        };
      });
      setGuides(data);
    }
    loadGuides();
  }, []);

  const categories = ["All", ...new Set(guides.map(guide => guide.category).filter(cat => cat && cat !== "N/A"))];

  const filteredGuides = guides.filter((guide) => {
    const matchesSearch = 
      guide.title?.toLowerCase().includes(search.toLowerCase()) ||
      guide.crop_type?.toLowerCase().includes(search.toLowerCase());
    
    const matchesCategory = 
      selectedCategory === "All" || guide.category === selectedCategory;
    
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
            <div className="guides-header-content">
              <h2 className="guides-page-title">Guides and Techniques</h2>
              <div className="header-right">
                <NotificationBell />
                <UserNavbar />
              </div>
            </div>
          </div>
          
          {/* Enhanced Search and Filter Controls */}
          <div className="guides-controls">
            <input
              className="guides-search-bar"
              type="text"
              placeholder=" Search for guides and techniques..."
              value={search}
              onChange={(e) => handleFilterChange(e.target.value, selectedCategory)}
            />
            <select
              className="guides-category-filter"
              value={selectedCategory}
              onChange={(e) => handleFilterChange(search, e.target.value)}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === "All" ? " All Categories" : 
                   category === "vegetables" ? " Vegetables" :
                   category === "fruits" ? " Fruits" : 
                   ` ${category}`}
                </option>
              ))}
            </select>
          </div>

          {/* Results Summary */}
          <div className="guides-summary">
            <p>
               Showing {indexOfFirstGuide + 1}-{Math.min(indexOfLastGuide, filteredGuides.length)} of {filteredGuides.length} guide{filteredGuides.length !== 1 ? 's' : ''}
              {selectedCategory !== "All" && ` in ${selectedCategory}`}
              {search && ` matching "${search}"`}
            </p>
          </div>

          <div className="guides-cards-container">
            <div className="guides-cards-list">
              {currentGuides.length > 0 ? (
                currentGuides.map((guide, index) => (
                <div
                  key={guide.id}
                  className="guides-card-wrapper"
                  onClick={() => setSelectedGuide(guide)}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="guide-card-container">
                    <div className="guide-category-badge">
                      <span className={`category-badge ${guide.category?.toLowerCase() || 'unknown'}`}>
                        {guide.category || 'General'}
                      </span>
                    </div>
                    <img
                      src={guide.imgURL}
                      alt={guide.title}
                      className="crop-image"
                      onError={(e) => {
                        e.target.src = '/src/images/fa.jpg'; // Fallback image
                      }}
                    />
                    <div style={{ padding: '1rem' }}>
                      <h4 className="crop-name">{guide.title}</h4>
                    </div>
                    <div className="guide-card-footer">
                      <div className="guide-crop-type">
                        {guide.crop_type || 'Agricultural Guide'}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-guides-found">
                <h3>🔍 No guides found</h3>
                <p>No guides match your current search and filter criteria.</p>
                <button 
                  className="reset-filters-btn"
                  onClick={() => handleFilterChange("", "All")}
                >
                  🔄 Reset Filters
                </button>
              </div>
            )}
          </div>
          
          {/* Pagination Controls */}
          {filteredGuides.length > guidesPerPage && (
            <div className="pagination">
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
                    className={`pagination-number ${
                      currentPage === i + 1 ? 'active' : ''
                    }`}
                    onClick={() => handlePageChange(i + 1)}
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
        </div>
      </div>

      {selectedGuide && (
        <div className="modal">
          <div className="modal-content">
            <button
              className="close-button"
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