// Cropguide

import React, { useState, useEffect, useMemo, useRef, useLayoutEffect } from "react";
import "../css/Userdash.css";
import "../css/DeviceTutorial.css";
import weather from "../images/cloudy.png";
import FarmBG from "../images/fa.jpg";
import Squash from "../images/kalabasa.jpg";
import Mustasa from "../images/mustasa.jpg";
import Eggplant from "../images/okra.jpg";
import Cabbage from "../images/cabbage.jpg";
import Tomato from "../images/tomato.jpg";
import Radish from "../images/labanos.jpg";
import Navbar from "../components/Navbar.jsx";
import { useNavigate } from "react-router-dom";
import { auth, realtimeDB } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { onValue, ref as dbRef } from "firebase/database";
import { FaArrowRight, FaCalendarAlt, FaChartBar, FaCompress, FaEye, FaFlask, FaMapMarkerAlt, FaSeedling, FaSun, FaThermometerHalf, FaTint, FaWind } from "react-icons/fa";
import { NotificationBell } from "../components/NotificationBell.jsx";
import UserNavbar from "../components/UserNavbar.jsx";
import { pushInAppNotification } from "../components/notificationStore.js";
import DeviceTutorialModal from "../components/DeviceTutorialModal.jsx";

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../firebase.js";

// Helpers for tutorial positioning
const getRect = (el) => (el ? el.getBoundingClientRect() : null);

// Tooltip Bubble with step number
function TipBubble({ rect, number, title, text, preferred = "right" }) {
  if (!rect) return null;

  const gap = 12;
  const placements = {
    right: { left: rect.right + gap, top: rect.top },
    left: { left: rect.left - 320 - gap, top: rect.top },
    bottom: { left: rect.left, top: rect.bottom + gap },
    top: { left: rect.left, top: rect.top - 140 - gap },
  };
  const pos = placements[preferred] || placements.right;

  return (
    <div
      style={{
        position: "fixed",
        left: Math.max(12, pos.left),
        top: Math.max(12, pos.top),
        maxWidth: 320,
        background: "rgba(20, 24, 20, 0.95)",
        color: "#fff",
        borderRadius: 14,
        padding: "14px 16px 14px 16px",
        zIndex: 10000,
        boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
        border: "1px solid rgba(255,255,255,0.08)",
        backdropFilter: "blur(2px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: "999px",
            background: "#4c6824",
            display: "grid",
            placeItems: "center",
            fontWeight: 800,
          }}
          aria-label={`Step ${number}`}
        >
          {number}
        </div>
        <div style={{ fontWeight: 700 }}>{title}</div>
      </div>
      <div style={{ fontSize: 14, lineHeight: 1.4, opacity: 0.95 }}>{text}</div>
    </div>
  );
}

// Highlight Box around target
function Highlight({ rect }) {
  if (!rect) return null;
  const padding = 8;
  return (
    <div
      style={{
        position: "fixed",
        left: rect.left - padding,
        top: rect.top - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
        borderRadius: 12,
        outline: "2px solid rgba(255,255,255,0.8)",
        boxShadow:
          "0 0 0 9999px rgba(0,0,0,0.5), 0 0 0 6px rgba(255,255,255,0.15)",
        zIndex: 9998,
        pointerEvents: "none",
        animation: "ftPulse 1.8s ease-in-out infinite",
      }}
    />
  );
}

const cropImageFallbacks = {
  squash: Squash,
  pumpkin: Squash,
  lettuce: Mustasa,
  mustard: Mustasa,
  eggplant: Eggplant,
  cabbage: Cabbage,
  tomato: Tomato,
  radish: Radish,
};

const getCropImage = (cropName) =>
  cropImageFallbacks[cropName.toLowerCase().trim()] || Squash;

// Placeholder soil values used for every barangay. Replace with real soil test data.
const DEFAULT_SOIL = { N: [45.0, 50.0], P: [20.0, 30.0], K: [100.0, 130.0], pH: [5.8, 6.4] };

