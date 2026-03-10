import React, { useEffect, useState } from "react";
import "../css/Landing.css";
import { Link, useNavigate } from "react-router-dom";
import Team from "../images/Team.png";
import Aboutus1 from "../images/Aboutus1.png";
import Project from "../images/Project.png";
import hhe from "../images/hhe.jpg";

export default function Landing() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (uid) {
      navigate("/userdash", { replace: true });
    }
  }, [navigate]);

  // Handle body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.classList.add('mobile-menu-open');
    } else {
      document.body.classList.remove('mobile-menu-open');
    }

    // Cleanup on unmount
    return () => {
      document.body.classList.remove('mobile-menu-open');
    };
  }, [mobileMenuOpen]);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false); // Close mobile menu after clicking
  };

  return (
    <div className="landing-container">
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div 
          className={`mobile-menu-overlay ${mobileMenuOpen ? 'active' : ''}`}
          onClick={closeMobileMenu}
        />
      )}

      <div className="landing-topbar">
        <div className="landing-logo">
          <p>FarmTech</p>
        </div>
        
        {/* Mobile Menu Toggle */}
        <div 
          className={`mobile-menu-toggle ${mobileMenuOpen ? 'active' : ''}`} 
          onClick={toggleMobileMenu}
          role="button"
          aria-label="Toggle mobile menu"
          aria-expanded={mobileMenuOpen}
        >
          <span></span>
          <span></span>
          <span></span>
        </div>
        
        <div className={`landing-header-button ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          <button
            className="landing-button-home"
            onClick={() => scrollToSection("home")}
          >
            Home
          </button>
          <button
            className="landing-button-about"
            onClick={() => scrollToSection("about-section")}
          >
            About Us
          </button>
          <button
            className="landing-button-project"
            onClick={() => scrollToSection("project")}
          >
            Project
          </button>
          <button
            className="landing-button-contact"
            onClick={() => scrollToSection("contact")}
          >
            Contact Us
          </button>
        </div>

        <div className="landing-contact">
          <Link to="/userlogin">
            <button className="landing-button-login">Login</button>
          </Link>
        </div>
      </div>

      <div className="landing-content">
    <section className="hero" id="home">
          <div className="hero-content">
            <h1>AGRICULTURE</h1>
            <p>Helping Farmers, Cultivating the Culture!</p>
          </div>
        </section>

        <section className="download-app" id="download">
          <div className="download-content">
            <div className="download-text">
              <h2>Download Our App</h2>
              <p>
                To fully experience this comprehensive farming system on your mobile device, 
                simply scan the QR code with your smartphone camera. Get instant access to 
                all our features wherever you are on your farm!
              </p>
              <div className="download-features">
                <div className="feature-item">
                  <span>Mobile-Optimized Interface</span>
                </div>
                <div className="feature-item">
                  <span>Real-time Crop Monitoring</span>
                </div>
                <div className="feature-item">
                  <span>Advanced Analytics</span>
                </div>
              </div>
            </div>
            <div className="qr-container">
              <div className="qr-code-wrapper">
                <img src="/farmerqr.png" alt="FarmTech App QR Code" className="qr-code" />
                <div className="qr-label">
                  <p>Scan with your camera</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="goal" id="about-section">
          <div className="goal-content">
            <div className="goal-image-container">
              <img src={hhe} alt="Goal Image" className="goal-image" />
            </div>
            <div className="goal-text">
              <h2>Our Goal</h2>
              <p>
                We are committed to empowering farmers by providing innovative solutions that enhance productivity, sustainability, and profitability. With a deep understanding of agriculture's challenges, we offer tailored resources, tools, and support
                to help farmers thrive in today's ever-changing landscape.
                Together, we cultivate growth, innovation, and a brighter future for farming communities everywhere.
              </p>
            </div>
          </div>
        </section>

        <section className="about" id="about">
          <div className="about-content">
            <div className="about-text">
              <h2>Our Team</h2>
              <p>
                Our dedicated team of agricultural experts, developers, and innovators work together to create solutions that make farming more efficient and sustainable. We bring years of experience in both technology and agriculture to help farmers succeed.
              </p>
              <p>
                With backgrounds in agronomy, software development, and business, our team understands the unique challenges farmers face and develops practical solutions that deliver real results.
              </p>
            </div>
            <div className="about-image">
              <img src={Team} alt="Our Team" />
            </div>
          </div>
        </section>

        <section className="about2" id="team">
          <div className="about2-content">
            <div className="about2-image">
              <img src={Aboutus1} alt="About FarmTech" />
            </div>
            <div className="about2-text">
              <h2>About FarmTech</h2>
              <p>
                FarmTech is a comprehensive agricultural management platform designed to revolutionize how farmers plan, monitor, and optimize their operations. We combine cutting-edge technology with practical farming wisdom.
              </p>
              <p>
                Our platform offers tools for lot monitoring, plant spacing calculator, and harvest monitoring, all designed to help farmers increase productivity while maintaining sustainable practices.
              </p>
            </div>
          </div>
        </section>

        <section className="project" id="project">
          <div className="project-content">
            <div className="project-text">
              <h2>Our Project</h2>
              <p>
                FarmTech represents the future of intelligent agriculture. Our platform integrates IoT sensors, Machine learning recommendation, and user-friendly interfaces to provide farmers with actionable insights for their operations.
              </p>
              <p>
                From soil monitoring to weather prediction, crop guides and techniques, our comprehensive suite of tools helps farmers make informed decisions that drive success and sustainability.
              </p>
            </div>
            <div className="project-image">
              <img src={Project} alt="FarmTech Project" />
            </div>
          </div>
        </section>

        <section className="contact" id="contact">
          <div className="contact-content">
            <h2>Contact Us</h2>
            <p>Feel free to reach out to us!</p>
            <p>Email: farmtechcapstone@gmail.com</p>
            <p>Phone: (+63) 456-7890</p>
          </div>
        </section>
      </div>
    </div>
  );
}
