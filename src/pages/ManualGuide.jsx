import React, { useState } from "react";
import {
  FaArrowRight,
  FaBroadcastTower,
  FaCloud,
  FaCog,
  FaQuestionCircle,
  FaSeedling,
  FaWifi,
} from "react-icons/fa";

import Navbar from "../components/Navbar";
import "../css/ManualGuide.css";
import { NotificationBell } from "../components/NotificationBell.jsx";
import UserNavbar from "../components/UserNavbar.jsx";

// Import all images
import Landingpage1 from "../images/newLanding1.png";
import LoginPage2 from "../images/newLogin2.png";
import ForgotPassword3 from "../images/newForgot3.png";
import RegisterPage4 from "../images/newRegister4.png";
import Dashboard1 from "../images/newDashboard5.png";
import Dashboard2 from "../images/newDashboard2_6.png";
import Notif from "../images/newNotif_7.png";
import ClearNotif from "../images/newClearNotif_8.png";
import Profile from "../images/newProfile_9.png";
import Dashboard3 from "../images/newDashboard3_10.png";
import CropRecords from "../images/newCropRecords_11.png";
import CropManagement from "../images/newCropManagement12.png"; 
import CropManagement2 from "../images/newCropManagement2_13.png";
import SaveLot from "../images/newSaveLot14.png";
import Harvest from "../images/newHarvest15.png";
import History from "../images/newHistory16.png";
import Guides1 from "../images/newGuides17.png";
import Guides2 from "../images/newGuides2_18.png";

