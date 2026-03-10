import React, { useState, useEffect } from "react";
import "../css/Profile.css";
import ProfileNavbar from "../components/Navbar";
import { db, storage, auth } from "../firebase.js";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { updatePassword } from "firebase/auth";
import DefaultPic from "../assets/default-profile.png";

const LOCATIONS = [
  "Alfonso",
  "Amadeo",
  "Bacoor",
  "Carmona",
  "Cavite City",
  "Dasmarinas",
  "General Emilio Aguinaldo",
  "General Mariano Alvarez",
  "General Trias",
  "Imus",
  "Indang",
  "Kawit",
  "Magallanes",
  "Maragondon",
  "Mendez",
  "Naic",
  "Noveleta",
  "Rosario",
  "Silang",
  "Tagaytay",
  "Tanza",
  "Ternate",
  "Trece Martires"
];

export default function Profile() {
  const [showEditModal, setShowEditModal] = useState(false);
  const [userData, setUserData] = useState({});
  const [editData, setEditData] = useState({});
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const uid = localStorage.getItem("user_uid");

  useEffect(() => {
    const fetchUserData = async () => {
      if (!uid) return;
      const ref = doc(db, "users", uid);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        setUserData(snap.data());
        setEditData(snap.data());
      }
    };
    fetchUserData();
  }, [uid]);

  const handleFieldChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

  
    const MAX_SIZE_BYTES = 1 * 1024 * 1024; 
    if (file.size > MAX_SIZE_BYTES) {
      alert("Please upload an image up to 1MB.");
      return;
    }

    const uniqueName = `${Date.now()}_${file.name}`;
    const storageRef = ref(storage, `profile_pictures/${uid}/${uniqueName}`);

    try {
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setEditData((prev) => ({ ...prev, image: url }));
      await updateDoc(doc(db, "users", uid), { image: url }); 
      setUserData((prev) => ({ ...prev, image: url })); 
    } catch (error) {
      alert("Failed to upload image.");
      console.error(error);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();

    if (newPassword || confirmPassword) {
      if (newPassword !== confirmPassword) {
        alert("Passwords do not match.");
        return;
      }

      try {
        if (auth.currentUser) {
          await updatePassword(auth.currentUser, newPassword);
        } else {
          alert("No authenticated user found. Please log in again.");
          return;
        }
      } catch (error) {
        console.error("Password update failed:", error.message);
        alert("Failed to update password. Make sure you're recently authenticated.");
        return;
      }
    }

    try {
      await updateDoc(doc(db, "users", uid), editData);
      setUserData(editData);
      setShowEditModal(false);
      setNewPassword("");
      setConfirmPassword("");
      alert("Profile updated successfully.");
    } catch (error) {
      alert("Failed to update profile.");
      console.error(error);
    }
  };

  return (
    <>
      <ProfileNavbar />
      <div className="profile-page-bg">
        <div className="profile-card-center">
          <div className="profile-sidebar">
            <div className="profile-pic-wrapper">
              <img
                src={userData.image || DefaultPic}
                alt="Profile"
                className="profile-pic"
                onClick={() => document.getElementById("profilePicInput").click()}
                style={{ cursor: "pointer" }}
                title="Click to change profile picture"
              />
              <input
                id="profilePicInput"
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleImageUpload}
              />
              <div
                className="edit-pic-label"
                onClick={() => document.getElementById("profilePicInput").click()}
                style={{ cursor: "pointer", pointerEvents: "auto" }}
                title="Change profile picture"
              >
                Edit
              </div>
            </div>
            <div className="profile-name">
              {userData.firstName} {userData.lastName}
            </div>
            <div className="profile-email">{userData.email}</div>
            <div className="profile-location">{userData.location}</div>
          </div>

          <div className="profile-content-main">
            <form className="profile-form-main" onSubmit={handleSave}>
              <div className="profile-form-grid">
                <div className="profile-form-field">
                  <input
                    type="text"
                    name="firstName"
                    value={editData.firstName || ""}
                    onChange={handleFieldChange}
                    placeholder="First Name"
                  />
                </div>
                <div className="profile-form-field">
                  <input
                    type="text"
                    name="lastName"
                    value={editData.lastName || ""}
                    onChange={handleFieldChange}
                    placeholder="Last Name"
                  />
                </div>
                <div className="profile-form-field">
                  <input
                    type="email"
                    name="email"
                    value={editData.email || ""}
                    onChange={handleFieldChange}
                    placeholder="Email"
                  />
                </div>
                <div className="profile-form-field">
                  <input
                    type="text"
                    name="mobileNumber"
                    value={editData.mobileNumber || ""}
                    onChange={handleFieldChange}
                    placeholder="Mobile Number"
                  />
                </div>
                {/* Location dropdown */}
                <div className="profile-form-field">
                  <select
                    name="location"
                    value={editData.location || ""}
                    onChange={handleFieldChange}
                    required
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #b2c59b",
                      background: "#f5f8fa"
                    }}
                  >
                    <option value="">Select Location</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
                <div className="profile-form-field">
                  <input
                    type="password"
                    name="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password"
                  />
                </div>
                <div className="profile-form-field">
                  <input
                    type="password"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                  />
                </div>
              </div>
              <div className="profile-save-btn">
                <button className="save-btn" type="submit">
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="profile-popup">
          <div className="popup-header">
            <h1 style={{ color: "#4c7c2f" }}>Edit Profile</h1>
            <div className="popup-close" onClick={() => setShowEditModal(false)}>
              <h5>X</h5>
            </div>
          </div>
          <form
            className="profile-section"
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
          >
            <input
              type="text"
              placeholder="First Name"
              value={editData.firstName || ""}
              onChange={(e) => setEditData({ ...editData, firstName: e.target.value })}
            />
            <input
              type="text"
              placeholder="Last Name"
              value={editData.lastName || ""}
              onChange={(e) => setEditData({ ...editData, lastName: e.target.value })}
            />
            <input
              type="text"
              placeholder="Email"
              value={editData.email || ""}
              onChange={(e) => setEditData({ ...editData, email: e.target.value })}
            />
            {/* Location dropdown */}
            <select
              name="location"
              value={editData.location || ""}
              onChange={(e) => setEditData({ ...editData, location: e.target.value })}
              required
              style={{
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid #b2c59b",
                background: "#f5f8fa",
                marginBottom: "10px"
              }}
            >
              <option value="">Select Location</option>
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            <input
              type="date"
              placeholder="Date of Birth"
              value={editData.dateOfBirth || ""}
              onChange={(e) => setEditData({ ...editData, dateOfBirth: e.target.value })}
            />
            <input
              type="text"
              placeholder="Mobile Number"
              value={editData.mobileNumber || ""}
              onChange={(e) => setEditData({ ...editData, mobileNumber: e.target.value })}
            />
            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <input
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button className="profile-btn-save" type="submit">
              Save Changes
            </button>
          </form>
        </div>
      )}
    </>
  );
}