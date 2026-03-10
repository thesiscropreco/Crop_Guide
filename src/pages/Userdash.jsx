import React, { useState, useEffect, useMemo, useRef, useLayoutEffect } from "react";
import "../css/Userdash.css";
import weather from "../images/cloudy.png";
import Navbar from "../components/Navbar.jsx";
import { useNavigate } from "react-router-dom";
import { auth, realtimeDB } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { ref as dbRef, get as dbGet } from "firebase/database";
import { FaBell } from "react-icons/fa";
import { NotificationBell } from "../components/NotificationBell.jsx";
import UserNavbar from "../components/UserNavbar.jsx";

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../firebase.js";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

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

const pieColors = ["#4c6824", "#88a453", "#c8d6af", "#f4e285", "#f7b05b"];

export default function UserDash() {
  const [sensorData, setSensorData] = useState({ temperature: null, humidity: null, ph: null, timestamp: null });

  useEffect(() => {
    let unsubscribe;
    const setupListener = async () => {
      try {
        await signInWithEmailAndPassword(auth, "gravillojerome18@gmail.com", "12345678");
        const { onValue } = await import("firebase/database");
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
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const navigate = useNavigate();

  const [showModal, setShowModal] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [forecastData, setForecastData] = useState([]);
  const [recommendedCrops, setRecommendedCrops] = useState([]);
  const [cropsFromDB, setCropsFromDB] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [topRecommendations, setTopRecommendations] = useState([]);
  const [recommendationLoading, setRecommendationLoading] = useState(true);
  const [recommendationError, setRecommendationError] = useState(null);
  const [harvestRecords, setHarvestRecords] = useState([]);
  const [filterPeriod, setFilterPeriod] = useState("Daily");
  const [selectedRecommendedCrop, setSelectedRecommendedCrop] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);

  // Date filter states
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  // 🔔 Notifications
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  // Set Reminder UI state
  const [showSetTimeModal, setShowSetTimeModal] = useState(false);
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifTime, setNotifTime] = useState("");
  const [reminderTime, setReminderTime] = useState("");

  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // 🔔 helper function para sa in-app notifications
  const pushInAppNotification = (title, message, setNotifications, setUnreadCount) => {
    setNotifications((prev) => [
      {
        id: Date.now(),
        title,
        message,
        time: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
    setUnreadCount((prev) => prev + 1);
  };

  // 🔔 helper function para sa browser notification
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

  const checkAndNotify = () => {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();

    if (h === 14 && m === 38 && fireOncePerMinute("14:38-water")) {
      const title = "Water your plants 💧";
      const loc = selectedLocation || "your area";
      const msg = `Good afternoon! Time to water the plants in ${loc}. (${formatTime(now)})`;

      pushInAppNotification(title, msg, setNotifications, setUnreadCount);
      pushBrowserNotification(title, msg);
    }

    if (h === 21 && m === 37 && fireOncePerMinute("21:37-fertilizer")) {
      const title = "Fertilizer time 🌿";
      const loc = selectedLocation || "your area";
      const msg = `Good evening! Apply fertilizer in ${loc}. (${formatTime(now)})`;

      pushInAppNotification(title, msg, setNotifications, setUnreadCount);
      pushBrowserNotification(title, msg);
    }
  };

  useEffect(() => {
    const checkAndNotifyCustom = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      const customNotifKey = `custom_notif_${h}:${m}`;
      const customNotif = localStorage.getItem(customNotifKey);
      if (customNotif && fireOncePerMinute(customNotifKey)) {
        const { title, message } = JSON.parse(customNotif);
        pushInAppNotification(title, message, setNotifications, setUnreadCount);
        pushBrowserNotification(title, message);
        localStorage.removeItem(customNotifKey);
      }
    };
    const id = setInterval(checkAndNotifyCustom, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const savedReminder = localStorage.getItem("croprecords_reminder_time");
    if (savedReminder) {
    }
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
    pushInAppNotification("Reminder Set!", "Your reminder has been scheduled.", setNotifications, setUnreadCount);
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

  // Interval checker every 15s so sakto sa minuto kahit naka-idle
  useEffect(() => {
    const id = setInterval(checkAndNotify, 1000);
    return () => clearInterval(id);
  }, [selectedLocation]);

  // Mark read when panel opens
  useEffect(() => {
    if (isNotifOpen) setUnreadCount(0);
  }, [isNotifOpen]);

  // ---------------------------
  // Refs for tutorial targets
  // ---------------------------
  const mainRootRef = useRef(null);
  const locationSelectRef = useRef(null);
  const currentWeatherRef = useRef(null);
  const forecastRef = useRef(null);
  const recommendationsRef = useRef(null);
  const filterRef = useRef(null);
  const barChartRef = useRef(null);
  const pieChartRef = useRef(null);
  const titleRef = useRef(null);

  // ---------------------------
  // Tutorial state
  // ---------------------------
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [rects, setRects] = useState({});

  const steps = [
    {
      key: "title",
      ref: titleRef,
      title: "Dashboard Overview",
      text:
        "Ito ang main dashboard. Makikita mo dito ang weather, forecast, crop recommendations, at harvest analytics sa isang tingin.",
      preferred: "right",
      arrowFrom: "title",
      arrowTo: "location",
    },
    {
      key: "location",
      ref: locationSelectRef,
      title: "Step 1: Piliin ang Location",
      text:
        "Piliin ang iyong lungsod/munisipyo. Ito ang gagamiting base ng weather at soil data para sa recommendations.",
      preferred: "left",
      arrowFrom: "location",
      arrowTo: "weather",
    },
    {
      key: "weather",
      ref: currentWeatherRef,
      title: "Step 2: Suriin ang Kasalukuyang Weather",
      text:
        "Makikita dito ang temperatura, humidity, wind, pressure, at visibility. Real-time ito para sa napiling location.",
      preferred: "right",
      arrowFrom: "weather",
      arrowTo: "forecast",

    },
    {
      key: "forecast",
      ref: forecastRef,
      title: "Step 3: Tingnan ang 10-Day Forecast",
      text:
        "I-scroll ang daily at nightly forecast. Mahalaga ito para sa pagplano ng taniman at watering schedule.",
      preferred: "left",
      arrowFrom: "forecast",
      arrowTo: "reco",
    },
    {
      key: "reco",
      ref: recommendationsRef,
      title: "Step 4: Best Crops Today",
      text:
        "Ito ang top crop recommendations batay sa sensor data (temp/humidity), date/season, at soil profile ng location mo.",
      preferred: "bottom",
      arrowFrom: "reco",
      arrowTo: "filter",
    },
    {
      key: "filter",
      ref: filterRef,
      title: "Step 5: Piliin ang Period Filter",
      text:
        "Puwede mong i-filter ang harvest analytics by Daily/Weekly/Monthly/Yearly para makita ang performance per period.",
      preferred: "left",
      arrowFrom: "filter",
      arrowTo: "bar",

    },
    {
      key: "bar",
      ref: barChartRef,
      title: "Step 6: Total Harvested",
      text:
        "Bar chart ng na-harvest per crop sa napiling period. Tinutulungan kang makita kung aling crops ang pinakamarami.",
      preferred: "right",
      arrowFrom: "bar",
      arrowTo: "pie",
    },
    {
      key: "pie",
      ref: pieChartRef,
      title: "Step 7: Top 5 Harvested Crops",
      text:
        "Pie chart ng top 5 crops sa period. Gamitin ito para magdesisyon kung ano ang itatanim at kailan mag-harvest.",
      preferred: "left",
      arrowFrom: "bar",
      arrowTo: "pie",
    },
  ];

  const computeRects = () => {
    const map = {};
    steps.forEach((s) => {
      map[s.key] = getRect(s.ref.current);
    });
    setRects(map);
  };

  useLayoutEffect(() => {
    if (!tourOpen) return;
    computeRects();
    const onResize = () => computeRects();
    const onScroll = () => computeRects();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [tourOpen, tourStep]);

  const locationSoilData = {
    Alfonso: { N: [44.6, 49.6], P: [19.2, 29.2], K: [91.3, 121.3], pH: [5.9, 6.5] },
    Amadeo: { N: [44.2, 49.2], P: [17.9, 27.9], K: [111.7, 141.7], pH: [5.5, 6.1] },
    Bacoor: { N: [51.1, 56.1], P: [15.9, 25.9], K: [76.0, 106.0], pH: [5.9, 6.5] },
    Carmona: { N: [46.3, 51.3], P: [17.2, 27.2], K: [102.5, 132.5], pH: [5.9, 6.5] },
    "Cavite City": { N: [44.4, 49.4], P: [22.6, 32.6], K: [110.8, 140.8], pH: [5.8, 6.4] },
    Dasmariñas: { N: [44.6, 49.6], P: [20.3, 30.3], K: [123.2, 153.2], pH: [5.7, 6.3] },
    "General Emilio Aguinaldo": { N: [43.0, 48.0], P: [22.1, 32.1], K: [124.6, 154.6], pH: [5.7, 6.3] },
    "General Mariano Alvarez": { N: [45.4, 50.4], P: [22.7, 32.7], K: [78.8, 108.8], pH: [6.4, 7.0] },
    "General Trias": { N: [51.1, 56.1], P: [26.9, 36.9], K: [95.0, 125.0], pH: [5.8, 6.4] },
    Imus: { N: [42.5, 47.5], P: [20.3, 30.3], K: [87.3, 117.3], pH: [5.3, 5.9] },
    Indang: { N: [44.7, 49.7], P: [24.1, 34.1], K: [109.4, 139.4], pH: [6.4, 7.0] },
    Kawit: { N: [43.3, 48.3], P: [19.1, 29.1], K: [119.5, 149.5], pH: [6.1, 6.7] },
    Magallanes: { N: [45.6, 50.6], P: [22.0, 32.0], K: [117.2, 147.2], pH: [5.3, 5.9] },
    Maragondon: { N: [51.2, 56.2], P: [29.6, 39.6], K: [96.5, 126.5], pH: [5.3, 5.9] },
    Mendez: { N: [45.5, 50.5], P: [29.9, 39.9], K: [110.2, 140.2], pH: [5.3, 5.9] },
    Naic: { N: [43.5, 48.5], P: [20.2, 30.2], K: [116.9, 146.9], pH: [6.1, 6.7] },
    Noveleta: { N: [46.2, 51.2], P: [19.0, 29.0], K: [83.6, 113.6], pH: [5.9, 6.5] },
    Rosario: { N: [43.5, 48.5], P: [22.7, 32.7], K: [110.1, 140.1], pH: [5.6, 6.2] },
    Silang: { N: [45.4, 50.4], P: [21.2, 31.2], K: [96.5, 126.5], pH: [6.2, 6.8] },
    Tagaytay: { N: [44.6, 49.6], P: [18.2, 28.2], K: [77.7, 107.7], pH: [6.5, 7.1] },
    Tanza: { N: [42.7, 47.7], P: [25.7, 35.7], K: [114.2, 144.2], pH: [5.6, 6.2] },
    Ternate: { N: [50.2, 55.2], P: [15.8, 25.8], K: [109.0, 139.0], pH: [5.4, 6.0] },
    "Trece Martires": { N: [47.8, 52.8], P: [18.6, 28.6], K: [120.0, 150.0], pH: [5.4, 6.0] },
    Owase: { N: [42.5, 47.5], P: [25.4, 35.4], K: [93.5, 123.5], pH: [5.4, 6.0] },
  };

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) {
      navigate("/", { replace: true });
      return;
    }

    const fetchUserLocation = async () => {
      try {
        const ref = doc(db, "users", uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const user = snap.data();
          if (user.location) {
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
  }, [navigate]);

  useEffect(() => {
    const getCropRecommendation = async () => {
      try {
        await signInWithEmailAndPassword(auth, "gravillojerome18@gmail.com", "12345678");
        const sensorRef = dbRef(realtimeDB, "sensor_data/realtime_data");
        const snapshot = await dbGet(sensorRef);

        if (!snapshot.exists()) {
          throw new Error("No sensor data found!");
        }

        const sensorData = snapshot.val();
        const temperature = sensorData?.temperature;
        const humidity = sensorData?.humidity;

        if (temperature == null || humidity == null) {
          throw new Error("Temperature or Humidity data missing in Firebase");
        }

        const location = selectedLocation || "Naic";
        const now = new Date();

        const soilDataByCity = {
          Naic: { N: [10, 20], P: [15, 25], K: [20, 30], pH: [6.0, 6.5] },
          Dasmariñas: { N: [12, 22], P: [18, 28], K: [24, 34], pH: [6.2, 6.7] },
        };

        const citySoil = soilDataByCity[location] ?? soilDataByCity["Dasmariñas"];

        const n = citySoil.N.reduce((a, b) => a + b, 0) / citySoil.N.length;
        let soil = null;
        if (sensorData && sensorData.ph != null) {
          soil = parseFloat(sensorData.ph);
        } else {
          soil = citySoil.pH.reduce((a, b) => a + b, 0) / citySoil.pH.length;
        }

        const body = {
          month: now.getMonth() + 1,
          day: now.getDate(),
          year: now.getFullYear(),
          temp: temperature,
          humidity: humidity,
          soil: soil,
          location: location,
        };

        const cropResponse = await fetch(
          "https://farmtechv2-api-820557987243.asia-southeast1.run.app",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        );

        if (cropResponse.ok) {
          const data = await cropResponse.json();
          setTopRecommendations(data.top_predictions || []);
        } else {
          throw new Error(`Crop Recommendation API failed with status ${cropResponse.status}`);
        }
      } catch (err) {
        setRecommendationError(err.message);
      } finally {
        setRecommendationLoading(false);
      }
    };

    if (selectedLocation) {
      getCropRecommendation();
    }
  }, [selectedLocation]);

  // Filtering logic for date range
  const handleApplyFilters = () => {
    setFilterPeriod("Custom");
    // You can add your own filtering logic here if needed
  };

  const aggregatedHarvestData = useMemo(() => {
    const now = new Date();
    const agg = {};
    harvestRecords.forEach((r) => {
      const d = new Date(r.harvestedDate);

      // Date range filter
      if (filterPeriod === "Custom" && filterFrom && filterTo) {
        const from = new Date(filterFrom);
        const to = new Date(filterTo);
        if (d < from || d > to) return;
      } else if (
        (filterPeriod === "Daily" && d.toDateString() !== now.toDateString()) ||
        (filterPeriod === "Weekly" && (now - d) / (1000 * 60 * 60 * 24) > 7) ||
        (filterPeriod === "Monthly" &&
          (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear())) ||
        (filterPeriod === "Yearly" && d.getFullYear() !== now.getFullYear())
      )
        return;
      agg[r.cropName] = (agg[r.cropName] || 0) + r.harvestedKilos;
    });
    return Object.entries(agg).map(([crop, kilos]) => ({ crop, kilos }));
  }, [harvestRecords, filterPeriod, filterFrom, filterTo]);

  const totalKilos = useMemo(
    () => aggregatedHarvestData.reduce((sum, e) => sum + e.kilos, 0),
    [aggregatedHarvestData]
  );

  const top5HarvestData = useMemo(
    () => [...aggregatedHarvestData].sort((a, b) => b.kilos - a.kilos).slice(0, 5),
    [aggregatedHarvestData]
  );

  useEffect(() => {
    const fetchForecast = async () => {
      let lat = 14.5995;
      let lon = 120.9842;

      const cityCoordinates = {
        Alfonso: { lat: 14.1175, lon: 120.8575 },
        Amadeo: { lat: 14.17, lon: 120.8072 },
        Bacoor: { lat: 14.4626, lon: 120.9496 },
        Carmona: { lat: 14.3167, lon: 121.05 },
        "Cavite City": { lat: 14.4833, lon: 120.9 },
        Dasmariñas: { lat: 14.3294, lon: 120.9367 },
        "General Emilio Aguinaldo": { lat: 14.2167, lon: 120.8 },
        "General Mariano Alvarez": { lat: 14.3, lon: 121.0 },
        "General Trias": { lat: 14.3833, lon: 120.8833 },
        Imus: { lat: 14.4297, lon: 120.9367 },
        Indang: { lat: 14.2, lon: 120.8667 },
        Kawit: { lat: 14.4333, lon: 120.9 },
        Magallanes: { lat: 14.2, lon: 120.75 },
        Maragondon: { lat: 14.2667, lon: 120.7333 },
        Mendez: { lat: 14.1333, lon: 120.9 },
        Naic: { lat: 14.3208, lon: 120.7669 },
        Noveleta: { lat: 14.4333, lon: 120.8833 },
        Rosario: { lat: 14.4333, lon: 120.85 },
        Silang: { lat: 14.2167, lon: 120.9667 },
        Tagaytay: { lat: 14.1, lon: 120.9333 },
        Tanza: { lat: 14.4, lon: 120.85 },
        Ternate: { lat: 14.2833, lon: 120.7167 },
        "Trece Martires": { lat: 14.2833, lon: 120.8667 },
        Owase: { lat: 14.5, lon: 120.8333 },
      };

      if (selectedLocation && cityCoordinates[selectedLocation]) {
        lat = cityCoordinates[selectedLocation].lat;
        lon = cityCoordinates[selectedLocation].lon;
      }

      // const apiKey = "50474bb45c7fbb1a8406456faa2dab7a";
      const apiKey = "867fd3707880582b56a62b3b313b9c11";

      try {
        const forecastRes = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast/daily?lat=${lat}&lon=${lon}&cnt=10&appid=${apiKey}&units=metric`
        );
        const forecastJson = await forecastRes.json();
        if (forecastJson?.list) {
          setForecastData(forecastJson.list);
        }

        const currentRes = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
        );
        const currentJson = await currentRes.json();
        if (currentJson) {
          setCurrentWeather(currentJson);
        }
      } catch (error) {
        console.error("Error fetching weather:", error);
      }
    };

    if (selectedLocation) {
      fetchForecast();
    }

    fetchCropsFromDatabase();
  }, [selectedLocation]);

  const fetchCropsFromDatabase = async () => {
    try {
      const snap = await getDocs(collection(db, "crops"));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setCropsFromDB(data);
    } catch (error) {
      console.error("Failed to fetch crops:", error);
    }
  };

  const inRange = (value, [min, max]) => {
    const num = parseFloat(value);
    if (isNaN(num)) return false;
    const rangeWidth = max - min;
    const softMin = min - rangeWidth * 0.3;
    const softMax = max + rangeWidth * 0.3;
    return num >= softMin && num <= softMax;
  };

  const matchRecommendedCrops = () => {
    const todayWeather = forecastData[0] || {};
    const temperature = todayWeather?.temp?.day ?? 30;
    const humidity = todayWeather?.humidity ?? 70;
    const rainfall = todayWeather?.rain ?? 1200;
    const soil = locationSoilData[selectedLocation];
    if (!soil) return;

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
  };

  useEffect(() => {
    if (cropsFromDB.length > 0 && forecastData.length > 0 && selectedLocation) {
      matchRecommendedCrops();
    }
  }, [cropsFromDB, forecastData, selectedLocation]);

  // ---------------------------
  //  RENDER
  // ---------------------------
  return (
    <>
      <div className="userdash-layout" ref={mainRootRef}>
        <Navbar />
        <div className="userdash-main-content">
          <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between" }}>
            <h1 className="userdash-title" ref={titleRef}>Dashboard</h1>

            {/* Tutorial Controls + Notifications */}
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "100px", right: 30 }}>
              {!tourOpen && (
                <button
                  onClick={() => { setTourOpen(true); setTourStep(0); }}
                  style={{
                    background: "#4c6824",
                    color: "#fff",
                    border: "none",
                    borderRadius: 10,
                    padding: "10px 14px",
                    left: -10,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
                  }}
                >
                  Start Tutorial
                </button>
                
              )}
              <div style={{display:'flex'}}> 
                 
                <UserNavbar />
                <NotificationBell /></div>
                 
    
              {/* 🔔 Bell / Notification */}
        
           
              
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
          </div>

          <div className="userdash-location" ref={locationSelectRef}>
            <select
              name="location"
              id="location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
              <option value="">Choose Location</option>
              <option value="Alfonso">Alfonso</option>
              <option value="Amadeo">Amadeo</option>
              <option value="Bacoor">Bacoor</option>
              <option value="Carmona">Carmona</option>
              <option value="Cavite City">Cavite City</option>
              <option value="Dasmariñas">Dasmariñas</option>
              <option value="General Emilio Aguinaldo">General Emilio Aguinaldo</option>
              <option value="General Mariano Alvarez">General Mariano Alvarez</option>
              <option value="General Trias">General Trias</option>
              <option value="Imus">Imus</option>
              <option value="Indang">Indang</option>
              <option value="Kawit">Kawit</option>
              <option value="Magallanes">Magallanes</option>
              <option value="Maragondon">Maragondon</option>
              <option value="Mendez">Mendez</option>
              <option value="Naic">Naic</option>
              <option value="Noveleta">Noveleta</option>
              <option value="Rosario">Rosario</option>
              <option value="Silang">Silang</option>
              <option value="Tagaytay">Tagaytay</option>
              <option value="Tanza">Tanza</option>
              <option value="Ternate">Ternate</option>
              <option value="Trece Martires">Trece Martires</option>
            </select>
          </div>

          <div className="userdash-weather-content">
            <div className="userdash-weather-left" ref={currentWeatherRef}>
              <p>Current Weather</p>
              <div className="userdash-weather-info">
                <img src={weather} alt="Weather Icon" />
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
                      <h5>Wind</h5>
                      <p>{currentWeather.wind?.speed} m/s</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5>Humidity</h5>
                      <p>{currentWeather.main.humidity}%</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5>Feels like</h5>
                      <p>{Math.round(currentWeather.main.feels_like)}°C</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5>Pressure</h5>
                      <p>{currentWeather.main.pressure} hPa</p>
                    </div>
                    <div className="userdash-weather-details">
                      <h5>Visibility</h5>
                      <p>{(currentWeather.visibility / 1000).toFixed(1)} km</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="userdash-weather-right" ref={forecastRef}>
              <h3>10-day Forecast</h3>
              <h4>Day</h4>
              <div className="userdash-row-right">
                {forecastData.map((day, index) => {
                  const date = new Date(day.dt * 1000).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  });
                  const iconUrl = `https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png`;
                  return (
                    <div className="userdash-right-details" key={`day-${index}`}>
                      <label>{date}</label>
                      <img src={iconUrl} alt={day.weather[0].description} />
                      <p>{Math.round(day.temp.day)}°C</p>
                    </div>
                  );
                })}
              </div>

              <h4>Night</h4>
              <div className="userdash-row-right">
                {forecastData.map((day, index) => {
                  const date = new Date(day.dt * 1000).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  });
                  const iconUrl = `https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png`;
                  return (
                    <div className="userdash-right-details" key={`night-${index}`}>
                      <label>{date}</label>
                      <img src={iconUrl} alt={day.weather[0].description} />
                      <p>{Math.round(day.temp.night)}°C</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="userdash-recommendation-content" ref={recommendationsRef}>
            <h2>Best Crop to plant as of Today</h2>
            {/* Sensor Data Display */}
            <div style={{
              background: '#f4f8ed',
              borderRadius: '10px',
              padding: '12px 20px',
              margin: '10px 0 20px 0',
              fontSize: '18px',
              fontWeight: 500,
              color: '#35511c',
              display: 'inline-block',
              boxShadow: '0 2px 8px rgba(76,104,36,0.06)'
            }}>
              Temperature: {sensorData && sensorData.temperature !== null ? sensorData.temperature : '--'}
              <span style={{ margin: '0 18px' }}></span>
              Humidity: {sensorData && sensorData.humidity !== null ? sensorData.humidity : '--'}
              <span style={{ margin: '0 18px' }}></span>
              pH: {sensorData && sensorData.ph !== null ? sensorData.ph : '--'}
              {sensorData && sensorData.timestamp && (
                <span style={{ marginLeft: 18, fontSize: '14px', color: '#888' }}>
                  (as of {sensorData.timestamp})
                </span>
              )}
            </div>
            <div style={{ marginBottom: "20px", marginTop: "10px" }}>
              {recommendationLoading && <p>Loading...</p>}
              {recommendationError && <p style={{ color: "red" }}>Error: {recommendationError}</p>}
              {!recommendationLoading && !recommendationError && topRecommendations.length > 0 && (
                <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                  {topRecommendations.slice(0, 4).map((cropName, index) => {
                    const cropDetails = cropsFromDB.find(
                      (c) => c.name?.toLowerCase().trim() === cropName.toLowerCase().trim()
                    );
                    return (
                      <button
                        key={index}
                        style={{
                          background: "#4c6824",
                          color: "#fff",
                          borderRadius: "12px",
                          padding: "18px 24px",
                          minWidth: "160px",
                          minHeight: "60px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "bold",
                          fontSize: "18px",
                          boxShadow: "0 2px 8px rgba(76,104,36,0.08)",
                          border: "none",
                          cursor: cropDetails ? "pointer" : "not-allowed",
                          opacity: cropDetails ? 1 : 0.5,
                        }}
                        disabled={!cropDetails}
                        onClick={() => cropDetails && setSelectedRecommendedCrop(cropDetails)}
                      >
                        {cropName}
                      </button>
                    );
                  })}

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
                          src={selectedRecommendedCrop.image}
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
              )}
            </div>
          </div>

          {/* Filter selector */}
          <div
            className="userdash-charts userdash-filter-charts"
            ref={filterRef}
          >
            <div className="userdash-filter-card">
              <h3 className="userdash-filter-title">
                Filter
              </h3>

              {/* Date Range Filter */}
              <div className="userdash-filter-row" style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "18px" }}>
                <label style={{ fontWeight: 600, marginRight: 4 }}>From:</label>
                <input
                  type="date"
                  value={filterFrom}
                  onChange={e => setFilterFrom(e.target.value)}
                  style={{ padding: "6px", borderRadius: "6px", border: "1px solid #b2c59b" }}
                />
                <label style={{ fontWeight: 600, marginLeft: 8, marginRight: 4 }}>To:</label>
                <input
                  type="date"
                  value={filterTo}
                  onChange={e => setFilterTo(e.target.value)}
                  style={{ padding: "6px", borderRadius: "6px", border: "1px solid #b2c59b" }}
                />
                <button
                  style={{
                    background: "#316109",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "7px 18px",
                    fontWeight: 600,
                    marginLeft: 8,
                    cursor: "pointer"
                  }}
                  onClick={handleApplyFilters}
                >
                  Apply Filters
                </button>
              </div>

              {/* Period/Month/Year Filter */}
                
            </div>
          </div>

          {/* Charts */}
          <div
            className="userdash-charts"
            style={{ display: "flex", gap: "40px", padding: "0 0 20px" }}
          >
            {/* Total Harvested */}
            <div
              style={{
                flex: 1,
                backgroundColor: "#fff",
                borderRadius: "16px",
                padding: "2rem",
                boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
              }}
              ref={barChartRef}
            >
              <h3 style={{ color: "#4c6824", marginBottom: "10px" }}>
                Total Harvested ({filterPeriod})
              </h3>
              <p
                style={{
                  fontSize: "24px",
                  fontWeight: "bold",
                  marginBottom: "20px",
                }}
              >
                {totalKilos.toFixed(2)} kg
              </p>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={aggregatedHarvestData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="crop" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="kilos" fill="#4c6824" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top 5 Harvest Crops */}
            <div
              style={{
                flex: 1,
                backgroundColor: "#fff",
                borderRadius: "16px",
                padding: "2rem",
                boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
              }}
              ref={pieChartRef}
            >
              <h3 style={{ color: "#4c6824", marginBottom: "10px" }}>
                Top 5 Harvested Crops ({filterPeriod})
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={top5HarvestData}
                    dataKey="kilos"
                    nameKey="crop"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label
                  >
                    {top5HarvestData.map((entry, idx) => (
                      <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        </div> {/* End userdash-main-content */}


      {/* ---------------------------
            TUTORIAL OVERLAY UI
          --------------------------- */}
      {tourOpen && (
        <>
          {/* Controls bar */}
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

          {/* Highlight target */}
          <Highlight rect={rects[steps[tourStep].key]} />

          {/* Tooltip bubble */}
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