function ManualGuide() {
  const [activeChapter, setActiveChapter] = useState(0);
  const [showChapters, setShowChapters] = useState(false);
  const [showFaqs, setShowFaqs] = useState(false);

  const chapters = [
  {
    title: "Landing Page",
    image: Landingpage1,
    description: `
This is the main entry point of the platform. It allows users to navigate to login or registration. (Ito ang pangunahing pahina ng platform at hinahayaan ang mga user na mag-log in o magparehistro.)
    `,
    button: "Start",
  },
  {
    title: "Login Page",
    image: LoginPage2,
    description: `
This is where registered users log in using their credentials. (Dito nagla-log in ang mga rehistradong user gamit ang kanilang mga kredensyal.)
    `,
    button: "Next",
  },
  {
    title: "Forgot Password Page",
    image: ForgotPassword3,
    description: `
Allows users to reset their password if forgotten by sending a reset link to their email. (Pinapayagan ang mga user na i-reset ang kanilang password sa pamamagitan ng link na ipapadala sa kanilang email.)
    `,
    button: "Next",
  },
  {
    title: "Register Page",
    image: RegisterPage4,
    description: `
This is where new users can sign up by filling in personal details and agreeing to the terms. (Dito maaaring mag-sign up ang mga bagong user sa pamamagitan ng paglalagay ng kanilang mga detalye at pagsang-ayon sa mga tuntunin.)
    `,
    button: "Next",
  },
  {
    title: "Dashboard Overview",
    image: Dashboard1,
    description: `
Displays a summary of weather, crop recommendations, and navigation shortcuts. (Ipinapakita ang buod ng panahon, mga mungkahing pananim, at mga navigation shortcut.)
    `,
    button: "Next",
  },
  {
    title: "Dashboard (Forecast and Insights)",
    image: Dashboard2,
    description: `
Shows the 10-day weather forecast, best crop to plant, and statistical charts of harvests. (Ipinapakita ang 10-araw na forecast, pinakamainam na pananim, at mga chart ng ani.)
    `,
    button: "Next",
  },
  {
    title: "Notifications",
    image: Notif,
    description: `
Displays recent notifications such as harvest alerts or crop updates. (Ipinapakita ang mga kamakailang abiso tulad ng mga alerto sa ani o mga update ng pananim.)
    `,
    button: "Next",
  },
  {
    title: "Clear Notifications",
    image: ClearNotif,
    description: `
Allows users to clear all read or old notifications. (Pinapayagan ang mga user na i-clear ang lahat ng mga nabasang notipikasyon.)
    `,
    button: "Next",
  },
  {
    title: "Profile Page",
    image: Profile,
    description: `
Shows user information, logout button, and profile management. (Ipinapakita ang impormasyon ng user, logout button, at profile management.)
    `,
    button: "Next",
  },
  {
    title: "Dashboard Charts and Data",
    image: Dashboard3,
    description: `
Visualizes the daily harvest and top harvested crops through interactive charts. (Ipinapakita ang araw-araw na ani at mga pangunahing pananim sa pamamagitan ng mga interactive chart.)
    `,
    button: "Next",
  },
  {
    title: "Crop Records",
    image: CropRecords,
    description: `
Allows farmers to record, calculate ROI, and monitor earnings and losses from harvests. (Pinapayagan ang mga magsasaka na mag-record at mag-monitor ng kita at pagkalugi mula sa ani.)
    `,
    button: "Next",
  },
  {
    title: "Crop Management Page",
    image: CropManagement,
    description: `
Displays the list of lots, their crops, size, and status. (Ipinapakita ang listahan ng mga lote, pananim, sukat, at katayuan nito.)
    `,
    button: "Next",
  },
  {
    title: "Lot View Page",
    image: CropManagement2,
    description: `
Shows detailed view of a selected lot and allows adding modifications or marking as harvested. (Ipinapakita ang detalyadong view ng napiling lote at pinapayagan ang pagdaragdag ng mga pagbabago o pagmarka bilang inani.)
    `,
    button: "Next",
  },
  {
    title: "Save Lot Page",
    image: SaveLot,
    description: `
Lets the user save new lot details including crop type, lot name, and planting date. (Hinahayaan ang user na i-save ang mga detalye ng bagong lote kabilang ang uri ng pananim, pangalan, at petsa ng pagtatanim.)
    `,
    button: "Next",
  },
  {
    title: "Harvest Page",
    image: Harvest,
    description: `
Records harvest details, including quantity, date, and crop yield. (Ire-record dito ang mga detalye ng ani tulad ng dami, petsa, at kabuuang ani.)
    `,
    button: "Next",
  },
  {
    title: "History Page",
    image: History,
    description: `
Displays the full history of planted and harvested crops for tracking progress. (Ipinapakita ang buong kasaysayan ng mga itinanim at inaning pananim upang masubaybayan ang progreso.)
    `,
    button: "Next",
  },
  {
    title: "Guides Page 1",
    image: Guides1,
    description: `
Provides agricultural tips and visual guides for various crops. (Nagbibigay ng mga tip at visual na gabay sa pagtatanim ng iba’t ibang pananim.)
    `,
    button: "Next",
  },
  {
    title: "Guides Page 2",
    image: Guides2,
    description: `
Continuation of the agricultural guide with more crop information and maintenance techniques. (Pagpapatuloy ng gabay sa pagsasaka na may karagdagang impormasyon at teknik sa pag-aalaga ng pananim.)
    `,
    button: "Finish",
  },
];


  const nextChapter = () => {
    if (activeChapter < chapters.length - 1) {
      setActiveChapter(activeChapter + 1);
    }
  };

  const prevChapter = () => {
    if (activeChapter > 0) {
      setActiveChapter(activeChapter - 1);
    }
  };

  const handleDone = () => {
    setActiveChapter(0);
    setShowChapters(false);
  };

  return (
    <div className="manual-layout">
      <Navbar />
      <div className="manual-container no-sidebar">
        <div className="manual-header">
          <div className="manual-header-copy">
            <h1 className="manual-page-title">System Guide</h1>
            <p>Learn how our IoT system works and how to use the different features for smarter farming.</p>
          </div>
          <div className="manual-header-actions">
            <NotificationBell />
            <UserNavbar />
          </div>
        </div>

        {showChapters ? (
          <div className="manual-content">
            <button className="manual-back-button" onClick={() => setShowChapters(false)}>
              Back to System Guide
            </button>
            <div className="progress-dots" aria-label={`Chapter ${activeChapter + 1} of ${chapters.length}`}>
              {chapters.map((_, index) => (
                <span
                  key={index}
                  className={`dot ${index === activeChapter ? "active" : ""}`}
                />
              ))}
            </div>
            <div className="chapter-slide">
              <h2 className="chapter-title">{chapters[activeChapter].title}</h2>
              <div className="chapter-image">
                <img
                  src={chapters[activeChapter].image}
                  alt={chapters[activeChapter].title}
                />
              </div>
              <p className="chapter-description">
                {chapters[activeChapter].description}
              </p>
              <div className="chapter-footer">
                {activeChapter > 0 && (
                  <button className="nav-btn" onClick={prevChapter}>
                    Previous
                  </button>
                )}
                {activeChapter < chapters.length - 1 ? (
                  <button className="start-btn" onClick={nextChapter}>
                    {chapters[activeChapter].button}
                  </button>
                ) : (
                  <button className="start-btn" onClick={handleDone}>
                    Done
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <main className="manual-overview">
            <section className="system-flow" aria-label="How the farm system works">
              <div className="system-flow-step">
                <span className="system-flow-icon"><FaBroadcastTower aria-hidden="true" /></span>
                <h2>Sensor</h2>
                <p>Collects real-time conditions from your farm.</p>
              </div>
              <FaArrowRight className="system-flow-arrow" aria-hidden="true" />
              <div className="system-flow-step">
                <span className="system-flow-icon"><FaWifi aria-hidden="true" /></span>
                <h2>IoT Device</h2>
                <p>Sends field readings to the system.</p>
              </div>
              <FaArrowRight className="system-flow-arrow" aria-hidden="true" />
              <div className="system-flow-step">
                <span className="system-flow-icon"><FaCloud aria-hidden="true" /></span>
                <h2>Cloud &amp; Data Analysis</h2>
                <p>Organizes data to help you understand farm conditions.</p>
              </div>
              <FaArrowRight className="system-flow-arrow" aria-hidden="true" />
              <div className="system-flow-step">
                <span className="system-flow-icon"><FaSeedling aria-hidden="true" /></span>
                <h2>Crop Recommendation</h2>
                <p>Offers crop suggestions based on available conditions.</p>
              </div>
            </section>

            <section className="manual-resource-grid" aria-label="System guide resources">
              <article className="manual-resource-card">
                <FaCog className="manual-resource-icon" aria-hidden="true" />
                <div>
                  <h2>Device Setup</h2>
                  <p>Learn how to use the platform, manage your farm records, and review crop information.</p>
                  <button
                    className="manual-resource-button"
                    onClick={() => {
                      setActiveChapter(0);
                      setShowChapters(true);
                    }}
                  >
                    View Setup Guide <FaArrowRight aria-hidden="true" />
                  </button>
                </div>
              </article>
              <article className="manual-resource-card">
                <FaQuestionCircle className="manual-resource-icon" aria-hidden="true" />
                <div>
                  <h2>FAQs</h2>
                  <p>Find quick answers about sensor data, crop guides, and managing your farm records.</p>
                  <button
                    className="manual-resource-button"
                    onClick={() => setShowFaqs((visible) => !visible)}
                    aria-expanded={showFaqs}
                    aria-controls="manual-faq-list"
                  >
                    {showFaqs ? "Hide FAQs" : "View FAQs"} <FaArrowRight aria-hidden="true" />
                  </button>
                </div>
              </article>
            </section>

            {showFaqs && (
              <section className="manual-faq-list" id="manual-faq-list" aria-label="Frequently asked questions">
                <article>
                  <h3>Where can I see my farm sensor readings?</h3>
                  <p>Open the Home dashboard to view available temperature, humidity, and soil pH readings.</p>
                </article>
                <article>
                  <h3>How do I find information about a crop?</h3>
                  <p>Open Crop Guide, then search for a crop or choose a category to browse its guide.</p>
                </article>
                <article>
                  <h3>Where can I manage lots and harvests?</h3>
                  <p>Use Crop Records to add or update lots, record harvests, and review their history.</p>
                </article>
              </section>
            )}
          </main>
        )}
      </div>
    </div>
  );
}

export default ManualGuide;