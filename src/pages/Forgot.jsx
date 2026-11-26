import React, { useState } from "react";
import "../css/Forgot.css";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase";
import { Link } from "react-router-dom";
import { FaArrowRight, FaEnvelope } from "react-icons/fa";
import logo from "../images/soflogo.png";

export default function Forgot() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");

    const handlePasswordReset = async (event) => {
        event.preventDefault();
        if (!email.trim()) {
            setMessage("Please enter your email address.");
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email);
            setMessage("A password reset link has been sent to your email.");
        } catch (error) {
            console.error("Error sending password reset email:", error);
            if (error.code === "auth/user-not-found") {
                setMessage("No user found with this email address.");
            } else if (error.code === "auth/invalid-email") {
                setMessage("Invalid email address. Please try again.");
            } else {
                setMessage("An error occurred. Please try again later.");
            }
        }
    };

    return (
        <main className="forgot-container" style={{display:"flex"}}>
            <header className="forgot-header" >
                <Link className="forgot-brand" to="/userlogin" aria-label="Back to login">
                    <img src={logo} alt="CropsGuide" />
                </Link>
                <p className="forgot-tagline">Better Data. Healthier Crops. A sustainable Future.</p>
            </header>

            <div className="forgot-main">
                <section className="forgot-intro" aria-labelledby="forgot-title" style={{marginTop:"200px"}}>
                    <p className="forgot-eyebrow">Forgot Password</p>
                    <h1 id="forgot-title">Reset Your<br />Password</h1>
                    <p className="forgot-description">
                        Don’t worry! It happens. Enter your email address and we’ll send you a link to reset your password.
                    </p>
                </section>

                <section className="forgot-panel" aria-labelledby="forgot-panel-title" style={{marginRight:"150px"}}>
                    <div className="forgot-icon" aria-hidden="true"><FaEnvelope /></div>
                    <h2 id="forgot-panel-title">Enter your Email Address</h2>
                    <p className="forgot-panel-subtitle">We’ll send you a password reset link to your email</p>

                    <form className="forgot-form" onSubmit={handlePasswordReset}>
                        <label className="forgot-email-field">
                            <FaEnvelope aria-hidden="true" /> 
                            <input
                                type="email"
                                placeholder="Email Address"
                                autoComplete="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                            />
                        </label>
                        <button className="forgot-reset-btn" type="submit">
                            Send Reset Link 
                        </button>
                    </form>

                    {message && <p className="forgot-message" role="status">{message}</p>}
                    <p className="forgot-login-link">Remember your password? <Link to="/userlogin">Login</Link></p>
                </section>
            </div>
        </main>
    );
}