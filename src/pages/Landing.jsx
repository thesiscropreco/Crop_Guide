import React, { useEffect, useState } from "react";
import "../css/Landing.css";
import "../css/LandingReference.css";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowRight, FaCheck, FaCloud, FaCommentDots, FaEnvelope, FaFacebookF, FaLeaf, FaListUl, FaMapMarkerAlt, FaPaperPlane, FaPhone, FaSeedling, FaUser, FaUsers, FaWifi, FaBullseye, FaSun } from "react-icons/fa";
import farmField from "../images/FarmBG.png";
import farmStory from "../images/hhe.jpg";
import heroImage from "../images/LogInBG.jpg";
import logo from "../images/soflogo.png";

const teamMembers = [
  { name: "Jose Mari L. Martinez", role: "Leader", initials: "JM" },
  { name: "Jassen Mhae I. Aratea", role: "Designer", initials: "JA" },
  { name: "Allysa Rainne P. Bombales", role: "Designer", initials: "AB" },
  { name: "Karylle P. Fernandez", role: "Designer", initials: "KF" },
  { name: "Sofia Shyrielle D. Paraan", role: "Designer", initials: "SP" },
];

const workflow = [
  { title: "Sensor", icon: FaWifi, description: "Collects accurate field data." },
  { title: "IoT Device", icon: FaSun, description: "Connects sensors to the platform." },
  { title: "Cloud & Data Analysis", icon: FaCloud, description: "Turns readings into useful insights." },
  { title: "Crop Recommendation", icon: FaSeedling, description: "Supports better growing decisions." },
];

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

  const toggleMobileMenu = () => setMobileMenuOpen((isOpen) => !isOpen);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false);
  };

  const handleContactSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const subject = encodeURIComponent(formData.get("subject"));
    const body = encodeURIComponent(
      `Name: ${formData.get("name")}\nEmail: ${formData.get("email")}\nPhone: ${formData.get("phone") || "Not provided"}\n\n${formData.get("message")}`,
    );
    window.location.href = `mailto:farmtechcapstone@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <div className="cg-landing">
      <section className="cg-hero" id="home" style={{ "--hero-image": `url(${heroImage})` }}>
        {mobileMenuOpen && <button className="cg-menu-scrim" type="button" aria-label="Close navigation" onClick={closeMobileMenu} />}
        <header className="cg-nav">
          <Link className="cg-brand" to="/" aria-label="CropsGuide home">
            <img src={logo} alt="CropsGuide" />
          </Link>
          <button className={`cg-menu-toggle${mobileMenuOpen ? " is-open" : ""}`} type="button" onClick={toggleMobileMenu} aria-label="Toggle navigation" aria-expanded={mobileMenuOpen}>
            <span /><span /><span />
          </button>
          <nav className={`cg-nav-links${mobileMenuOpen ? " is-open" : ""}`} aria-label="Main navigation">
            <button type="button" onClick={() => scrollToSection("home")}>Home</button>
            <button type="button" onClick={() => scrollToSection("about-section")}>About Us</button>
            <button type="button" onClick={() => scrollToSection("project")}>Project</button>
            <button type="button" onClick={() => scrollToSection("contact")}>Contact Us</button>
          </nav>
          <Link className="cg-login-link" to="/userlogin"><FaUsers aria-hidden="true" /> <span>Login</span></Link>
        </header>

        <div className="cg-hero-copy">
          <p className="cg-kicker">Smart Agriculture, Greater Harvest</p>
          <h1>Smarter Monitoring<br />for Healthier Crops</h1>
          <p className="cg-hero-description">CropsGuide is an IoT-based agriculture monitoring and crop recommendation system that helps farmers make informed decisions, optimize resources, and achieve better harvests.</p>
          <button className="cg-primary-link" type="button" onClick={() => scrollToSection("project")}>Explore Our Project </button>
        </div>
        <span className="cg-hero-caption">A clearer view of every growing season</span>
      </section>

      <main>
        <section className="cg-about" id="about-section">
          <div className="cg-about-banner" style={{ "--about-image": `url(${farmStory})` }}>
            <div className="cg-about-banner-copy">
              <h2>About CropsGuide</h2>
              <p>CropGuide is an IoT-based agriculture monitoring and crop recommendation system developed by five Information Technology students at Rizal Technological University (RTU)  to support farmers in Antipolo.</p>
            </div>
          </div>
          <div className="cg-section-inner cg-about-content">
            <div className="cg-about-copy">
              <div className="cg-section-heading">
                <span className="cg-heading-icon"><FaSeedling aria-hidden="true" /></span>
                <h2>What We Do</h2>
              </div>
              <p>We help farmers monitor their growing conditions, manage crop and lot records, and get practical crop recommendations in one connected platform.</p>
            </div>
            <img className="cg-about-image" src={farmField} alt="Rows of crops growing in a farm" />
          </div>
        </section>

        <section className="cg-how" aria-labelledby="cg-how-title">
          <div className="cg-section-inner">
            <div className="cg-section-heading">
              <span className="cg-heading-icon"><FaLeaf aria-hidden="true" /></span>
              <h2 id="cg-how-title">How It Works</h2>
            </div>
            <div className="cg-flow">
              {workflow.map(({ title, icon: Icon, description }, index) => (
                <React.Fragment key={title}>
                  <article className="cg-flow-step">
                    <span className="cg-flow-icon">{React.createElement(Icon, { "aria-hidden": true })}</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </article>
                  {index < workflow.length - 1 && <FaArrowRight className="cg-flow-arrow" aria-hidden="true" />}
                </React.Fragment>
              ))}
            </div>
            <div className="cg-goals-grid" id="project">
              <section className="cg-goals-column" aria-labelledby="cg-goals-title">
                <div className="cg-section-heading"><FaBullseye aria-hidden="true" /><h2 id="cg-goals-title">Project Goals</h2></div>
                <ul className="cg-goal-list">
                  <li><FaCheck aria-hidden="true" /><span>Make crop and lot records easier to manage.</span></li>
                  <li><FaCheck aria-hidden="true" /><span>Help farmers monitor growing conditions.</span></li>
                  <li><FaCheck aria-hidden="true" /><span>Support informed, sustainable farm decisions.</span></li>
                </ul>
              </section>
              <section className="cg-goals-column" aria-labelledby="cg-benefits-title">
                <div className="cg-section-heading"><FaLeaf aria-hidden="true" /><h2 id="cg-benefits-title">Benefits</h2></div>
                <div className="cg-benefits-image" role="img" aria-label="Green farm with crops ready for harvest" style={{ "--benefit-image": `url(${farmStory})` }} />
              </section>
            </div>
          </div>
        </section>

        <section className="cg-team" id="team">
          <div className="cg-section-inner">
            <div className="cg-section-heading"><FaUsers aria-hidden="true" /><h2>Our Team</h2></div>
            <div className="cg-team-grid">
              {teamMembers.map((member) => (
                <article className="cg-team-member" key={member.name}>
                  <div className="cg-team-avatar" aria-hidden="true">{member.initials}</div>
                  <h3>{member.name}</h3>
                  <p>{member.role}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="cg-contact" id="contact">
          <div className="cg-contact-banner" style={{ "--contact-image": `url(${heroImage})` }}>
            <div className="cg-contact-banner-copy">
              <h2>We’d Love to Hear<br />from you.</h2>
              <p>Have questions, suggestions, or need support?<br />Feel free to reach out to us. We’re here to help!</p>
            </div>
          </div>
          <div className="cg-section-inner cg-contact-inner">
            <div className="cg-contact-card cg-contact-info">
              <h2>Get In Touch</h2>
              <div className="cg-contact-details">
                      <a href="mailto:thesiscropreco@gmail.com">
                        <FaEnvelope aria-hidden="true" />
                        <span>
                          <strong>Email Us</strong>
                          <small>thesiscropreco@gmail.com</small>
                        </span>
                      </a>               
                       <a href="tel:+63456907890"><FaPhone aria-hidden="true" /><span><strong>Call us</strong><small>+63 456 7890</small></span></a>
                <div><FaMapMarkerAlt aria-hidden="true" /><span><strong>Visit Us</strong><small>Rizal Technological University<br />Boni Campus, Mandaluyong City</small></span></div>
              </div>
            </div>
            <form className="cg-contact-card cg-contact-form" onSubmit={handleContactSubmit}>
              <h2><FaPaperPlane aria-hidden="true" />Send Us a Message</h2>
              <div className="cg-contact-fields">
                <label className="cg-contact-field">
                  <span className="cg-visually-hidden">Your Name</span>
                  <FaUser aria-hidden="true" />
                  <input type="text" name="name" placeholder="Your Name" aria-label="Your Name" required />
                </label>
                <label className="cg-contact-field">
                  <span className="cg-visually-hidden">Your Email</span>
                  <FaEnvelope aria-hidden="true" />
                  <input type="email" name="email" placeholder="Your Email" aria-label="Your Email" required />
                </label>
                <label className="cg-contact-field cg-contact-field-wide">
                  <span className="cg-visually-hidden">Phone Number (optional)</span>
                  <FaPhone aria-hidden="true" />
                  <input type="tel" name="phone" placeholder="Phone Number (optional)" aria-label="Phone Number (optional)" />
                </label>
                <label className="cg-contact-field cg-contact-field-wide">
                  <span className="cg-visually-hidden">Subject</span>
                  <FaListUl aria-hidden="true" />
                  <input type="text" name="subject" placeholder="Subject" aria-label="Subject" required />
                </label>
                <label className="cg-contact-field cg-contact-field-wide cg-contact-message">
                  <span className="cg-visually-hidden">Your Message</span>
                  <FaCommentDots aria-hidden="true" />
                  <textarea name="message" placeholder="Your Message..." aria-label="Your Message" required />
                </label>
                <button className="cg-contact-submit cg-contact-field-wide" type="submit"><FaPaperPlane aria-hidden="true" />Send Message</button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="cg-footer">
        <Link to="/" className="cg-footer-brand"><img src={logo} alt="CropsGuide" style={{width:"100%"}}/></Link>
        <p>Smart Agriculture <span>•</span> Better Harvest <span>•</span> A Suitable Future</p>
        <div className="cg-footer-social"><a href="https://facebook.com" aria-label="Facebook"><FaFacebookF /></a><a href="mailto:farmtechcapstone@gmail.com" aria-label="Email"><FaEnvelope /></a></div>
      </footer>
    </div>
  );
}
