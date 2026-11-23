// src/pages/Lots.jsx
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaCheck,
  FaChevronDown,
  FaEdit,
  FaEye,
  FaHistory,
  FaLeaf,
  FaPlus,
  FaSave,
  FaRegClock,
  FaSearch,
  FaSeedling,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import { onAuthStateChanged } from "firebase/auth";

import "../css/Lots.css";
import LotsNavbar from "../components/Navbar.jsx";
import { auth, db } from "../firebase.js";
import FarmBG from "../images/FarmBG.png";
import SquashImage from "../images/kalabasa.jpg";
import MustasaImage from "../images/mustasa.jpg";
import CabbageImage from "../images/cabbage.jpg";
import TomatoImage from "../images/tomato.jpg";
import EggplantImage from "../images/okra.jpg";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import HarvestModal from "../components/Lots/HarvestModal.jsx";
import { NotificationBell } from "../components/NotificationBell.jsx";
import UserNavbar from "../components/UserNavbar.jsx";

const CROP_TYPES = [
  "Vegetables",
  "Fruits",
  "Grains",
  "Legumes",
  "Root Crops",
  "Herbs",
];

/* ---------------------------------------------------------
   Pure helpers (no component state needed)
   --------------------------------------------------------- */
function formatModificationDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatModification(mod) {
  if (typeof mod === "string") return mod;
  if (mod && typeof mod === "object") {
    if (typeof mod.description === "string" && mod.description.trim()) {
      const when = formatModificationDate(mod.date);
      return when ? `${mod.description} (${when})` : mod.description;
    }
    try {
      return JSON.stringify(mod);
    } catch {
      return String(mod);
    }
  }
  return "";
}

function toModificationLines(modifications) {
  if (!Array.isArray(modifications)) return [];
  return modifications
    .map((m) => formatModification(m).trim())
    .filter(Boolean);
}

// Old records may store a modification as a plain string. Treat both shapes the same.
function normalizeModification(mod) {
  if (typeof mod === "string") return { description: mod, date: "" };
  if (mod && typeof mod === "object") {
    const description =
      typeof mod.description === "string" ? mod.description : formatModification(mod);
    return { description, date: mod.date || "" };
  }
  return { description: "", date: "" };
}

