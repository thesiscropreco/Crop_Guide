import React, { useState, useEffect } from "react";
import "../css/UserLogin.css";
import { Link, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../firebase.js";
import logo from "../images/newlogo.png";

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
                <p style="margin: 5px 0; color: #007bff; font-weight: 600;">farmtechcapstone@gmail.com</p>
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
            const subject = encodeURIComponent('Account Denial Appeal - FarmTech Dashboard');
            const body = encodeURIComponent(`Dear Administrator,

I am writing to appeal the denial of my FarmTech account application.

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
      let text = error.message;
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

      Swal.fire({ icon, title, text });
    }
  };

  return (
    <div className="userlogin-container">
      <div className="userlogin-left">
        <div className="userlogin-title-container" />
        <div className="userlogin-left-content">
          <h1>Hi there!</h1>
          <p>Welcome to FarmTech. Farmer's Dashboard</p>
          <form onSubmit={handleLogin}>
            <div className="userlogin-left-input">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
                        <div className="userlogin-forgot">
              <Link to="/forgot">
                <span>Forgot Password?</span>
              </Link>
            </div>
            <div className="userlogin-button">
              <button type="submit" className="userlogin-login-btn">
                Log In
              </button>
            </div>
          </form>
          <div className="userlogin-noaccount">
            <p>
              Don't have an account?{" "}
              <Link to="/register">
                <span>Click Here</span>
              </Link>
            </p>
          </div>
          
        </div>
      </div>
      <div className="userlogin-right-content">
        <div className="userlogin-logo-container">
          <img
            src={logo}
            alt="FarmTech Logo"
            className="userlogin-logo"
          />
          
        </div>
      </div>
    </div>
  );
}