// Coordinates are approximate. Verify on Google Maps for your actual farm sites.
const BARANGAYS = {
  "Bagong Nayon":  { lat: 14.6000, lon: 121.1450 },
  "Beverly Hills": { lat: 14.6100, lon: 121.1700 },
  Calawis:         { lat: 14.6300, lon: 121.2800 },
  Cupang:          { lat: 14.5750, lon: 121.1750 },
  Dalig:           { lat: 14.5700, lon: 121.2000 },
  "Dela Paz":      { lat: 14.5985, lon: 121.1620 },
  Inarawan:        { lat: 14.6300, lon: 121.2400 },
  Mambugan:        { lat: 14.5900, lon: 121.1700 },
  Mayamot:         { lat: 14.6150, lon: 121.1750 },
  "Munting Dilaw": { lat: 14.5900, lon: 121.1500 },
  "San Isidro":    { lat: 14.5870, lon: 121.1640 },
  "San Jose":      { lat: 14.5950, lon: 121.2050 },
  "San Juan":      { lat: 14.5700, lon: 121.1800 },
  "San Luis":      { lat: 14.5560, lon: 121.1600 },
  "San Roque":     { lat: 14.5860, lon: 121.1760 },
  "Santa Cruz":    { lat: 14.5800, lon: 121.2100 },
};

const DEFAULT_LOCATION = "Dela Paz";

// Crop recommendation API (hosted on Render)
const CROP_API_URL = "https://cropguide-api.onrender.com";

// Wait this long after the last sensor change before calling the API
const RECOMMENDATION_DEBOUNCE_MS = 1500;

const inRange = (value, [min, max]) => {
  const num = parseFloat(value);
  if (isNaN(num)) return false;
  const rangeWidth = max - min;
  const softMin = min - rangeWidth * 0.3;
  const softMax = max + rangeWidth * 0.3;
  return num >= softMin && num <= softMax;
};

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const pushBrowserNotification = (title, message) => {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body: message });
  }
};

const fireOncePerMinute = (key) => {
  const todayKey = `${new Date().toISOString().slice(0, 10)}-${key}`;
  const already = localStorage.getItem(todayKey);
  if (already === "1") return false;
  localStorage.setItem(todayKey, "1");
  return true;
};