// ISO string -> value for <input type="datetime-local">
function toInputDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatLongDate(value) {
  const d = new Date(value);
  if (!value || isNaN(d.getTime())) return "Unknown date";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeOnly(value) {
  const d = new Date(value);
  if (!value || isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export default function Lots() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState(null);

  // Use the Firebase Auth user (same uid the security rules check),
  // not localStorage, and wait for Auth to finish restoring the session.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate("/", { replace: true });
        return;
      }
      setUserId(user.uid);
    });
    return () => unsub();
  }, [navigate]);

  const [userProfile, setUserProfile] = useState({
    firstName: "",
    lastName: "",
  });
  const [lots, setLots] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedCropType, setSelectedCropType] = useState("");
  const [loading, setLoading] = useState(true);
  const [harvestedLotIds, setHarvestedLotIds] = useState(() => new Set());
  const [harvestStatusError, setHarvestStatusError] = useState("");
  const [, setNewLotCropNames] = useState([]);
  const [selectedLot, setSelectedLot] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHarvestModal, setShowHarvestModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [newLot, setNewLot] = useState({
    lotName: "",
    cropType: "",
    lotSize: "",
    cropName: "",
    plantingDate: "",
  });

  const [cropSuggestions, setCropSuggestions] = useState([]);

  const [newModification, setNewModification] = useState("");
  const [harvestedKilos, setHarvestedKilos] = useState("");
  const [harvestLogs, setHarvestLogs] = useState([]);

  // Editing one entry of the modification history
  const [editingModIndex, setEditingModIndex] = useState(null);
  const [editModDescription, setEditModDescription] = useState("");
  const [editModDate, setEditModDate] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const lotsPerPage = 7;

  // Fetch user profile for logging
  useEffect(() => {
    if (!userId) return;
    (async () => {
      const snap = await getDoc(doc(db, "users", userId));
      if (snap.exists()) {
        const d = snap.data();
        setUserProfile({
          firstName: d.firstName || "",
          lastName: d.lastName || "",
        });
      }
    })();
  }, [userId]);

  useEffect(() => {
    if (!newLot.cropType) {
      setNewLotCropNames([]);
      return;
    }
    (async () => {
      const q = query(collection(db, "crop_name"), where("crop_type_name", "==", newLot.cropType));
      const snap = await getDocs(q);
      setNewLotCropNames(snap.docs.map((d) => d.data().crop_name));
    })();
  }, [newLot.cropType]);

  // Real-time load lots
  useEffect(() => {
    if (!userId) return;
    const q = query(collection(db, "lots"), where("userId", "==", userId));
    const unsub = onSnapshot(q, (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLots(arr);
      setLoading(false);
      setCurrentPage(1); // Reset to first page on lots change
    }, (error) => {
      console.error("loadLots:", error);
      setLoading(false);
      Swal.fire("Error", "Unable to load your crop records.", "error");
    });
    return () => unsub();
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const harvestQuery = query(collection(db, "harvested_crops"), where("userId", "==", userId));
    const unsubscribe = onSnapshot(harvestQuery, (snapshot) => {
      setHarvestedLotIds(new Set(snapshot.docs.map((harvestDoc) => harvestDoc.data().lotId).filter(Boolean)));
      setHarvestStatusError("");
    }, (error) => {
      console.error("loadHarvestedLots:", error);
      setHarvestedLotIds(new Set());
      setHarvestStatusError("Harvest statuses are unavailable. Check Firestore access for harvested_crops.");
    });
    return () => unsubscribe();
  }, [userId]);

  // Load suggestions when a lot is selected
  useEffect(() => {
    async function fetchSuggestions() {
      if (!selectedLot?.cropType) {
        setCropSuggestions([]);
        return;
      }
      const q = query(collection(db, "crop_name"), where("crop_type_name", "==", selectedLot.cropType));
      const snap = await getDocs(q);
      setCropSuggestions(snap.docs.map((d) => d.data().crop_name));
    }
    fetchSuggestions();
  }, [selectedLot?.cropType]);

  function calculateDaysOld(plantingDateRaw) {
    if (!plantingDateRaw) return 0;
    return Math.floor((Date.now() - new Date(plantingDateRaw)) / (1000 * 60 * 60 * 24));
  }

  function getDaysPlanted(lot) {
    if (!lot.plantingDate) return null;
    const planted = new Date(`${lot.plantingDate}T00:00:00`);
    if (isNaN(planted.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((today - planted) / (1000 * 60 * 60 * 24)));
  }

  const filteredLots = useMemo(() => {
    const search = searchText.trim().toLowerCase();
    return lots.filter((lot) => {
      const matchesSearch = !search || [lot.lotName, lot.cropName, lot.cropType, lot.id, lot.plantingDate]
        .some((value) => String(value || "").toLowerCase().includes(search));
      const matchesCropType = !selectedCropType || lot.cropType === selectedCropType;
      const plantingDate = lot.plantingDate || "";
      const matchesFrom = !fromDate || (plantingDate && plantingDate >= fromDate);
      const matchesTo = !toDate || (plantingDate && plantingDate <= toDate);
      return matchesSearch && matchesCropType && matchesFrom && matchesTo;
    });
  }, [lots, searchText, selectedCropType, fromDate, toDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, selectedCropType, fromDate, toDate]);

  function getLotImage(lot) {
    const crop = `${lot.cropName || ""} ${lot.cropType || ""}`.toLowerCase();
    if (crop.includes("squash") || crop.includes("pumpkin")) return SquashImage;
    if (crop.includes("mustard") || crop.includes("mustasa") || crop.includes("lettuce")) return MustasaImage;
    if (crop.includes("cabbage")) return CabbageImage;
    if (crop.includes("tomato")) return TomatoImage;
    if (crop.includes("eggplant")) return EggplantImage;
    return FarmBG;
  }

  function getLotStatus(lot) {
    if (harvestStatusError) return "Unavailable";
    if (harvestedLotIds.has(lot.id)) return "Harvested";
    if (lot.cropName && lot.plantingDate) return "Growing";
    return "Not planted";
  }

  function openAddModal() {
    setShowAddModal(true);
  }
  function closeAddModal() {
    setShowAddModal(false);
    setNewLot({
      lotName: "",
      cropType: "",
      lotSize: "",
      cropName: "",
      plantingDate: "",
    });
  }

  async function addLot() {
    const { lotName, cropType, lotSize } = newLot;
    if (!lotName || !cropType || !lotSize) {
      return Swal.fire({
        icon: "warning",
        title: "Missing Required Fields",
        text: "Please fill out Lot Name, Crop Type, and Lot Size.",
      });
    }
    const sizeNum = parseFloat(lotSize);
    if (isNaN(sizeNum) || sizeNum <= 0) {
      return Swal.fire({
        icon: "error",
        title: "Invalid Lot Size",
        text: "Lot Size must be a positive number.",
      });
    }
    try {
      const lotRef = await addDoc(collection(db, "lots"), {
        userId,
        lotName,
        cropType,
        lotSize: sizeNum,
        cropName: "",
        plantingDate: "",
        modifications: [],
      });
      await addDoc(collection(db, "farmer_log"), {
        userId,
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        activity: `Farmer added new lot of ${sizeNum} m² (ID: ${lotRef.id})`,
        date: serverTimestamp(),
      });
      closeAddModal();
      Swal.fire({
        icon: "success",
        title: "Lot Added",
        text: `You have successfully added a new lot (“${lotName}”).`,
      });
    } catch (e) {
      console.error("addLot:", e);
      Swal.fire({
        icon: "error",
        title: "Failed to Add Lot",
        text: "Please try again.",
      });
    }
  }

  function cancelEditModification() {
    setEditingModIndex(null);
    setEditModDescription("");
    setEditModDate("");
  }

  function viewLot(lot) {
    setSelectedLot({ ...lot });
    cancelEditModification();
  }
  function closeViewModal() {
    setSelectedLot(null);
    setCropSuggestions([]);
    cancelEditModification();
  }

  function clearData() {
    setSelectedLot((prev) => ({
      ...prev,
      cropName: "",
      plantingDate: "",
      modifications: [],
    }));
    cancelEditModification();
  }

  async function saveLotChanges() {
    if (!selectedLot) return;

    let typedName = (selectedLot.cropName || "").trim();

    // Only enforce suggestions when we actually have some, and match case-insensitively
    if (typedName && cropSuggestions.length > 0) {
      const lower = typedName.toLowerCase();
      const exact = cropSuggestions.find((s) => s.toLowerCase() === lower);
      if (exact) {
        typedName = exact;
      } else {
        const matches = cropSuggestions.filter((s) => s.toLowerCase().startsWith(lower));
        if (matches.length === 1) {
          typedName = matches[0];
        } else {
          return Swal.fire({
            icon: "warning",
            title: "Invalid Crop Name",
            text: "Please choose a valid suggestion or clear data to re-enter it.",
          });
        }
      }
    }

    try {
     await updateDoc(doc(db, "lots", selectedLot.id), {
  cropType: selectedLot.cropType || "",
  cropName: typedName,
  plantingDate: selectedLot.plantingDate || "",
  modifications: selectedLot.modifications || [],
});
      Swal.fire({
        icon: "success",
        title: "Saved",
        text: typedName
          ? `Lot updated: Crop Name set to “${typedName}”.`
          : "Lot updated.",
      });
      closeViewModal();
    } catch (e) {
      console.error("saveLotChanges:", e);
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: "Please try again.",
      });
    }
  }

  async function deleteLot() {
    const res = await Swal.fire({
      title: `Delete "${selectedLot.lotName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
    });
    if (!res.isConfirmed) return;
    try {
      await deleteDoc(doc(db, "lots", selectedLot.id));
      Swal.fire("Deleted!", "The lot has been deleted.", "success");
      closeViewModal();
    } catch (e) {
      console.error("deleteLot:", e);
      Swal.fire("Error", "Unable to delete. Please try again.", "error");
    }
  }

  // Saves the whole modifications array straight to Firestore.
  // Returns true on success so callers can reset their inputs.
  async function persistModifications(updated, successTitle) {
    try {
      await updateDoc(doc(db, "lots", selectedLot.id), {
        modifications: updated,
      });
      setSelectedLot((prev) => ({ ...prev, modifications: updated }));
      Swal.fire(successTitle, "Modification history saved.", "success");
      return true;
    } catch (e) {
      console.error("persistModifications:", e);
      Swal.fire("Error", "Could not save. Please try again.", "error");
      return false;
    }
  }

  async function addModification() {
    if (!newModification.trim()) {
      return Swal.fire("No Modification", "Please type something first.", "warning");
    }
    const entry = {
      description: newModification.trim(),
      date: new Date().toISOString(),
    };
    const updated = [...(selectedLot.modifications || []), entry];
    const ok = await persistModifications(updated, "Added");
    if (ok) setNewModification("");
  }

  function startEditModification(entry) {
    setEditingModIndex(entry.index);
    setEditModDescription(entry.description);
    setEditModDate(toInputDateTime(entry.date));
  }

  async function saveEditedModification() {
    const description = editModDescription.trim();
    if (!description) {
      return Swal.fire("Missing Name", "Please type what was done.", "warning");
    }
    let isoDate = "";
    if (editModDate) {
      const parsed = new Date(editModDate);
      if (isNaN(parsed.getTime())) {
        return Swal.fire("Invalid Date", "Please choose a valid date and time.", "warning");
      }
      isoDate = parsed.toISOString();
    }
    const updated = (selectedLot.modifications || []).map((m, i) =>
      i === editingModIndex ? { description, date: isoDate } : m
    );
    const ok = await persistModifications(updated, "Updated");
    if (ok) cancelEditModification();
  }

  async function deleteModification(entry) {
    const res = await Swal.fire({
      title: "Delete this modification?",
      text: entry.description,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
    });
    if (!res.isConfirmed) return;
    const updated = (selectedLot.modifications || []).filter((_, i) => i !== entry.index);
    const ok = await persistModifications(updated, "Deleted");
    if (ok && editingModIndex === entry.index) cancelEditModification();
  }

  async function handleHarvestSubmit() {
    const kilos = parseFloat(harvestedKilos);
    if (isNaN(kilos) || kilos <= 0) {
      return Swal.fire("Invalid Kilos", "Enter a positive number.", "warning");
    }
    const daysOld = selectedLot.plantingDate ? calculateDaysOld(selectedLot.plantingDate) : 0;
    try {
      await addDoc(collection(db, "harvested_crops"), {
        userId,
        lotId: selectedLot.id,
        lotName: selectedLot.lotName,
        cropName: selectedLot.cropName,
        cropType: selectedLot.cropType,
        lotSize: selectedLot.lotSize,
        harvestedKilos: kilos,
        harvestedDate: new Date().toISOString(),
        plantingDate: selectedLot.plantingDate,
        daysOld,
        modifications: selectedLot.modifications || [],
      });
      await addDoc(collection(db, "farmer_log"), {
        userId,
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        activity: `Harvested ${kilos}kg from lot ${selectedLot.id}`,
        date: serverTimestamp(),
      });

      setHarvestedKilos("");
      setShowHarvestModal(false);
      setSelectedLot(null);
      Swal.fire("Recorded", "Harvest saved.", "success");
    } catch (e) {
      console.error(e);
      Swal.fire("Error", "Could not record harvest.", "error");
    }
  }

  async function viewHistory() {
    try {
      // Support both web records (lotId) and older/mobile records (userId + lotName).
      // Both queries filter on userId so they satisfy the security rules.
      const byLotIdQuery = query(
        collection(db, "harvested_crops"),
        where("userId", "==", userId),
        where("lotId", "==", selectedLot.id)
      );
      const byLotNameQuery = query(
        collection(db, "harvested_crops"),
        where("userId", "==", userId),
        where("lotName", "==", selectedLot.lotName)
      );

      const [lotIdSnap, lotNameSnap] = await Promise.all([getDocs(byLotIdQuery), getDocs(byLotNameQuery)]);

      const merged = new Map();
      lotIdSnap.docs.forEach((d) => merged.set(d.id, { id: d.id, ...d.data() }));
      lotNameSnap.docs.forEach((d) => merged.set(d.id, { id: d.id, ...d.data() }));

      const logs = Array.from(merged.values()).sort((a, b) => {
        const dateA = new Date(a.harvestedDate || 0).getTime();
        const dateB = new Date(b.harvestedDate || 0).getTime();
        return dateB - dateA;
      });

      setHarvestLogs(logs);
      setShowHistoryModal(true);
    } catch (e) {
      console.error(e);
      Swal.fire("Error", "Could not load history.", "error");
    }
  }

  const indexOfLastLot = currentPage * lotsPerPage;
  const indexOfFirstLot = indexOfLastLot - lotsPerPage;
  const currentLots = filteredLots.slice(indexOfFirstLot, indexOfLastLot);
  const totalPages = Math.ceil(filteredLots.length / lotsPerPage);

  function handlePageChange(page) {
    setCurrentPage(page);
  }

  const viewStatus = selectedLot ? getLotStatus(selectedLot) : "";
  const viewDays = selectedLot ? getDaysPlanted(selectedLot) : null;

  // Modification entries shown in the view modal (keeps the original array index for edit/delete)
  const modificationEntries = (selectedLot?.modifications || [])
    .map((m, index) => ({ ...normalizeModification(m), index }))
    .filter((entry) => entry.description.trim());

  const totalHarvestedKilos = harvestLogs.reduce(
    (sum, log) => sum + (Number(log.harvestedKilos) || 0),
    0
  );

  return (
    <>
      <div className="lots-container">
        <LotsNavbar />
        <div className="lots-content">
          <section className="lots-hero" style={{ "--lots-hero-image": `url(${FarmBG})` }}>
            <div>
              <h1>Crop Records</h1>
              <span>Track your farm’s data, growth, and harvest history in one place.</span>
            </div>
            <div className="lots-hero-actions">
              <NotificationBell />
              <UserNavbar />
            </div>
          </section>

          <div className="lots-toolbar">
            <label className="lots-search">
              <FaSearch aria-hidden="true" />
              <input
                type="search"
                placeholder="Search crop name, date, or lot number..."
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
            </label>
            <label className="lots-date-filter">
              <FaCalendarAlt aria-hidden="true" />
              <span className="visually-hidden">Filter from date</span>
              <input
                type="date"
                aria-label="Filter from date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
              />
              <span className="visually-hidden">to date</span>
              <input
                type="date"
                aria-label="Filter to date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
              />
            </label>
            <label className="lots-crop-filter">
              <span className="visually-hidden">Filter crop type</span>
              <select value={selectedCropType} onChange={(event) => setSelectedCropType(event.target.value)}>
                <option value="">All Crops</option>
                {CROP_TYPES.map((cropType) => (
                  <option value={cropType} key={cropType}>{cropType}</option>
                ))}
              </select>
              <FaChevronDown aria-hidden="true" />
            </label>
          </div>

          <section className="lots-records-panel" aria-labelledby="lots-records-heading">
            <div className="lots-panel-heading">
              <h2 id="lots-records-heading"><FaLeaf aria-hidden="true" />My Crop Records</h2>
              <span>{filteredLots.length} of {lots.length} lots</span>
            </div>
            <div className="lots-monitoring-content">
              {harvestStatusError && (
                <p className="lots-status-error" role="status">{harvestStatusError}</p>
              )}
              <table>
                <thead>
                  <tr>
                    <th aria-label="Crop image"></th>
                    <th>Lot No.</th>
                    <th>Crop Name</th>
                    <th>Lot Size</th>
                    <th>Days of Crop</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentLots.map((lot) => {
                    const status = getLotStatus(lot);
                    const daysPlanted = getDaysPlanted(lot);
                    return (
                      <tr key={lot.id}>
                        <td><img className="lot-crop-thumbnail" src={getLotImage(lot)} alt="" /></td>
                        <td title={lot.lotName || lot.id}>{lot.lotName || lot.id.slice(0, 7)}</td>
                        <td>{lot.cropName || lot.cropType || "Unassigned"}</td>
                        <td>{Number(lot.lotSize || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} m²</td>
                        <td>
                          {daysPlanted === null
                            ? "—"
                            : `${daysPlanted} ${daysPlanted === 1 ? "day" : "days"}`}
                        </td>
                        <td><span className={`lot-status lot-status-${status.toLowerCase().replace(/\s+/g, "-")}`}>{status}</span></td>
                        <td>
                          <button className="view-btn" onClick={() => viewLot(lot)} aria-label={`View ${lot.lotName}`}>
                            <FaEye aria-hidden="true" /><span>View</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {currentLots.length === 0 && (
                    <tr>
                      <td className="lots-empty-state" colSpan="7">
                        {lots.length ? "No crop records match your filters." : "No crop records yet. Add a lot to get started."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="lots-records-footer">
              <span>
                {filteredLots.length === 0
                  ? "Showing 0"
                  : `Showing ${(currentPage - 1) * lotsPerPage + 1}–${Math.min(currentPage * lotsPerPage, filteredLots.length)} of ${filteredLots.length}`}
              </span>
              {filteredLots.length > lotsPerPage && (
                <div className="lots-pagination" aria-label="Crop record pages">
                  <button
                    className="lots-page-button"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                  >
                    ‹
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i + 1}
                      className={`lots-page-button${currentPage === i + 1 ? " is-active" : ""}`}
                      onClick={() => handlePageChange(i + 1)}
                      aria-current={currentPage === i + 1 ? "page" : undefined}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    className="lots-page-button"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                  >
                    ›
                  </button>
                </div>
              )}
              <button onClick={openAddModal}>Add Lot</button>
            </div>
          </section>

        </div>
      </div>

      {/* —— Add Lot Modal —— */}
      {showAddModal && (
        <div className="modal">
          <div className="modal-content lots-add-modal-content">
            <h3>Add a New Lot</h3>
            <div className="lots-add-form">
              <input
                type="text"
                placeholder="Enter lot name"
                value={newLot.lotName}
                onChange={(e) => setNewLot((prev) => ({ ...prev, lotName: e.target.value }))}
              />
              <select
                value={newLot.cropType}
                onChange={(e) =>
                  setNewLot((prev) => ({
                    ...prev,
                    cropType: e.target.value,
                    cropName: "",
                  }))
                }
                className="crop-select"
              >
                <option value="">Select Crop Type</option>
                {CROP_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Enter lot size (m²)"
                value={newLot.lotSize}
                onChange={(e) => setNewLot((prev) => ({ ...prev, lotSize: e.target.value }))}
              />
            </div>
            <div className="lots-buttons lots-add-buttons">
              <button onClick={closeAddModal}>Cancel</button>
              <button onClick={addLot}>Create</button>
            </div>
          </div>
        </div>
      )}

      {/* —— View/Edit Lot Modal (wide, two-column) —— */}
      {selectedLot && (
        <div className="modal">
          <div
            className="modal-content lots-view-modal-content"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lots-view-title"
          >
            {/* Header */}
            <header className="lots-vm-header">
              <div className="lots-vm-title">
                <span className="lots-vm-icon" aria-hidden="true"><FaLeaf /></span>
                <div>
                  <h3 id="lots-view-title">Lot #{selectedLot.lotName || selectedLot.id.slice(0, 7)}</h3>
                  <p>
<select
  className="lots-vm-type-select"
  aria-label="Crop type"
  value={selectedLot.cropType || ""}
  onChange={(e) =>
    setSelectedLot((prev) => ({
      ...prev,
      cropType: e.target.value,
      cropName: "", // names depend on the type, so re-pick it
    }))
  }
>
  <option value="">No crop type</option>
  {/* keeps older records visible if their type isn't in the list */}
  {selectedLot.cropType && !CROP_TYPES.includes(selectedLot.cropType) && (
    <option value={selectedLot.cropType}>{selectedLot.cropType}</option>
  )}
  {CROP_TYPES.map((type) => (
    <option key={type} value={type}>{type}</option>
  ))}
</select>                    <span className="lots-vm-sep">•</span>
                    {Number(selectedLot.lotSize || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} m²
                    <span className={`lot-status lot-status-${viewStatus.toLowerCase().replace(/\s+/g, "-")}`}>
                      {viewStatus}
                    </span>
                  </p>
                </div>
              </div>
              <div className="lots-vm-header-actions">
                <button type="button" className="lots-vm-hbtn" onClick={viewHistory}>
                  <FaHistory aria-hidden="true" /> Harvest History
                </button>
                <button type="button" className="lots-vm-hbtn lots-vm-hbtn-danger" onClick={deleteLot}>
                  <FaTrash aria-hidden="true" /> Delete Lot
                </button>
                <button
                  type="button"
                  className="lots-vm-x"
                  onClick={closeViewModal}
                  aria-label="Close"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Body: details on the left, modification history on the right */}
            <div className="lots-vm-body">
              <section className="lots-vm-panel lots-vm-details" aria-label="Crop details">
                <h4><FaSeedling aria-hidden="true" /> Crop Details</h4>

                <div className="lots-vm-field">
                  <label htmlFor="lots-view-crop-name">Name of Crop</label>
                  <input
                    id="lots-view-crop-name"
                    type="text"
                    list="crop-suggestions"
                    placeholder="Type or choose a crop"
                    value={selectedLot.cropName || ""}
                    onChange={(e) =>
                      setSelectedLot((prev) => ({
                        ...prev,
                        cropName: e.target.value,
                      }))
                    }
                  />
                  <datalist id="crop-suggestions">
                    {cropSuggestions.map((name, idx) => (
                      <option key={idx} value={name} />
                    ))}
                  </datalist>
                </div>

                <div className="lots-vm-field">
                  <label htmlFor="lots-view-planting-date">Date Planted</label>
                  <input
                    id="lots-view-planting-date"
                    type="date"
                    value={selectedLot.plantingDate || ""}
                    onChange={(e) =>
                      setSelectedLot((prev) => ({
                        ...prev,
                        plantingDate: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="lots-vm-chips">
                  <div className="lots-vm-chip">
                    <span>Growing for</span>
                    <strong>
                      {viewDays === null ? "—" : `${viewDays} ${viewDays === 1 ? "day" : "days"}`}
                    </strong>
                  </div>
                  <div className="lots-vm-chip">
                    <span>Modifications</span>
                    <strong>{modificationEntries.length}</strong>
                  </div>
                </div>

                <div className="lots-vm-field lots-vm-addmod">
                  <label htmlFor="lots-view-new-modification">Add a Modification</label>
                  <div className="lots-vm-addmod-row">
                    <input
                      id="lots-view-new-modification"
                      type="text"
                      placeholder="e.g. Applied fertilizer"
                      value={newModification}
                      onChange={(e) => setNewModification(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addModification();
                      }}
                    />
                    <button type="button" className="lots-vm-btn lots-vm-btn-primary" onClick={addModification}>
                      <FaPlus aria-hidden="true" /> Add
                    </button>
                  </div>
                </div>
              </section>

              <section className="lots-vm-panel lots-vm-history" aria-label="Modification history">
                <div className="lots-mod-heading">
                  <h4><FaHistory aria-hidden="true" /> Modification History</h4>
                  <span className="lots-mod-count">{modificationEntries.length}</span>
                </div>

                {modificationEntries.length === 0 ? (
                  <p className="lots-mod-empty">
                    No modifications yet.<br />Add one using the box on the left.
                  </p>
                ) : (
                  <ul className="lots-mod-list">
                    {modificationEntries.map((entry) => (
                      <li
                        key={entry.index}
                        className={`lots-mod-item${editingModIndex === entry.index ? " is-editing" : ""}`}
                      >
                        {editingModIndex === entry.index ? (
                          <div className="lots-mod-edit">
                            <div className="lots-mod-edit-field">
                              <label htmlFor="lots-mod-edit-desc">What was done</label>
                              <input
                                id="lots-mod-edit-desc"
                                type="text"
                                value={editModDescription}
                                onChange={(e) => setEditModDescription(e.target.value)}
                                autoFocus
                              />
                            </div>
                            <div className="lots-mod-edit-field">
                              <label htmlFor="lots-mod-edit-date">Date and time</label>
                              <input
                                id="lots-mod-edit-date"
                                type="datetime-local"
                                value={editModDate}
                                onChange={(e) => setEditModDate(e.target.value)}
                              />
                            </div>
                            <div className="lots-mod-edit-actions">
                              <button
                                type="button"
                                className="lots-mod-btn lots-mod-btn-save"
                                onClick={saveEditedModification}
                              >
                                <FaCheck aria-hidden="true" /> Save
                              </button>
                              <button
                                type="button"
                                className="lots-mod-btn lots-mod-btn-cancel"
                                onClick={cancelEditModification}
                              >
                                <FaTimes aria-hidden="true" /> Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="lots-mod-main">
                              <p className="lots-mod-text">{entry.description}</p>
                              <time className="lots-mod-time" dateTime={entry.date || undefined}>
                                <FaRegClock aria-hidden="true" />
                                {formatModificationDate(entry.date) || "No date"}
                              </time>
                            </div>
                            <div className="lots-mod-actions">
                              <button
                                type="button"
                                className="lots-mod-btn lots-mod-btn-edit"
                                onClick={() => startEditModification(entry)}
                                aria-label={`Edit modification: ${entry.description}`}
                              >
                                <FaEdit aria-hidden="true" /> Edit
                              </button>
                              <button
                                type="button"
                                className="lots-mod-btn lots-mod-btn-delete"
                                onClick={() => deleteModification(entry)}
                                aria-label={`Delete modification: ${entry.description}`}
                              >
                                <FaTrash aria-hidden="true" /> Delete
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Footer actions */}
            <footer className="lots-vm-footer">
              <button type="button" className="lots-vm-btn lots-vm-btn-ghost" onClick={clearData}>
                Clear Data
              </button>
              <button
                type="button"
                className="lots-vm-btn lots-vm-btn-secondary"
                onClick={() => setShowHarvestModal(true)}
              >
                <FaSeedling aria-hidden="true" /> Crop Harvested
              </button>
              <button type="button" className="lots-vm-btn lots-vm-btn-primary" onClick={saveLotChanges}>
                <FaSave aria-hidden="true" /> Save Changes
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Harvest Modal */}
      <HarvestModal
        show={showHarvestModal}
        selectedLot={selectedLot}
        harvestedKilos={harvestedKilos}
        setHarvestedKilos={setHarvestedKilos}
        calculateDaysOld={calculateDaysOld}
        onSaveHarvest={handleHarvestSubmit}
        onClose={() => setShowHarvestModal(false)}
      />

      {/* —— Harvest History Modal —— */}
      {showHistoryModal && (
        <div className="modal">
          <div className="modal-content lots-history-modal-content">
            <div className="lots-history-header">
              <span className="lots-history-header-icon" aria-hidden="true"><FaHistory /></span>
              <div>
                <h3>Harvest History</h3>
                <p>Lot {selectedLot?.lotName || selectedLot?.id?.slice(0, 7)}</p>
              </div>
            </div>

            <div className="lots-history-stats">
              <div className="lots-history-stat">
                <span>Date planted</span>
                <strong>
                  {selectedLot?.plantingDate
                    ? new Date(`${selectedLot.plantingDate}T00:00:00`).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A"}
                </strong>
              </div>
              <div className="lots-history-stat">
                <span>Harvests</span>
                <strong>{harvestLogs.length}</strong>
              </div>
              <div className="lots-history-stat">
                <span>Total harvested</span>
                <strong>
                  {totalHarvestedKilos.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg
                </strong>
              </div>
            </div>

            {harvestLogs.length === 0 ? (
              <div className="lots-history-empty">
                <FaSeedling aria-hidden="true" />
                <p>No harvest records yet.</p>
                <small>When you record a harvest for this lot, it will show up here.</small>
              </div>
            ) : (
              <ol className="lots-history-timeline">
                {harvestLogs.map((log, i) => {
                  const modLines = toModificationLines(log.modifications);
                  return (
                    <li className="lots-history-entry" key={log.id || i}>
                      <span className="lots-history-dot" aria-hidden="true" />
                      <article className="lots-history-card">
                        <header className="lots-history-card-top">
                          <div>
                            <h4>{log.cropName || "Unnamed crop"}</h4>
                            <time dateTime={log.harvestedDate}>
                              {formatLongDate(log.harvestedDate)}
                              {formatTimeOnly(log.harvestedDate) && ` · ${formatTimeOnly(log.harvestedDate)}`}
                            </time>
                          </div>
                          <div className="lots-history-kilos">
                            <strong>
                              {(Number(log.harvestedKilos) || 0).toLocaleString(undefined, {
                                maximumFractionDigits: 2,
                              })}
                            </strong>
                            <span>kg</span>
                          </div>
                        </header>

                        <p className="lots-history-days">
                          <FaRegClock aria-hidden="true" />
                          {log.daysOld ?? 0} {Number(log.daysOld) === 1 ? "day" : "days"} after planting
                        </p>

                        {modLines.length > 0 ? (
                          <div className="lots-history-mods">
                            <p className="lots-history-mods-title">Modifications</p>
                            <ul>
                              {modLines.map((line, idx) => (
                                <li key={idx}>{line}</li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          <p className="lots-history-nomods">No modifications recorded</p>
                        )}
                      </article>
                    </li>
                  );
                })}
              </ol>
            )}

            <button
              type="button"
              className="close-btn lots-history-close"
              onClick={() => setShowHistoryModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
