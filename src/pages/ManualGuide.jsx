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

import Landingpage1 from "../images/1.png";
import LoginPage2 from "../images/2.png";
import ForgotPassword3 from "../images/3.png";
import RegisterPage4 from "../images/4.png";
import Dashboard1 from "../images/5.png";
import Dashboard2 from "../images/6.png";
import Notif from "../images/7.png";
import ClearNotif from "../images/8.png";
import Profile from "../images/9.png";
import Dashboard3 from "../images/10.png";
import CropRecords from "../images/11.png";
import CropManagement from "../images/12.png";
import CropManagement2 from "../images/13.png";
import SaveLot from "../images/14.png";
import Harvest from "../images/15.png";
import History from "../images/16.png";
import Guides1 from "../images/17.png";
import Guides2 from "../images/18.png";
import GuidePage19 from "../images/19.png";
import GuidePage20 from "../images/20.png";
import GuidePage21 from "../images/21.png";

function ManualGuide() {
  const [activeChapter, setActiveChapter] = useState(0);
  const [showChapters, setShowChapters] = useState(false);
  const [showFaqs, setShowFaqs] = useState(false);

  const chapters = [
  {
    title: "Landing Page",
    image: Landingpage1,
    description: "This is the main entry point of the platform, where users can learn about the website and its purpose. (Ito ang pangunahing pahina ng platform kung saan maaaring malaman ng mga user ang tungkol sa website at layunin nito.)",
    button: "Start",
  },
  {
    title: "Login Page",
    image: LoginPage2,
    description: "This is where registered users log in using their credentials. (Dito nagla-log in ang mga rehistradong user gamit ang kanilang mga kredensyal.)",
    button: "Next",
  },
  {
    title: "Forgot Password Page",
    image: ForgotPassword3,
    description: "Allows users to recover access to their accounts by resetting their forgotten passwords. (Dito maaaring mabawi ng mga user ang access sa kanilang account sa pamamagitan ng pagpapalit ng nakalimutang password.)",
    button: "Next",
  },
  {
    title: "Sign Up Page",
    image: RegisterPage4,
    description: "Allows new users to create an account to access the platform. (Dito maaaring gumawa ng account ang mga bagong user upang magamit ang platform.)",
    button: "Next",
  },
  {
    title: "Home Dashboard",
    image: Dashboard1,
    description: "Displays the user's farm information, current weather conditions, and recommended crops. (Ipinapakita rito ang impormasyon tungkol sa sakahan, kasalukuyang lagay ng panahon, at mga inirerekomendang pananim.)",
    button: "Next",
  },
  {
    title: "Location Selection",
    image: Dashboard2,
    description: "Allows users to select their barangay to view location-based weather information. (Dito maaaring piliin ng mga user ang kanilang barangay upang makita ang impormasyon tungkol sa lagay ng panahon sa kanilang lugar.)",
    button: "Next",
  },
  {
    title: "Device Tutorial",
    image: Notif,
    description: "Provides visual instructions on how to properly use and position the soil sensor device. (Nagbibigay rito ng mga visual na tagubilin kung paano gamitin at ilagay nang tama ang soil sensor device.)",
    button: "Next",
  },
  {
    title: "Weather and Notifications",
    image: ClearNotif,
    description: "Displays the current weather conditions, five-day weather forecast, and notifications for scheduled reminders. (Ipinapakita rito ang kasalukuyang lagay ng panahon, limang araw na weather forecast, at mga notification para sa mga itinakdang paalala.)",
    button: "Next",
  },
  {
    title: "Recommended Crops and Harvest Summary",
    image: Profile,
    description: "Presents real-time sensor readings, recommended crops based on current environmental conditions, and a summary of recorded harvests. (Ipinapakita rito ang real-time sensor readings, mga inirerekomendang pananim batay sa kasalukuyang kondisyon ng kapaligiran, at buod ng mga naitalang ani.)",
    button: "Next",
  },
  {
    title: "Custom Reminder",
    image: Dashboard3,
    description: "Allows users to create personalized reminders for their farming activities. (Dito maaaring gumawa ang mga user ng mga personal na paalala para sa kanilang mga gawaing pangsakahan.)",
    button: "Next",
  },
  {
    title: "Clear Notifications",
    image: CropRecords,
    description: "Displays a confirmation message before removing all existing notifications. (Ipinapakita rito ang mensahe ng kumpirmasyon bago burahin ang lahat ng kasalukuyang notification.)",
    button: "Next",
  },
  {
    title: "Profile Page",
    image: CropManagement,
    description: "Displays the user's account information and allows them to manage their personal details and account security. (Ipinapakita rito ang impormasyon ng account ng user at nagbibigay-daan upang pamahalaan ang kanilang personal na detalye at seguridad ng account.)",
    button: "Next",
  },
  {
    title: "Crop Details",
    image: CropManagement2,
    description: "Provides detailed information about a selected crop, including its description and fertilizer requirements. (Nagbibigay rito ng detalyadong impormasyon tungkol sa napiling pananim, kabilang ang paglalarawan at mga kinakailangan nitong pataba.)",
    button: "Next",
  },
  {
    title: "Harvest Summary",
    image: SaveLot,
    description: "Presents the total recorded harvest weight summarized daily, monthly, and yearly. (Ipinapakita rito ang kabuuang timbang ng mga naitalang ani kada araw, buwan, at taon.)",
    button: "Next",
  },
  {
    title: "Crop Records",
    image: Harvest,
    description: "Displays the user's recorded farm lots, including their crop types, lot sizes, growing periods, and planting status. (Ipinapakita rito ang mga naitalang lote ng sakahan, kabilang ang uri ng pananim, lawak ng lupain, tagal ng pagtatanim, at status nito.)",
    button: "Next",
  },
  {
    title: "Add a New Lot",
    image: History,
    description: "Allows users to register a new farm lot by providing its name, crop type, and land size. (Dito maaaring magrehistro ang mga user ng bagong lote ng sakahan sa pamamagitan ng paglalagay ng pangalan, uri ng pananim, at lawak ng lupain.)",
    button: "Next",
  },
  {
    title: "Crop Record Details",
    image: Guides1,
    description: "Displays the detailed information of a selected farm lot, including crop details, planting date, and recorded modifications. (Ipinapakita rito ang detalyadong impormasyon ng napiling lote ng sakahan, kabilang ang detalye ng pananim, petsa ng pagtatanim, at mga naitalang pagbabago.)",
    button: "Next",
  },
  {
    title: "Crop Record Management",
    image: Guides2,
    description: "Allows users to manage their crop records, update planting information, track harvests, and maintain their farm lot records. (Dito maaaring pamahalaan ng mga user ang kanilang crop records, i-update ang impormasyon sa pagtatanim, subaybayan ang mga naaning pananim, at ayusin ang mga talaan ng kanilang mga lote.)",
    button: "Next",
  },
  {
    title: "Crop Guide",
    image: GuidePage19,
    description: "Provides a collection of crop guides organized by category to help users find information about different types of crops. (Naglalaman ito ng mga gabay tungkol sa iba't ibang pananim na nakaayos ayon sa kategorya upang madaling makahanap ng impormasyon ang mga user.)",
    button: "Next",
  },
  {
    title: "System Guide",
    image: GuidePage20,
    description: "Provides an overview of how the system works, from collecting sensor data to processing information and generating crop recommendations. (Ipinapakita rito kung paano gumagana ang system, mula sa pagkolekta ng sensor data hanggang sa pagproseso ng impormasyon at pagbibigay ng mga rekomendasyon sa pananim.)",
    button: "Next",
  },
  {
    title: "System Guide Resources",
    image: GuidePage21,
    description: "Provides additional resources to help users understand the system and learn how to operate it properly. (Nagbibigay ito ng karagdagang impormasyon upang mas maunawaan ng mga user ang system at matutuhan kung paano ito gamitin nang tama.)",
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