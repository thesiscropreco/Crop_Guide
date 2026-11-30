import React, { useState, useEffect } from "react";
import "../css/Profile.css";
import ProfileNavbar from "../components/Navbar";
import { FaCalendarAlt, FaCheck, FaEdit, FaEnvelope, FaMapMarkerAlt, FaPhone, FaShieldAlt, FaUser } from "react-icons/fa";
import { db, storage, auth } from "../firebase.js";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { updatePassword } from "firebase/auth";
import DefaultPic from "../assets/default-profile.png";
import FarmBG from "../images/FarmBG.png";

const LOCATIONS = [
  "Sitio Bosoboso",
  "Sitio Paenaan",
  "Sitio Batangas",
  "Bagong Nayon",
  "Beverly Hills",
  "Calawis"      ,
  "Cupang"        ,
  "Dalig"         ,
  "Dela Paz"    ,
  "Mambugan"   ,    
  "Mayamot" ,
  "Munting Dilaw",
  "San Isidro",
  "San Jose",
  "San Juan",
  "San Luis",
  "San Roque" ,
  "Santa Cruz"
];

  

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [userData, setUserData] = useState({});
  const [editData, setEditData] = useState({});
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState("");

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
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setImageUploadError("");

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setImageUploadError("Choose a JPEG, PNG, or WebP image.");
      input.value = "";
      return;
    }

    const MAX_SIZE_BYTES = 1 * 1024 * 1024; 
    if (file.size > MAX_SIZE_BYTES) {
      setImageUploadError("Please upload an image up to 1 MB.");
      input.value = "";
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== uid) {
      setImageUploadError("Your login session has expired. Please log in again and retry.");
      input.value = "";
      return;
    }

    setIsUploadingImage(true);
    const uniqueName = `${Date.now()}_${file.name}`;
    const storageRef = ref(storage, `profile_pictures/${currentUser.uid}/${uniqueName}`);
    try {
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setEditData((prev) => ({ ...prev, image: url }));
      await updateDoc(doc(db, "users", currentUser.uid), { image: url });
      setUserData((prev) => ({ ...prev, image: url }));
      input.value = "";
    } catch (error) {
      console.error(error);
      if (error.code === "storage/unauthorized") {
        setImageUploadError("Upload not allowed. Check Firebase Storage rules for authenticated users.");
      } else if (error.code === "storage/canceled") {
        setImageUploadError("The image upload was canceled.");
      } else if (error.code === "storage/retry-limit-exceeded") {
        setImageUploadError("The upload could not complete. Check your connection and try again.");
      } else {
        setImageUploadError(`Image upload failed${error.code ? ` (${error.code})` : ""}. Please try again.`);
      }
    } finally {
      input.value = "";
      setIsUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();

    if (isChangingPassword && !newPassword && !confirmPassword) {
      alert("Enter and confirm your new password.");
      return;
    }

    if (isChangingPassword) {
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
      if (isEditing) {
        const profileUpdates = {
          firstName: editData.firstName || "",
          lastName: editData.lastName || "",
          mobileNumber: editData.mobileNumber || editData.mobile || "",
          location: editData.location || "",
        };
        await updateDoc(doc(db, "users", uid), profileUpdates);
        setUserData((prev) => ({ ...prev, ...profileUpdates }));
      }
      setIsEditing(false);
      setIsChangingPassword(false);
      setNewPassword("");
      setConfirmPassword("");
      alert(isChangingPassword ? "Account updated successfully." : "Profile updated successfully.");
    } catch (error) {
      alert("Failed to update profile.");
      console.error(error);
    }
  };

  return (
    <>
      <ProfileNavbar />
      <div className="profile-page-bg">
        <header className="profile-hero" style={{ "--profile-hero-image": `url(${FarmBG})` }}>
          <h1>Manage Your Account</h1>
          <p>View and update your personal information</p>
        </header>

        <main className="profile-layout">
          <aside className="profile-sidebar">
            <div className="profile-pic-wrapper">
              <img src={userData.image || DefaultPic} alt="Profile" className="profile-pic" />
              <input
                id="profilePicInput"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="profile-file-input"
                onChange={handleImageUpload}
              />
            </div>
            <h2 className="profile-name">{[userData.firstName, userData.lastName].filter(Boolean).join(" ") || "Farmer"}</h2>
            <p className="profile-role">Farmer</p>
            <div className="profile-summary-divider" />
            <p className="profile-summary-item"><FaEnvelope aria-hidden="true" />{userData.email || "Email not set"}</p>
            <p className="profile-summary-item"><FaPhone aria-hidden="true" />{userData.mobileNumber || userData.mobile || "Contact not set"}</p>
            <p className="profile-summary-item"><FaMapMarkerAlt aria-hidden="true" />{userData.location || "Location not set"}</p>
            <div className="profile-summary-divider" />
            <p className="profile-summary-meta"><FaCalendarAlt aria-hidden="true" /><span>Date Joined</span><strong>{formatJoinedDate(userData.createdAt)}</strong></p>
            <p className="profile-summary-meta"><FaShieldAlt aria-hidden="true" /><span>Account Status</span><strong className="profile-status"><FaCheck aria-hidden="true" />{userData.status || "Pending"}</strong></p>
            <label className="profile-picture-button" htmlFor="profilePicInput">
              <FaEdit aria-hidden="true" />
              {isUploadingImage ? "Uploading..." : "Change Profile Picture"}
            </label>
            {imageUploadError && <p className="profile-upload-error" role="alert">{imageUploadError}</p>}
          </aside>

          <form className="profile-content-main" onSubmit={handleSave}>
            <section className="profile-info-section">
              <div className="profile-section-heading">
                <h2>Personal Information</h2>
                <button
                  type="button"
                  className="profile-edit-button"
                  onClick={() => {
                    if (isEditing) setEditData(userData);
                    setIsEditing((editing) => !editing);
                  }}
                >
                  <FaEdit aria-hidden="true" />{isEditing ? "Cancel Edit" : "Edit"}
                </button>
              </div>
              <div className="profile-details-grid">
                <label>Full Name</label>
                {isEditing ? (
                  <div className="profile-name-inputs">
                    <input type="text" name="firstName" value={editData.firstName || ""} onChange={handleFieldChange} placeholder="First name" />
                    <input type="text" name="lastName" value={editData.lastName || ""} onChange={handleFieldChange} placeholder="Last name" />
                  </div>
                ) : <div className="profile-detail-value">{[userData.firstName, userData.lastName].filter(Boolean).join(" ") || "—"}</div>}

                <label>Email Address</label>
                <div className="profile-detail-value">{userData.email || "—"}</div>

                <label>Contact Number</label>
                {isEditing ? (
                  <input type="tel" name="mobileNumber" value={editData.mobileNumber || editData.mobile || ""} onChange={handleFieldChange} placeholder="Contact number" />
                ) : <div className="profile-detail-value">{userData.mobileNumber || userData.mobile || "—"}</div>}

                <label>Municipality / City</label>
                {isEditing ? (
                  <select name="location" value={editData.location || ""} onChange={handleFieldChange}>
                    <option value="">Select location</option>
                    {LOCATIONS.map((location) => <option key={location} value={location}>{location}</option>)}
                  </select>
                ) : <div className="profile-detail-value">{userData.location || "—"}</div>}

                {userData.barangay && (
                  <>
                    <label>Barangay</label>
                    <div className="profile-detail-value">{userData.barangay}</div>
                  </>
                )}
              </div>
              {isEditing && <button className="profile-save-button" type="submit">Save Profile</button>}
            </section>

            <section className="profile-info-section">
              <div className="profile-section-heading"><h2>Account Information</h2></div>
              <div className="profile-details-grid">
                <label>Account Type</label><div className="profile-detail-value">Farmer</div>
                <label>Date Joined</label><div className="profile-detail-value">{formatJoinedDate(userData.createdAt)}</div>
                <label>Account Status</label><div className="profile-detail-value">{userData.status || "Pending"}</div>
              </div>
            </section>

            <section className="profile-info-section profile-security-section">
              <div className="profile-section-heading"><h2>Account Security</h2></div>
              <div className="profile-details-grid">
                <label>Password</label>
                {isChangingPassword ? (
                  <div className="profile-password-fields">
                    <input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" />
                    <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm new password" />
                    <button className="profile-save-button" type="submit">Save Password</button>
                    <button
                      type="button"
                      className="profile-password-cancel"
                      onClick={() => {
                        setIsChangingPassword(false);
                        setNewPassword("");
                        setConfirmPassword("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="profile-password-value">
                    <span>••••••••••••</span>
                    <button type="button" onClick={() => setIsChangingPassword(true)}>Change <span aria-hidden="true">›</span></button>
                  </div>
                )}
              </div>
            </section>
          </form>
        </main>
      </div>

    </>
  );
}

function formatJoinedDate(value) {
  if (!value) return "—";
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}