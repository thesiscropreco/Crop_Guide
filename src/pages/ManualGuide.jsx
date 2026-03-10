import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
// Tinanggal ang FaBell
// import { FaBell } from "react-icons/fa";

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
  const navigate = useNavigate();

  const chapters = [
  {
    title: "Landing Page",
    image: Landingpage1,
    description: `
This is the main entry point of FarmTech. It introduces the platform and allows users to navigate to login or registration. (Ito ang pangunahing pahina ng FarmTech. Ipinapakilala nito ang platform at hinahayaan ang mga user na mag-log in o magparehistro.)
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
This is where new users can sign up for a FarmTech account by filling in personal details and agreeing to the terms. (Dito maaaring mag-sign up ang mga bagong user sa pamamagitan ng paglalagay ng kanilang mga detalye at pagsang-ayon sa mga tuntunin.)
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

  // Function for Done button - resets to first chapter
  const handleDone = () => {
    setActiveChapter(0); // Reset to first chapter (Getting Started)
  };

  return (
    <div className="manual-layout">
      <Navbar />
      <div className="manual-container no-sidebar">
        {/* Header Section */}
        <div className="manual-header">
          <div className="manual-header-content">
            <h2 className="manual-page-title">Manual Guide</h2>
            <div className="header-right">
              <NotificationBell />
              <UserNavbar />
            </div>
          </div>
        </div>
        <div className="manual-content">
          {/* Progress Dots */}
          <div className="progress-dots">
            {chapters.map((_, index) => (
              <span
                key={index}
                className={`dot ${index === activeChapter ? "active" : ""}`}
              ></span>
            ))}
          </div>

          {/* Static Chapter (no animation) */}
          <div className="chapter-slide">
            <h2 className="chapter-title">{chapters[activeChapter].title}</h2>

            {/* Image */}
            <div className="chapter-image">
              <img
                src={chapters[activeChapter].image}
                alt={chapters[activeChapter].title}
              />
            </div>

            {/* Description */}
            <p className="chapter-description">
              {chapters[activeChapter].description}
            </p>

            {/* Buttons */}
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
                // Done button - returns to first chapter
                <button className="start-btn" onClick={handleDone}>
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManualGuide;