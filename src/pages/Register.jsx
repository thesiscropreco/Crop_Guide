import React, { useState } from "react";
import "../css/Register.css";
import { Link, useNavigate } from "react-router-dom";
import { FaEnvelope, FaEye, FaEyeSlash, FaImage, FaLock, FaMapMarkerAlt, FaPhone, FaUser, FaUsers } from "react-icons/fa";

import { auth, db, storage } from "../firebase.js";
import { createUserWithEmailAndPassword, deleteUser } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

import logo from "../images/soflogo.png";

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    mobile: "",
    location: "",
    customLocation: "",
    password: "",
    confirmPassword: "",
  });

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showTerms, setShowTerms] = useState(false);
  const [modalAcceptedTerms, setModalAcceptedTerms] = useState(false);
  const [modalAcceptedPrivacy, setModalAcceptedPrivacy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedProofPhoto, setSelectedProofPhoto] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);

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

  const handleProofPhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setErrorMsg("");

    if (!file) {
      setSelectedProofPhoto(null);
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setSelectedProofPhoto(null);
      e.target.value = "";
      setErrorMsg("Please choose an image file for your proof photo.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setSelectedProofPhoto(null);
      e.target.value = "";
      setErrorMsg("Proof photo must be 5 MB or smaller.");
      return;
    }

    setSelectedProofPhoto(file);
  };

  // Validation helpers
  const isValidMobile = (mobile) => /^09\d{9}$/.test(mobile);
  const isValidEmail = (email) =>
    /^[a-zA-Z0-9._%+-]+@(gmail\.com|yahoo\.com)$/.test(email);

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
    if (isRegistering) return;

    const {
      firstName,
      lastName,
      email,
      mobile,
      location,
      customLocation,
      password,
      confirmPassword,
    } = formData;

   
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !mobile.trim() ||
      !location ||
      (location === "Other" && !customLocation.trim()) ||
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

    setIsRegistering(true);
    let createdUser = null;

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;
      createdUser = user;

     
      await setDoc(doc(db, "users", user.uid), {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        location: location === "Other" ? customLocation.trim() : location,
        status: "Pending",
        createdAt: new Date(),
      });

      alert(
        "Registration successful! Your account is now pending admin approval."
      );
      navigate("/userlogin");
    } catch (error) {
      console.error("Error during registration:", error);

      if (createdUser && !error.code?.startsWith("auth/")) {
        try {
          await deleteUser(createdUser);
        } catch (cleanupError) {
          console.error("Failed to clean up incomplete registration:", cleanupError);
        }
      }

      if (error.code === "auth/email-already-in-use") {
        setErrorMsg("This email is already registered. Please log in instead.");
      } else if (error.code === "auth/invalid-email") {
        setErrorMsg("Invalid email format. Please check your email address.");
      } else if (error.code === "auth/weak-password") {
        setErrorMsg("Password is too weak. Please choose a stronger one.");
      } else if (error.code?.startsWith("storage/")) {
        setErrorMsg("Proof photo upload failed. Please try again.");
      } else {
        setErrorMsg("Registration failed: " + error.message);
      }
    } finally {
      setIsRegistering(false);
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
      <header className="register-header">
        <Link className="register-brand" to="/" aria-label="Home">
          <img src={logo} alt="Logo" />
        </Link>
        <p className="register-tagline">Better Data. Healthier Crops. A sustainable Future.</p>
      </header>

      <main className="register-main" style={{marginTop:"-80px", marginRight:"100px"}}>
        <section className="register-intro" aria-label="Welcome">
          <p className="register-eyebrow">Welcome to</p>
          <h1><span>Crops</span><strong>Guide</strong></h1>
          <p className="register-motto" style={{color:"White"}}>Smart Agriculture, Greater Harvest</p>
          <p className="register-description" style={{color:"White"}}>
            Track your farm's data, get personalized recommendation, and make better decisions for a healthier and more productive harvest.
          </p>
        </section>

        <section className="register-panel" aria-label="Create your account">
          <div className="register-tabs" aria-label="Account options">
            <Link className="register-tab" to="/userlogin">
              <FaUser aria-hidden="true" />
              <span>Login</span>
            </Link>
            <span className="register-tab-divider" aria-hidden="true" />
            <div className="register-tab register-tab-active" aria-current="page">
              <FaUsers aria-hidden="true" />
              <span>Sign Up</span>
            </div>
          </div>

          <div className="register-panel-content">
            <p className="register-panel-subtitle">Create your account and start managing your farm today.</p>
            <form onSubmit={handleRegister} noValidate className="register-form">
              <div className="register-fields-list">
                <label className="register-field">
                  <FaUser aria-hidden="true" />
                  <input
                    type="text"
                    name="firstName"
                    placeholder="First Name"
                    autoComplete="given-name"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label className="register-field">
                  <FaUser aria-hidden="true" />
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Last Name"
                    autoComplete="family-name"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label className="register-field">
                  <FaEnvelope aria-hidden="true" />
                  <input
                    type="email"
                    name="email"
                    placeholder="Email Address"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label className="register-field">
                  <FaPhone aria-hidden="true" />
                  <input
                    type="tel"
                    name="mobile"
                    placeholder="Phone Number (09#########)"
                    autoComplete="tel-national"
                    value={formData.mobile}
                    onChange={handleMobileChange}
                    required
                    maxLength={11}
                    inputMode="numeric"
                    pattern="[0-9]*"
                  />
                </label>
                <label className="register-field">
                  <FaMapMarkerAlt aria-hidden="true" />
                  <select
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                    aria-label="Address or Location"
                  >
                    <option value="" disabled>Address or Location</option>
                    <option value="Sitio Bosoboso">Sitio Bosoboso</option>
                    <option value="Sitio Paenan">Sitio Paenan</option>
                    <option value="Sitio Batangas">Sitio Batangas</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                {formData.location === "Other" && (
                  <label className="register-field">
                    <FaMapMarkerAlt aria-hidden="true" />
                    <input
                      type="text"
                      name="customLocation"
                      placeholder="Enter your address or location"
                      autoComplete="street-address"
                      value={formData.customLocation}
                      onChange={handleChange}
                      required
                    />
                  </label>
                )}
                <div className="register-password-field">
                  <label className="register-field">
                    <FaLock aria-hidden="true" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Password"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      className="register-password-toggle"
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                    </button>
                  </label>
                  {formData.password && (
                    <div className="password-strength-container">
                      <div className="password-strength-bar">
                        <div
                          className="password-strength-fill"
                          style={{
                            width: `${getPasswordStrength(formData.password)}%`,
                            backgroundColor: getPasswordStrengthColor(getPasswordStrength(formData.password))
                          }}
                        />
                      </div>
                      <div className="password-requirements">
                        {getPasswordStrengthFeedback(formData.password).map((req, index) => (
                          <span key={index} className={`requirement ${req.test ? "met" : "unmet"}`}>
                            {req.text}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <label className="register-field">
                  <FaLock aria-hidden="true" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm Password"
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <button
                    className="register-password-toggle"
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                  </button>
                </label>
                <label className="register-document-field">
                  <FaImage aria-hidden="true" />
                  <span>
                    {selectedProofPhoto
                      ? selectedProofPhoto.name
                      : "Upload proof photo (JPG, PNG, WEBP - max 5 MB)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProofPhotoChange}
                    aria-label="Upload proof photo"
                  />
                </label>
              </div>

              <div className="register-consent">
                <input
                  id="terms"
                  type="checkbox"
                  checked={acceptedTerms && acceptedPrivacy}
                  onChange={handleMainTermsChange}
                />
                <label htmlFor="terms">
                  I agree to the <a href="#terms" onClick={handleOpenModal}>Terms of Services</a> and <a href="#privacy" onClick={handleOpenModal}>Privacy Policy</a>.
                </label>
              </div>

              {errorMsg && <div className="register-error-message" role="alert">{errorMsg}</div>}
              <button className="register-submit-btn" type="submit" disabled={isRegistering}>
                {isRegistering ? "Creating Account..." : "Create Account"} <span aria-hidden="true">→</span>
              </button>
            </form>
            <p className="register-login-prompt">
              Already have an account? <Link to="/userlogin">Login</Link>
            </p>
          </div>
        </section>
      </main>

      <div className="register-landscape" aria-hidden="true">
        <span className="register-sun" />
        <span className="register-hill register-hill-back" />
        <span className="register-hill register-hill-front" />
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
                  <li>Your personal information (name, email, and mobile number) will be collected and used to create your account and provide access to the platform.</li>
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
                  <li>The platform reserves the right to update these terms at any time.</li>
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