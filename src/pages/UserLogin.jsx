import React, { useState, useEffect } from "react";
import "../css/UserLogin.css";
import { Link, useNavigate } from "react-router-dom";
import { FaEnvelope, FaEye, FaEyeSlash, FaLock, FaUser, FaUsers } from "react-icons/fa";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../firebase.js";
import logo from "../images/soflogo.png";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
  doc,
  getDoc,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

export default function UserLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (uid) navigate("/userdash", { replace: true });
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      const userSnap = await getDoc(doc(db, "users", user.uid));
      if (!userSnap.exists()) {
        await signOut(auth);
        return Swal.fire({
          icon: "error",
          title: "No Profile Found",
          text: "Please register first.",
        });
      }
      const profile = userSnap.data();
      const status = profile.status || "Pending";

      if (status === "Pending") {
        await signOut(auth);
        return Swal.fire({
          icon: "info",
          title: "Pending Approval",
          text: "Your account is still pending approval. Please check back later.",
        });
      }
        if (status === "Denied") {
        await signOut(auth);
        
        // Get denial reason and date if available
        const denialReason = profile.denialReason || "No specific reason provided";
        const denialDate = profile.denialDate ? 
          profile.denialDate.toDate().toLocaleDateString() : 
          "Date not available";
        
        return Swal.fire({
          icon: "error",
          title: "Account Denied",
          html: `
            <div style="text-align: left; margin: 20px 0;">
              <p><strong>Your account application has been denied.</strong></p>
              <br>
              <p><strong>Reason:</strong> ${denialReason}</p>
              <p><strong>Date:</strong> ${denialDate}</p>
              <br>
              <p>If you believe this is an error or would like to appeal this decision, please contact our administrator:</p>
              <br>
              <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #007bff;">
                <p><strong>📧 Administrator Contact:</strong></p>
                <p style="margin: 5px 0; color: #007bff; font-weight: 600;">Contact our administrator</p>
              </div>
              <br>
              <p style="font-size: 14px; color: #666;">
                Please include your registered email address and any relevant information when contacting the administrator.
              </p>
            </div>
          `,
          width: '500px',
          confirmButtonText: 'Contact Administrator',
          showCancelButton: true,
          cancelButtonText: 'Close',
          confirmButtonColor: '#007bff',
          cancelButtonColor: '#6c757d',
        }).then((result) => {
          if (result.isConfirmed) {
            // Open email client with pre-filled information
            const subject = encodeURIComponent('Account Denial Appeal');
            const body = encodeURIComponent(`Dear Administrator,

I am writing to appeal the denial of my account application.

Account Details:
- Email: ${email}
- Denial Reason: ${denialReason}
- Denial Date: ${denialDate}

Please review my application and let me know if there are any steps I can take to resolve this issue.

Thank you for your time and consideration.

Best regards,
${profile.firstName} ${profile.lastName}`);
            
            window.location.href = `mailto:farmtechcapstone@gmail.com?subject=${subject}&body=${body}`;
          }
        });
      }


      localStorage.setItem("user_uid", user.uid);
      await addDoc(collection(db, "farmer_log"), {
        userId: user.uid,
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        activity: "Farmer login on website",
        date: serverTimestamp(),
      });

      navigate("/userdash");
    } catch (error) {
      console.error("Login error:", error);
      let title = "Login failed";
      let text = "Missing or insufficient permissions.";
      let icon = "error";

      switch (error.code) {
        case "auth/user-not-found":
          title = "No User Found";
          text = "Please register first.";
          break;
        case "auth/wrong-password":
          title = "Wrong Password";
          text = "Please try again.";
          break;
        case "auth/invalid-email":
          title = "Invalid Email";
          text = "Please check your email format.";
          break;
      }

      Swal.fire({
        icon,
        iconHtml: '<span class="userlogin-swal-cross">×</span>',
        title,
        text,
        confirmButtonText: "OK",
        buttonsStyling: false,
        customClass: {
          popup: "userlogin-swal-popup",
          title: "userlogin-swal-title",
          htmlContainer: "userlogin-swal-text",
          confirmButton: "userlogin-swal-confirm",
        },
        width: 480,
      });
    }
  };

  return (
    <div className="userlogin-container">
      <header className="userlogin-header">
        <Link className="userlogin-brand" to="/" aria-label="Home">
          <img src={logo} alt="Logo" />
        </Link>
        <p className="userlogin-tagline">Better Data. Healthier Crops. A sustainable Future.</p>
      </header>

      <main className="userlogin-main" style={{marginTop:"-100px"}}>
        <section className="userlogin-intro" aria-label="Welcome">
          <p className="userlogin-eyebrow">Welcome to</p>
          <h1><span>Crops</span><strong>Guide</strong></h1>
          <p className="userlogin-motto" style={{color:"White"}}>Smart Agriculture, Greater Harvest</p>
          <p className="userlogin-description" style={{color:"White"}}>
            Track your farm's data, get personalized recommendation, and make better decisions for a healthier and more productive harvest.
          </p>
        </section>

        <section className="userlogin-panel" aria-label="Account login">
          <div className="userlogin-tabs" aria-label="Account options">
            <div className="userlogin-tab userlogin-tab-active" aria-current="page">
              <FaUser aria-hidden="true" />
              <span>Login</span>
            </div>
            <span className="userlogin-tab-divider" aria-hidden="true" />
            <Link className="userlogin-tab" to="/register">
              <FaUsers aria-hidden="true" />
              <span>Sign Up</span>
            </Link>
          </div>

          <div className="userlogin-panel-content">
            <h2>Welcome Back!</h2>
            <p className="userlogin-panel-subtitle">Sign in to continue to your CropsGuide account.</p>
            <form onSubmit={handleLogin}>
              <label className="userlogin-field">
                <FaEnvelope aria-hidden="true" />
                <input
                  type="email"
                  placeholder="Your Email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="userlogin-field">
                <FaLock aria-hidden="true" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Your Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  className="userlogin-password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                </button>
              </label>
              <div className="userlogin-options">
                <label className="userlogin-remember">
                  <input type="checkbox" />
                  <span>Remember Me</span>
                </label>
                <Link to="/forgot">Forgot Password?</Link>
              </div>
              <button type="submit" className="userlogin-login-btn">Login <span aria-hidden="true">→</span></button>
            </form>
            <p className="userlogin-noaccount">
              Don't have an account? <Link to="/register">Sign Up</Link>
            </p>
          </div>
        </section>
      </main>

      <div className="userlogin-landscape" aria-hidden="true">
        <span className="userlogin-sun" />
        <span className="userlogin-hill userlogin-hill-back" />
        <span className="userlogin-hill userlogin-hill-front" />
      </div>
    </div>
  );
}
