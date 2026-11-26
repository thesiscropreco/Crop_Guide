import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import DefaultPic from "../assets/default-profile.png";
import { db, auth } from "../firebase.js";
import { doc, onSnapshot, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { signOut } from "firebase/auth";

export default function ProfileNavbar() {
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [profilePic, setProfilePic] = useState(DefaultPic);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [userProfile, setUserProfile] = useState({
        firstName: "",
        lastName: "",
    });
    const navigate = useNavigate();

    useEffect(() => {
        const uid = localStorage.getItem("user_uid");
        if (!uid) return;
        
        const ref = doc(db, "users", uid);
        const unsub = onSnapshot(ref, (snap) => {
            if (snap.exists()) {
                const data = snap.data();
                if (data.image) {
                    setProfilePic(data.image);
                } else {
                    setProfilePic(DefaultPic);
                }
                // Set user profile for logout logging
                setUserProfile({
                    firstName: data.firstName || "",
                    lastName: data.lastName || "",
                });
            }
        });
        return () => unsub();
    }, []);

    const toggleDropdown = () => setDropdownVisible(!dropdownVisible);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownVisible && !event.target.closest('.header-profile')) {
                setDropdownVisible(false);
            }
        };
        
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [dropdownVisible]);

    // Show logout modal
    const handleLogoutClick = (e) => {
        e.preventDefault();
        setDropdownVisible(false); // Close dropdown
        setShowLogoutModal(true);
    };

    // Confirm Logout: log to Firestore, clear session, sign out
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
            <div className="header-profile">
                <img
                    src={profilePic}
                    alt="Profile"
                    onClick={toggleDropdown}
                    className="header-profile-img"
                />
                {dropdownVisible && (
                    <div className="header-dropdown">
                        <Link to="/profile">Profile</Link>
                        <a href="#logout" onClick={handleLogoutClick}>
                            Logout
                        </a>
                    </div>
                )}
            </div>

            {/* Logout Confirmation Modal */}
            {showLogoutModal && createPortal(
                <div className="modal-overlay" style={{ zIndex: 10000 }}>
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
                </div>,
                document.body
            )}
        </>
    );
}