export default function UserDash() {
  const [sensorData, setSensorData] = useState({ temperature: null, humidity: null, ph: null, timestamp: null });
  const [showDeviceTutorial, setShowDeviceTutorial] = useState(false);

  // true once the Firebase sign-in has finished; other effects wait for this
  const [authReady, setAuthReady] = useState(false);

  // Wake up the Render API as soon as the dashboard mounts (free tier sleeps when idle)
  useEffect(() => {
    fetch(`${CROP_API_URL}/health`).catch(() => {});
  }, []);

  useEffect(() => {
    let unsubscribe;
    let cancelled = false;

    const setupListener = async () => {
      try {
        if (!auth.currentUser) {
          await signInWithEmailAndPassword(auth, "sensoraccount@gmail.com", "Test123!");
        }
        if (cancelled) return;
        setAuthReady(true);

        const sensorRef = dbRef(realtimeDB, "sensor_data/realtime_data");

        unsubscribe = onValue(sensorRef, (snapshot) => {
          if (!snapshot.exists()) return;
          const root = snapshot.val();

          const flatTemp = root.temperature ?? root.temp ?? null;
          const flatHum = root.humidity ?? null;
          const flatPh = root.ph ?? root.soil ?? null;
          const flatTs = root.timestamp ?? null;

          let histTemp, histHum, histPh, histTs;
          const entries = Object.entries(root).filter(
            ([k, v]) => typeof v === "object" && /^\d{4}-\d{2}-\d{2}T/.test(k)
          );
          if (entries.length) {
            entries.sort((a, b) => a[0].localeCompare(b[0]));
            const [lastKey, lastVal] = entries[entries.length - 1];
            histTemp = lastVal.temperature ?? lastVal.temp ?? null;
            histHum = lastVal.humidity ?? null;
            histPh = lastVal.ph ?? lastVal.soil ?? null;
            histTs = lastVal.timestamp ?? lastKey ?? null;
          }

          setSensorData({
            temperature: flatTemp ?? histTemp ?? null,
            humidity: flatHum ?? histHum ?? null,
            ph: flatPh ?? histPh ?? null,
            timestamp: flatTs ?? histTs ?? null,
          });
        });
      } catch (e) {
        console.error("Realtime setup failed:", e);
      }
    };

    setupListener();
    return () => {
      cancelled = true;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const navigate = useNavigate();

  const [forecastData, setForecastData] = useState([]);
  const [recommendedCrops, setRecommendedCrops] = useState([]);
  const [cropsFromDB, setCropsFromDB] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATION);
  const [topRecommendations, setTopRecommendations] = useState([]);
  const [recommendationLoading, setRecommendationLoading] = useState(true);
  const [recommendationError, setRecommendationError] = useState(null);
  const [harvestRecords, setHarvestRecords] = useState([]);
  const [selectedRecommendedCrop, setSelectedRecommendedCrop] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [farmerName, setFarmerName] = useState("");

  // Date filter states
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [appliedDateRange, setAppliedDateRange] = useState(null);

  // Set Reminder UI state
  const [showSetTimeModal, setShowSetTimeModal] = useState(false);
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifTime, setNotifTime] = useState("");

  useEffect(() => {
    const checkAndNotifyCustom = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      const customNotifKey = `custom_notif_${h}:${m}`;
      const customNotif = localStorage.getItem(customNotifKey);
      if (customNotif && fireOncePerMinute(customNotifKey)) {
        const { title, message } = JSON.parse(customNotif);
        pushInAppNotification(title, message);
        pushBrowserNotification(title, message);
        localStorage.removeItem(customNotifKey);
      }
    };
    const id = setInterval(checkAndNotifyCustom, 1000);
    return () => clearInterval(id);
  }, []);

  const handleSetNotification = () => {
    if (!notifTitle || !notifMessage || !notifTime) {
      alert('Please fill in all fields');
      return;
    }
    const scheduledTime = new Date(notifTime);
    const now = new Date();

    if (scheduledTime <= now) {
      alert('Please select a future time');
      return;
    }
    const savedReminders = JSON.parse(localStorage.getItem('scheduled_reminders') || '[]');
    const newReminder = {
      id: Date.now(),
      title: notifTitle,
      message: notifMessage,
      time: notifTime
    };
    const [h, m] = notifTime.split(":").map(Number);
    const customNotifData = {
      title: notifTitle || "Custom Reminder",
      message: notifMessage || "This is your custom reminder.",
    };
    localStorage.setItem('scheduled_reminders', JSON.stringify([...savedReminders, newReminder]));
    localStorage.setItem(`custom_notif_${h}:${m}`, JSON.stringify(customNotifData));
    pushInAppNotification("Reminder Set!", "Your reminder has been scheduled.");
    setShowSetTimeModal(false);
    setNotifTitle('');
    setNotifMessage('');
    setNotifTime('');
  };

  // Ask for permission once on mount
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().catch(() => { });
      }
    }
  }, []);

  useEffect(() => {
    const checkAndNotify = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();

      if (h === 14 && m === 38 && fireOncePerMinute("14:38-water")) {
        const title = "Water your plants 💧";
        const loc = selectedLocation || "your area";
        const msg = `Good afternoon! Time to water the plants in ${loc}. (${formatTime(now)})`;

        pushInAppNotification(title, msg);
        pushBrowserNotification(title, msg);
      }

      if (h === 21 && m === 37 && fireOncePerMinute("21:37-fertilizer")) {
        const title = "Fertilizer time 🌿";
        const loc = selectedLocation || "your area";
        const msg = `Good evening! Apply fertilizer in ${loc}. (${formatTime(now)})`;

        pushInAppNotification(title, msg);
        pushBrowserNotification(title, msg);
      }
    };
    const id = setInterval(checkAndNotify, 1000);
    return () => clearInterval(id);
  }, [selectedLocation]);

  // ---------------------------
  // Refs for tutorial targets
  // ---------------------------
  const mainRootRef = useRef(null);
  const locationSelectRef = useRef(null);
  const currentWeatherRef = useRef(null);
  const forecastRef = useRef(null);
  const recommendationsRef = useRef(null);
  const filterRef = useRef(null);
  const titleRef = useRef(null);

  // ---------------------------
  // Tutorial state
  // ---------------------------
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [rects, setRects] = useState({});

  const steps = useMemo(() => [
    {
      key: "title",
      ref: titleRef,
      title: "Dashboard Overview",
      text:
        "Ito ang main dashboard. Makikita mo dito ang weather, forecast, crop recommendations, at harvest analytics sa isang tingin.",
      preferred: "right",
    },
    {
      key: "location",
      ref: locationSelectRef,
      title: "Step 1: Piliin ang Barangay",
      text:
        "Piliin ang iyong barangay sa Antipolo. Ito ang gagamiting base ng weather at soil data para sa recommendations.",
      preferred: "left",
    },
    {
      key: "weather",
      ref: currentWeatherRef,
      title: "Step 2: Suriin ang Kasalukuyang Weather",
      text:
        "Makikita dito ang temperatura, humidity, wind, pressure, at visibility. Real-time ito para sa napiling location.",
      preferred: "right",
    },
    {
      key: "forecast",
      ref: forecastRef,
      title: "Step 3: Tingnan ang 5-Day Forecast",
      text:
        "Makikita dito ang daily at nightly forecast. Mahalaga ito para sa pagplano ng taniman at watering schedule.",
      preferred: "left",
    },
    {
      key: "reco",
      ref: recommendationsRef,
      title: "Step 4: Best Crops Today",
      text:
        "Ito ang top crop recommendations batay sa sensor data (temp/humidity), date/season, at soil profile ng location mo.",
      preferred: "bottom",
    },
    {
      key: "summary",
      ref: filterRef,
      title: "Step 5: I-filter ang Harvest Summary",
      text:
        "Pumili ng petsa ng simula at katapusan para makita ang daily, monthly, at yearly harvest totals sa napiling saklaw.",
      preferred: "left",
    },
  ], []);

  useLayoutEffect(() => {
    if (!tourOpen) return;
    const computeRects = () => {
      const map = {};
      steps.forEach((step) => {
        map[step.key] = getRect(step.ref.current);
      });
      setRects(map);
    };
    computeRects();
    const onResize = () => computeRects();
    const onScroll = () => computeRects();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [steps, tourOpen, tourStep]);

  // User profile + harvest records (needs auth)
  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) {
      navigate("/", { replace: true });
      return;
    }
    if (!authReady) return;

    const fetchUserLocation = async () => {
      try {
        const ref = doc(db, "users", uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const user = snap.data();
          setFarmerName([user.firstName, user.lastName].filter(Boolean).join(" "));
          // Only accept a saved location if it's a valid barangay
          if (user.location && BARANGAYS[user.location]) {
            setSelectedLocation(user.location);
          }
        }
      } catch (error) {
        console.error("Failed to fetch user location:", error);
      }
    };

    const fetchHarvestRecords = async () => {
      try {
        const q = query(collection(db, "harvested_crops"), where("userId", "==", uid));
        const snap = await getDocs(q);
        const data = snap.docs.map((d) => d.data());
        setHarvestRecords(data);
      } catch (error) {
        console.error("Failed to fetch harvest records:", error);
      }
    };

    fetchHarvestRecords();
    fetchUserLocation();
  }, [navigate, authReady]);

  // ---------------------------------------------------------
  // Crop recommendation: re-runs whenever the live sensor
  // values or the location change (debounced).
  // ---------------------------------------------------------
  const { temperature: sTemp, humidity: sHum, ph: sPh } = sensorData;

  useEffect(() => {
    if (!authReady || !selectedLocation) return;

    // No sensor readings yet: keep showing "Loading..." until they arrive
    if (sTemp == null || sHum == null) return;

    let cancelled = false;

    const getCropRecommendation = async () => {
      try {
        setRecommendationError(null);

        const now = new Date();
        const phNum = parseFloat(sPh);
        const soil = Number.isNaN(phNum)
          ? DEFAULT_SOIL.pH.reduce((a, b) => a + b, 0) / DEFAULT_SOIL.pH.length
          : phNum;

        const body = {
          month: now.getMonth() + 1,
          day: now.getDate(),
          year: now.getFullYear(),
          temp: sTemp,
          humidity: sHum,
          soil: soil,
          location: selectedLocation || DEFAULT_LOCATION,
        };

        const cropResponse = await fetch(CROP_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!cropResponse.ok) {
          throw new Error(`Crop Recommendation API failed with status ${cropResponse.status}`);
        }

        const data = await cropResponse.json();
        // Ignore the response if newer sensor values already triggered a newer request
        if (!cancelled) setTopRecommendations(data.top_predictions || []);
      } catch (err) {
        if (!cancelled) setRecommendationError(err.message);
      } finally {
        if (!cancelled) setRecommendationLoading(false);
      }
    };

    // Debounce so rapid sensor updates don't spam the API
    const timer = setTimeout(getCropRecommendation, RECOMMENDATION_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [authReady, selectedLocation, sTemp, sHum, sPh]);

  const handleApplyFilters = (event) => {
    event.preventDefault();
    setAppliedDateRange({ from: filterFrom, to: filterTo });
  };

  const harvestSummary = useMemo(() => {
    const from = appliedDateRange ? new Date(`${appliedDateRange.from}T00:00:00`) : null;
    const to = appliedDateRange ? new Date(`${appliedDateRange.to}T23:59:59.999`) : null;
    const periodEnd = appliedDateRange ? new Date(`${appliedDateRange.to}T00:00:00`) : new Date();
    return harvestRecords.reduce((summary, record) => {
      const harvestedDate = new Date(record.harvestedDate);
      const kilos = Number(record.harvestedKilos) || 0;
      if (Number.isNaN(harvestedDate.getTime())) return summary;
      if (from && to && (harvestedDate < from || harvestedDate > to)) return summary;
      summary.rangeTotal += kilos;
      if (harvestedDate.toDateString() === periodEnd.toDateString()) summary.daily += kilos;
      if (
        harvestedDate.getMonth() === periodEnd.getMonth() &&
        harvestedDate.getFullYear() === periodEnd.getFullYear()
      ) summary.monthly += kilos;
      if (harvestedDate.getFullYear() === periodEnd.getFullYear()) summary.yearly += kilos;
      return summary;
    }, { daily: 0, monthly: 0, yearly: 0, rangeTotal: 0 });
  }, [harvestRecords, appliedDateRange]);

  const visibleRecommendations = topRecommendations.length > 0
    ? topRecommendations
    : recommendedCrops.map((crop) => crop.name).filter(Boolean);

  // Crops collection (needs auth)
  useEffect(() => {
    if (!authReady) return;

    const fetchCropsFromDatabase = async () => {
      try {
        const snap = await getDocs(collection(db, "crops"));
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCropsFromDB(data);
      } catch (error) {
        console.error("Failed to fetch crops:", error);
      }
    };

    fetchCropsFromDatabase();
  }, [authReady]);

  // Weather (does not need Firebase auth)
  useEffect(() => {
    const fetchForecast = async () => {
      const { lat, lon } = BARANGAYS[selectedLocation] || BARANGAYS[DEFAULT_LOCATION];
      const apiKey = "5e22a0fb19754365c957743e9115427b";

      try {
        const forecastRes = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
        );
        const forecastJson = await forecastRes.json();
        if (!forecastRes.ok) console.error("Forecast failed:", forecastJson);

        if (forecastJson?.list) {
          const byDay = {};
          forecastJson.list.forEach((item) => {
            const key = item.dt_txt.slice(0, 10);
            (byDay[key] ||= []).push(item);
          });

          const daily = Object.values(byDay).map((items) => {
            const temps = items.map((i) => i.main.temp);
            const midday =
              items.find((i) => i.dt_txt.includes("12:00:00")) ||
              items[Math.floor(items.length / 2)];
            return {
              dt: midday.dt,
              temp: { day: Math.max(...temps), night: Math.min(...temps) },
              humidity: midday.main.humidity,
              weather: midday.weather,
            };
          });

          setForecastData(daily.slice(0, 5));
        }

        const currentRes = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
        );
        const currentJson = await currentRes.json();
        if (!currentRes.ok) console.error("Current weather failed:", currentJson);
        else setCurrentWeather(currentJson);
      } catch (error) {
        console.error("Error fetching weather:", error);
      }
    };

    if (selectedLocation) {
      fetchForecast();
    }
  }, [selectedLocation]);

  useEffect(() => {
    if (cropsFromDB.length === 0 || forecastData.length === 0 || !selectedLocation) return;

    const todayWeather = forecastData[0] || {};
    const temperature = todayWeather?.temp?.day ?? 30;
    const humidity = todayWeather?.humidity ?? 70;
    const rainfall = todayWeather?.rain ?? 1200;
    const soil = DEFAULT_SOIL;

    const matches = cropsFromDB.filter((crop) => {
      const parsedCrop = {
        ...crop,
        N: parseFloat(crop.N),
        P: parseFloat(crop.P),
        K: parseFloat(crop.K),
        ph: parseFloat(crop.ph),
        temperature: parseFloat(crop.temperature),
        humidity: parseFloat(crop.humidity),
        rainfall: parseFloat(crop.rainfall),
      };

      return (
        inRange(parsedCrop.N, soil.N) &&
        inRange(parsedCrop.P, soil.P) &&
        inRange(parsedCrop.K, soil.K) &&
        inRange(parsedCrop.ph, soil.pH) &&
        inRange(parsedCrop.temperature, [temperature - 10, temperature + 10]) &&
        inRange(parsedCrop.humidity, [humidity - 10, humidity + 10]) &&
        inRange(parsedCrop.rainfall, [rainfall - 200, rainfall + 200])
      );
    });

    setRecommendedCrops(matches);
  }, [cropsFromDB, forecastData, selectedLocation]);

  // ---------------------------
  //  RENDER
  // ---------------------------
  return (
    <>
      <div className="userdash-layout" ref={mainRootRef}>
        <Navbar />
        <div className="userdash-main-content">
          <header className="dashboard-hero" style={{ "--hero-image": `url(${FarmBG})` }}>
            <div className="dashboard-hero-copy">
              <p className="dashboard-eyebrow">Your farm today</p>
              <h1 className="userdash-title" ref={titleRef}>
                Kamusta sa Kalabasa,<br />{farmerName || "Magsasaka"}!
              </h1>
              <p className="dashboard-subtitle">Here's your farm's latest data and recommendation.</p>
            </div>

            <div className="dashboard-actions">
              <div className="userdash-location" ref={locationSelectRef}>
                <FaMapMarkerAlt aria-hidden="true" />
                <select
                  name="location"
                  id="location"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  aria-label="Farm location"
                >
                  {Object.keys(BARANGAYS).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="dashboard-utility-actions">
                <span className="dashboard-account-name">{farmerName || "Farmer"}</span>
                <NotificationBell />
                <UserNavbar />
              </div>
              {!tourOpen && (
                <div className="dashboard-tutorial-buttons">
                  <button
                    type="button"
                    onClick={() => { setTourOpen(true); setTourStep(0); }}
                    className="dashboard-tutorial-trigger"
                  >
                    Start Tutorial
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeviceTutorial(true)}
                    className="dashboard-tutorial-trigger dashboard-device-trigger"
                  >
                    Device Tutorial
                  </button>
                </div>
              )}
              {/* Set Reminder Modal (reuses confirm overlay styles) */}
              {showSetTimeModal && (
                <div
                  className="userdash-notif-confirm-overlay"
                  onClick={() => setShowSetTimeModal(false)}
                >
                  <div
                    className="userdash-notif-confirm-modal"
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Set Reminder"
                  >
                    <h3 className="userdash-notif-title">Set Custom Reminder</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10, textAlign: "left" }}>
                      <label>Title:</label>
                      <input
                        type="text"
                        value={notifTitle}
                        onChange={(e) => setNotifTitle(e.target.value)}
                        placeholder="e.g., Water Plants"
                      />
                      <label>Message:</label>
                      <textarea
                        value={notifMessage}
                        onChange={(e) => setNotifMessage(e.target.value)}
                        placeholder="e.g., Time to water the tomatoes."
                        rows={3}
                      />
                      <label>Time:</label>
                      <input
                        type="time"
                        value={notifTime}
                        onChange={(e) => setNotifTime(e.target.value)}
                        required
                      />
                    </div>
                    <div className="userdash-notif-confirm-btns" style={{ marginTop: 16 }}>
                      <button className="userdash-notif-confirm-btn-yes" onClick={handleSetNotification}>
                        Set Reminder
                      </button>
                      <button className="userdash-notif-confirm-btn-cancel" onClick={() => setShowSetTimeModal(false)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </header>

          <div className="userdash-weather-content">
            <div className="userdash-weather-left" ref={currentWeatherRef}>
              <div className="weather-card-heading">
                <p>Current Weather</p>
                <span>Brgy. {selectedLocation || DEFAULT_LOCATION}, Antipolo, Rizal</span>
              </div>
              <div className="userdash-weather-info">
                <img
                  src={currentWeather?.weather?.[0]?.icon
                    ? `https://openweathermap.org/img/wn/${currentWeather.weather[0].icon}@2x.png`
                    : weather}
                  alt={currentWeather?.weather?.[0]?.description || "Current weather"}
                />
                <div className="userdash-info-text">
                  <h2>
                    {currentWeather ? Math.round(currentWeather.main.temp) : "--"}{" "}
                    <span>°C</span>
                  </h2>
                  <p>
                    {currentWeather ? currentWeather.weather[0].description : "Loading…"}
                  </p>
                </div>
              </div>

              {currentWeather && currentWeather.main && (
                <div className="userdash-weather-footer">
                  <div className="userdash-weather-row">
                    <div className="userdash-weather-details">
                      <h5><FaWind aria-hidden="true" />Wind</h5>
                      <p>{currentWeather.wind?.speed} m/s</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5><FaTint aria-hidden="true" />Humidity</h5>
                      <p>{currentWeather.main.humidity}%</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5><FaThermometerHalf aria-hidden="true" />Feels Like</h5>
                      <p>{Math.round(currentWeather.main.feels_like)}°C</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5><FaCompress aria-hidden="true" />Pressure</h5>
                      <p>{currentWeather.main.pressure} hPa</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5><FaEye aria-hidden="true" />Visibility</h5>
                      <p>{(currentWeather.visibility / 1000).toFixed(1)} km</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="userdash-weather-right" ref={forecastRef}>
              <div className="forecast-heading">
                <h3>5-Day Forecast</h3>
              </div>
              <div className="userdash-row-right">
                {forecastData.slice(0, 5).map((day, index) => {
                  const date = new Date(day.dt * 1000).toLocaleDateString("en-US", {
                    weekday: "short",
                  });
                  const iconUrl = `https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png`;
                  return (
                    <div className="userdash-right-details" key={`day-${index}`}>
                      <label>{date}</label>
                      <small>{new Date(day.dt * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small>
                      <img src={iconUrl} alt={day.weather[0].description} />
                      <p>{Math.round(day.temp.day)}° <span>{Math.round(day.temp.night)}°</span></p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="userdash-recommendation-content" ref={recommendationsRef}>
            <div className="recommendation-heading">
              <FaSeedling aria-hidden="true" />
              <div className="recommendation-heading-copy">
                <h2>Top 3 Recommended Crops</h2>
                <p className="recommendation-caption">Based on current temperature, humidity and soil pH</p>
              </div>
            </div>
            <div className="sensor-box" aria-label="Current field sensor readings">
              <div className="sensor-box-item">
                <FaThermometerHalf aria-hidden="true" />
                <div>
                  <small>Temperature</small>
                  <strong>{sensorData?.temperature ?? "--"}°C</strong>
                </div>
              </div>
              <div className="sensor-box-item">
                <FaTint aria-hidden="true" />
                <div>
                  <small>Humidity</small>
                  <strong>{sensorData?.humidity ?? "--"}%</strong>
                </div>
              </div>
              <div className="sensor-box-item">
                <FaFlask aria-hidden="true" />
                <div>
                  <small>Soil pH</small>
                  <strong>{sensorData?.ph ?? "--"}</strong>
                </div>
              </div>
              {sensorData?.timestamp && (
                <p className="sensor-box-updated">Updated {sensorData.timestamp}</p>
              )}
            </div>
            <div className="recommendation-results">
              {recommendationLoading && visibleRecommendations.length === 0 && <p>Loading...</p>}
              {recommendationError && visibleRecommendations.length === 0 && <p style={{ color: "red" }}>Error: {recommendationError}</p>}
              {!recommendationLoading && visibleRecommendations.length > 0 && (
                <div className="userdash-recommendations-grid">
                  {visibleRecommendations.slice(0, 3).map((cropName, index) => {
                    const cropDetails = cropsFromDB.find(
                      (c) => c.name?.toLowerCase().trim() === cropName.toLowerCase().trim()
                    ) || recommendedCrops.find(
                      (crop) => crop.name?.toLowerCase().trim() === cropName.toLowerCase().trim()
                    );
                    return (
                      <button
                        key={`${cropName}-${index}`}
                        className="recommended-crop-button"
                        onClick={() => cropDetails && setSelectedRecommendedCrop(cropDetails)}
                        aria-label={`View ${cropName} crop details`}
                      >
                        <span className="recommended-crop-main">
                          <img src={cropDetails?.image || getCropImage(cropName)} alt="" />
                          <span className="recommended-crop-copy">
                            <strong>{cropName}</strong>
                            <em>Highly Suitable</em>
                          </span>
                        </span>
                        <small className="recommended-crop-description">{cropDetails?.description || "A suitable crop for your current field conditions."}</small>
                        <span className="crop-card-action">View Details <FaArrowRight aria-hidden="true" /></span>
                      </button>
                    );
                  })}
                </div>
              )}
              {!recommendationLoading && !recommendationError && visibleRecommendations.length === 0 && (
                <p>No crop recommendations available for this location yet.</p>
              )}
            </div>
            {selectedRecommendedCrop && (
              <div className="crop-modal-overlay" onClick={() => setSelectedRecommendedCrop(null)}>
                <div className="crop-modal-card" onClick={(e) => e.stopPropagation()}>
                  <button
                    className="crop-modal-close"
                    onClick={() => setSelectedRecommendedCrop(null)}
                    aria-label="Close"
                  >
                    ×
                  </button>
                  <h1 className="crop-modal-title">{selectedRecommendedCrop.name}</h1>
                  <p className="crop-modal-desc">{selectedRecommendedCrop.description}</p>
                  <img
                    src={selectedRecommendedCrop.image || getCropImage(selectedRecommendedCrop.name)}
                    alt={selectedRecommendedCrop.name}
                    className="crop-modal-img"
                  />
                  <div className="crop-modal-footer">
                    <span>Fertilizer Type: {selectedRecommendedCrop.fertilizerType}</span>
                    <span>Fertilizer Amount: {selectedRecommendedCrop.fertilizerAmount}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <section className="harvest-summary" aria-labelledby="harvest-summary-title">
            <h2 id="harvest-summary-title"><FaSeedling aria-hidden="true" /> Harvest Summary</h2>
            <form className="harvest-summary-filter" ref={filterRef} onSubmit={handleApplyFilters}>
              <label htmlFor="harvest-filter-from">From date</label>
              <input
                id="harvest-filter-from"
                type="date"
                value={filterFrom}
                max={filterTo || undefined}
                onChange={(event) => setFilterFrom(event.target.value)}
                required
              />
              <label htmlFor="harvest-filter-to">To date</label>
              <input
                id="harvest-filter-to"
                type="date"
                value={filterTo}
                min={filterFrom || undefined}
                onChange={(event) => setFilterTo(event.target.value)}
                required
              />
              <button className="dashboard-filter-button" type="submit">Apply Filters</button>
            </form>
            {appliedDateRange && (
              <p className="harvest-summary-range-note">
                Selected Range Total includes all harvests in the date range. Monthly and yearly totals are limited to the To date’s month and year.
              </p>
            )}
            <div className="harvest-summary-grid">
              <article className="harvest-summary-item">
                <span className="harvest-summary-icon"><FaSun aria-hidden="true" /></span>
                <div><p>{appliedDateRange ? "Selected Range Total" : "Daily Total"}</p><strong>{(appliedDateRange ? harvestSummary.rangeTotal : harvestSummary.daily).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg</strong><small>{appliedDateRange ? `${appliedDateRange.from} to ${appliedDateRange.to}` : "Harvested today"}</small></div>
              </article>
              <article className="harvest-summary-item">
                <span className="harvest-summary-icon"><FaCalendarAlt aria-hidden="true" /></span>
                <div><p>Monthly Total</p><strong>{harvestSummary.monthly.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg</strong><small>{appliedDateRange ? `Through ${appliedDateRange.to}` : "This month"}</small></div>
              </article>
              <article className="harvest-summary-item">
                <span className="harvest-summary-icon"><FaChartBar aria-hidden="true" /></span>
                <div><p>Yearly Total</p><strong>{harvestSummary.yearly.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg</strong><small>{appliedDateRange ? `Through ${appliedDateRange.to}` : "This year"}</small></div>
              </article>
            </div>
          </section>
        </div>
      </div> {/* End userdash-layout */}
      <DeviceTutorialModal
        open={showDeviceTutorial}
        onClose={() => setShowDeviceTutorial(false)}
      />
      {/* ---------------------------
            TUTORIAL OVERLAY UI
          --------------------------- */}
      {tourOpen && (
        <>
          <div
            className="userdash-tutorial-controls"
            role="group"
            aria-label="Tutorial Controls"
          >
            <button
              onClick={() => setTourOpen(false)}
              className="userdash-tutorial-btn userdash-tutorial-btn-skip"
              aria-label="Skip tutorial"
            >
              Skip
            </button>
            <button
              onClick={() => setTourStep((s) => Math.max(0, s - 1))}
              className="userdash-tutorial-btn userdash-tutorial-btn-back"
              disabled={tourStep === 0}
              aria-label="Previous"
            >
              Back
            </button>
            <div className="userdash-tutorial-step">
              {tourStep + 1} / {steps.length}
            </div>
            <button
              onClick={() => {
                if (tourStep === steps.length - 1) setTourOpen(false);
                else setTourStep((s) => Math.min(steps.length - 1, s + 1));
              }}
              className="userdash-tutorial-btn userdash-tutorial-btn-next"
              aria-label="Next"
            >
              {tourStep === steps.length - 1 ? "Finish" : "Next"}
            </button>
          </div>

          <Highlight rect={rects[steps[tourStep].key]} />

          <TipBubble
            rect={rects[steps[tourStep].key]}
            number={tourStep + 1}
            title={steps[tourStep].title}
            text={steps[tourStep].text}
            preferred={steps[tourStep].preferred}
          />
        </>
      )}
    </>
  );
}