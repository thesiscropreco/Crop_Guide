import React, { useState } from "react";
import "../css/Register.css";
import { Link, useNavigate } from "react-router-dom";

import { auth, db, storage } from "../firebase.js";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";

import logo from "../images/newlogo.png";

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    location: "",
    mobile: "",
    password: "",
    confirmPassword: "",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showTerms, setShowTerms] = useState(false);
  const [modalAcceptedTerms, setModalAcceptedTerms] = useState(false);
  const [modalAcceptedPrivacy, setModalAcceptedPrivacy] = useState(false);

  // Only allow numbers in mobile input
  const handleMobileChange = (e) => {
    const value = e.target.value.replace(/\D/g, ""); // Remove non-digits
    setFormData((prev) => ({ ...prev, mobile: value }));
    setErrorMsg("");
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrorMsg("");
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file || null);
  };

  // Validation helpers
  const isValidMobile = (mobile) => /^09\d{9}$/.test(mobile);
  const isValidEmail = (email) =>
    /^[a-zA-Z0-9._%+-]+@(gmail\.com|yahoo\.com)$/.test(email);

  const isValidFile = (file) => {
    if (!file) return false;
    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/gif",
      "image/bmp",
      "image/webp",
      "image/svg+xml",
    ];
    return allowedTypes.includes(file.type);
  };

 const isStrongPassword = (password) => {
    const minLength = 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return (
      password.length >= minLength &&
      hasUppercase &&
      hasLowercase &&
      hasNumbers &&
      hasSpecialChar
    );
  };

  // Function to get password strength feedback
  const getPasswordStrengthFeedback = (password) => {
    const requirements = [
      { test: password.length >= 8, text: "At least 8 characters" },
      { test: /[A-Z]/.test(password), text: "One uppercase letter" },
      { test: /[a-z]/.test(password), text: "One lowercase letter" },
      { test: /\d/.test(password), text: "One number" },
      { test: /[!@#$%^&*(),.?":{}|<>]/.test(password), text: "One special character (!@#$%^&*)" }
    ];
    
    return requirements;
  };

  // Calculate password strength percentage
  const getPasswordStrength = (password) => {
    const requirements = getPasswordStrengthFeedback(password);
    const metRequirements = requirements.filter(req => req.test).length;
    return (metRequirements / requirements.length) * 100;
  };

  // Get password strength color
  const getPasswordStrengthColor = (strength) => {
    if (strength < 40) return '#dc2626'; // Red
    if (strength < 80) return '#f59e0b'; // Orange
    return '#059669'; // Green
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    const {
      firstName,
      lastName,
      email,
      location,
      mobile,
      password,
      confirmPassword,
    } = formData;

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !location.trim() ||
      !mobile.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }

    if (!isValidMobile(mobile.trim())) {
      setErrorMsg("Mobile number must start with 09 and be exactly 11 digits.");
      return;
    }

    if (!isValidEmail(email.trim())) {
      setErrorMsg("Email must be a valid @gmail.com or @yahoo.com address.");
      return;
    }

    if (!selectedFile) {
      setErrorMsg("Please upload a documentation image or PDF.");
      return;
    }

    if (!isValidFile(selectedFile)) {
      setErrorMsg("File must be an image or PDF.");
      return;
    }

    if (!acceptedTerms || !acceptedPrivacy) {
      setErrorMsg("You must agree to the Terms & Conditions and Data Privacy to register.");
      return;
    }

    // Enhanced password validation
    if (!isStrongPassword(password)) {
      setErrorMsg("Password must include: 8+ characters, uppercase, lowercase, number, and special character (!@#$%^&*).");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      let uploadedFileURL = "";
      if (selectedFile) {
        setUploading(true);
        const path = `registration_docs/${user.uid}/${selectedFile.name}`;
        const fileRef = storageRef(storage, path);
        await uploadBytes(fileRef, selectedFile);
        uploadedFileURL = await getDownloadURL(fileRef);
        setUploading(false);
      }

      await setDoc(doc(db, "users", user.uid), {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        location,
        mobile: mobile.trim(),
        status: "Pending",
        createdAt: new Date(),
        ...(uploadedFileURL && { documentationURL: uploadedFileURL }),
      });

      alert(
        "Registration successful! Your account is now pending admin approval."
      );
      navigate("/userlogin");
    } catch (error) {
      console.error("Error during registration:", error);

      if (error.code === "auth/email-already-in-use") {
        setErrorMsg("This email is already registered. Please log in instead.");
      } else if (error.code === "auth/invalid-email") {
        setErrorMsg("Invalid email format. Please check your email address.");
      } else if (error.code === "auth/weak-password") {
        setErrorMsg("Password is too weak. Please choose a stronger one.");
      } else {
        setErrorMsg("Registration failed: " + error.message);
      }

      setUploading(false);
    }
  };

  // When user clicks "Continue" in modal, set main checkboxes as checked
   const handleMainTermsChange = (e) => {
    const isChecked = e.target.checked;
    setAcceptedTerms(isChecked);
    setAcceptedPrivacy(isChecked);
    // Also sync the modal states
    setModalAcceptedTerms(isChecked);
    setModalAcceptedPrivacy(isChecked);
  };

  // When user clicks "Continue" in modal, set main checkboxes as checked
  const handleModalContinue = () => {
    setAcceptedTerms(modalAcceptedTerms);
    setAcceptedPrivacy(modalAcceptedPrivacy);
    setShowTerms(false);
  };

  // Updated: When opening modal, sync the current state
  const handleOpenModal = (e) => {
    e.preventDefault();
    setShowTerms(true);
    setModalAcceptedTerms(acceptedTerms && acceptedPrivacy);
    setModalAcceptedPrivacy(acceptedTerms && acceptedPrivacy);
  };

  return (
    <div className="register-container">
      <div className="register-left-container">
        <img src={logo} alt="FarmTech Logo" className="register-logo" />
        <div className="register-left-title">
          <h1 className="register-title">Get Started</h1>
          <p className="register-subtitle">
            Welcome to <strong>FarmTech</strong> Farmer's Dashboard
          </p>
        </div>
        <form onSubmit={handleRegister} noValidate className="register-form">
          <div className="register-fields-grid">
            <div className="register-input-group">
              <input
                type="text"
                name="firstName"
                placeholder="First Name"
                value={formData.firstName}
                onChange={handleChange}
                required
                className="register-input"
              />
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                required
                className="register-input"
              />
              <input
                type="text"
                name="mobile"
                placeholder="Mobile (09#########)"
                value={formData.mobile}
                onChange={handleMobileChange}
                required
                maxLength={11}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                className="register-input"
              />
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                className="register-input"
              />
            </div>
            <div className="register-input-group">
              <input
                type="text"
                name="lastName"
                placeholder="Last Name"
                value={formData.lastName}
                onChange={handleChange}
                required
                className="register-input"
              />
              <select
                name="location"
                value={formData.location}
                onChange={handleChange}
                required
                className="register-select"
              >
                <option value="" disabled>
                  Location
                </option>
                <option value="Alfonso">Alfonso</option>
                <option value="Amadeo">Amadeo</option>
                <option value="Bacoor">Bacoor</option>
                <option value="Carmona">Carmona</option>
                <option value="Cavite City">Cavite City</option>
                <option value="Dasmariñas">Dasmariñas</option>
                <option value="General Emilio Aguinaldo">General Emilio Aguinaldo</option>
                <option value="General Mariano Alvarez">General Mariano Alvarez</option>
                <option value="General Trias">General Trias</option>
                <option value="Imus">Imus</option>
                <option value="Indang">Indang</option>
                <option value="Kawit">Kawit</option>
                <option value="Magallanes">Magallanes</option>
                <option value="Maragondon">Maragondon</option>
                <option value="Mendez">Mendez</option>
                <option value="Naic">Naic</option>
                <option value="Noveleta">Noveleta</option>
                <option value="Rosario">Rosario</option>
                <option value="Silang">Silang</option>
                <option value="Tagaytay">Tagaytay</option>
                <option value="Tanza">Tanza</option>
                <option value="Ternate">Ternate</option>
                <option value="Trece Martires">Trece Martires</option>
              </select>
             <div className="password-input-container">
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="register-input"
                />
                {formData.password && (
                  <div className="password-strength-container">
                    <div className="password-strength-bar">
                      <div 
                        className="password-strength-fill"
                        style={{
                          width: `${getPasswordStrength(formData.password)}%`,
                          backgroundColor: getPasswordStrengthColor(getPasswordStrength(formData.password))
                        }}
                      ></div>
                    </div>
                    <div className="password-requirements">
                      {getPasswordStrengthFeedback(formData.password).map((req, index) => (
                        <div 
                          key={index} 
                          className={`requirement ${req.test ? 'met' : 'unmet'}`}
                        >
                          <span className="requirement-icon">
                            {req.test ? '✓' : '✗'}
                          </span>
                          <span className="requirement-text">{req.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="file-input-container">
                <label
                  htmlFor="documentation"
                  className="file-input-label"
                >
                  Documentation (Image or PDF)
                </label>
                <input
                  id="documentation"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={handleFileChange}
                  required
                  className="register-file-input"
                />
              </div>
            </div>
          </div>
                <div className="terms-section">
            <div className="terms-checkbox-container">
              <input
                id="terms"
                type="checkbox"
                checked={acceptedTerms && acceptedPrivacy}
                onChange={handleMainTermsChange}
                className="terms-checkbox"
              />
              <label htmlFor="terms" className="terms-label">
                I agree to the{" "}
                <a
                  href="#"
                  className="terms-link"
                  onClick={handleOpenModal}
                >
                  Terms & Conditions and Data Privacy
                </a>
              </label>
            </div>
          </div>

          {errorMsg && (
            <div className="error-message">
              {errorMsg}
            </div>
          )}
          <button
            className="register-submit-btn"
            type="submit"
            disabled={uploading}
          >
            {uploading ? "Registering…" : "Register"}
          </button>
          <div className="login-redirect">
            <span className="login-redirect-text">Already have an account?</span>
            <Link
              to="/userlogin"
              className="login-redirect-link"
            >
              Log in
            </Link>
          </div>
        </form>
      </div>
      <div className="register-right-container">
     
      </div>

      {/* Terms & Conditions Modal */}
      {showTerms && (
        <div
          className="modal-overlay"
          onClick={() => setShowTerms(false)}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setShowTerms(false)}
              className="modal-close-btn"
              aria-label="Close"
            >
              ×
            </button>
            <h2 className="modal-title">Terms & Conditions / Data Privacy</h2>
            <div className="modal-body">
              <div className="terms-section-modal">
                <h3>Data Privacy Notice</h3>
                <ul>
                  <li>Your personal information (name, email, location, mobile, and documentation) will be collected and used solely for the purpose of verifying your identity and providing you access to FarmTech services.</li>
                  <li>Your data will not be shared with third parties without your consent, except as required by law.</li>
                  <li>We implement appropriate security measures to protect your personal information.</li>
                  <li>You have the right to access, correct, or delete your personal data at any time.</li>
                </ul>
              </div>

              <div className="terms-section-modal">
                <h3>Terms & Conditions</h3>
                <ul>
                  <li>You agree to provide accurate and truthful information during registration.</li>
                  <li>Your account will be subject to admin approval before access is granted.</li>
                  <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
                  <li>Any misuse of the platform may result in suspension or termination of your account.</li>
                  <li>FarmTech reserves the right to update these terms at any time.</li>
                  <li>You must be at least 18 years old to register for an account.</li>
                  <li>The platform is provided "as is" without warranties of any kind.</li>
                </ul>
              </div>

              <div className="terms-acknowledgment">
                <p><strong>By registering, you acknowledge that you have read and understood these terms and our data privacy policy.</strong></p>
              </div>
            </div>
            <div className="modal-footer">
              <div className="modal-checkbox-group">
                <input
                  id="modal-terms"
                  type="checkbox"
                  checked={modalAcceptedTerms}
                  onChange={e => setModalAcceptedTerms(e.target.checked)}
                  className="modal-checkbox"
                />
                <label htmlFor="modal-terms" className="modal-checkbox-label">
                  I agree to the <span className="highlight">Terms & Conditions</span>
                </label>
              </div>
              <div className="modal-checkbox-group">
                <input
                  id="modal-privacy"
                  type="checkbox"
                  checked={modalAcceptedPrivacy}
                  onChange={e => setModalAcceptedPrivacy(e.target.checked)}
                  className="modal-checkbox"
                />
                <label htmlFor="modal-privacy" className="modal-checkbox-label">
                  I agree to the <span className="highlight">Data Privacy Policy</span>
                </label>
              </div>
              <button
                className="modal-continue-btn"
                disabled={!(modalAcceptedTerms && modalAcceptedPrivacy)}
                onClick={handleModalContinue}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}