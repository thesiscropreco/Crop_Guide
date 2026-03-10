// src/components/Navbar.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import profile from "../images/profile.jpg";
import logo from "../images/newlogo.png";
import "../css/Navbar.css";

// Firestore & Auth imports
import { collection, addDoc, doc, getDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { db, auth } from "../firebase.js";

export default function Navbar() {
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userProfile, setUserProfile] = useState({
    firstName: "",
    lastName: "",
  });
  const [profilePic, setProfilePic] = useState(profile);
  const navigate = useNavigate();

  // ─────────────────────────────────────────────
  // Load user profile data from Firestore (firstName + lastName)
  // ─────────────────────────────────────────────
  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) return;

    (async () => {
      try {
        const ref = doc(db, "users", uid);
        const userSnap = await getDoc(ref);
        if (userSnap.exists()) {
          const d = userSnap.data();
          setUserProfile({
            firstName: d.firstName || "",
            lastName: d.lastName || "",
          });
          if (d.image) setProfilePic(d.image);
        }
      } catch (err) {
        console.error("Error fetching user profile in Navbar:", err);
      }
    })();

    const unsub = onSnapshot(doc(db, "users", uid), (snap) => {
      if (snap.exists() && snap.data().image) {
        setProfilePic(snap.data().image);
      }
    });
    return () => unsub();
  }, []);

  // Toggle profile dropdown
  const toggleDropdown = () => {
    setDropdownVisible((v) => !v);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownVisible && !event.target.closest('.sidebar-profile') && !event.target.closest('.mobile-profile')) {
        setDropdownVisible(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownVisible]);

  // Show logout modal
  const handleLogoutClick = (e) => {
    e.preventDefault();
    setShowLogoutModal(true);
  };

  // ─────────────────────────────────────────────
  // Confirm Logout: log to Firestore, clear session, sign out
  // ─────────────────────────────────────────────
  const confirmLogout = async () => {
    setShowLogoutModal(false);

    try {
      const uid = localStorage.getItem("user_uid");

      // Write the logout action to Firestore
      await addDoc(collection(db, "farmer_log"), {
        userId: uid,
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        activity: "Farmer has logged out",
        date: serverTimestamp(),
      });
    } catch (err) {
      console.error("Failed to log logout action:", err);
    }

    // Clear session
    localStorage.removeItem("user_uid");

    // Sign out from Firebase Auth
    try {
      await signOut(auth);
    } catch (err) {
      console.warn("Warning: Firebase signOut failed:", err);
    }

    // Redirect to login page
    navigate("/userlogin", { replace: true });
  };

  return (
    <>
      {/* Mobile Header with Hamburger */}
      <div className="mobile-header">
        <button 
          className="hamburger-btn" 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle menu"
        >
          <span className={`hamburger-line ${sidebarOpen ? 'active' : ''}`}></span>
          <span className={`hamburger-line ${sidebarOpen ? 'active' : ''}`}></span>
          <span className={`hamburger-line ${sidebarOpen ? 'active' : ''}`}></span>
        </button>
        
        <div className="mobile-logo">
          <img src={logo} alt="Logo" style={{ width: "80px", height: "40px" }} />
        </div>
        
        {/* Mobile Profile */}
        <div className="mobile-profile">
          <img
            src={profilePic}
            alt="Profile"
            onClick={toggleDropdown}
            className="mobile-profile-img"
          />
          {dropdownVisible && (
            <div className="mobile-dropdown">
              <Link to="/profile">Profile</Link>
              <a href="#logout" onClick={handleLogoutClick}>
                Logout
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar Overlay for mobile */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        {/* Mobile Close Button */}
        <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
          ×
        </button>
        
        {/* Logo */}
        <div className="sidebar-logo">
          <img src={logo} alt="Logo" style={{ width: "100px", height: "50px" }} />
        </div>

        {/* Sidebar Links */}
        <div className="sidebar-links">
          <Link to="/userdash" onClick={() => setSidebarOpen(false)}>
            <button className="sidebar-btn">Home</button>
          </Link>
          <Link to="/crop-records" onClick={() => setSidebarOpen(false)}>
            <button className="sidebar-btn">Crop Records</button>
          </Link>
          <Link to="/lots" onClick={() => setSidebarOpen(false)}>
            <button className="sidebar-btn">Crop Monitoring</button>
          </Link>
          <Link to="/guides" onClick={() => setSidebarOpen(false)}>
            <button className="sidebar-btn">Guides and Techniques</button>
          </Link>
          {/* ✅ Fixed Manual Guide link (matches App.jsx: /manual-guide) */}
          <Link to="/manual-guide" onClick={() => setSidebarOpen(false)}>
            <button className="sidebar-btn">Manual Guide</button>
          </Link>
        </div>

        {/* Profile + Dropdown */}
     
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Logout</h3>
            <p>Are you sure you want to log out?</p>
            <div className="modal-buttons">
              <button
                className="btn cancel"
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
              <button className="btn confirm" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
