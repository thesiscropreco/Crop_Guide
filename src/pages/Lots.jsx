// src/pages/Lots.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import "../css/Lots.css";
import LotsNavbar from "../components/Navbar.jsx";
import { db } from "../firebase.js";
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

export default function Lots() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState(null);

  // Controls whether the view/edit fields have been cleared for editing
  const [isCleared, setIsCleared] = useState(false);

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) {
      navigate("/", { replace: true });
      return;
    }
    setUserId(uid);
  }, [navigate]);

  const [userProfile, setUserProfile] = useState({
    firstName: "",
    lastName: "",
  });
  const [lots, setLots] = useState([]);
  const [filteredLots, setFilteredLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newLotCropNames, setNewLotCropNames] = useState([]);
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

  const [cropTypes, setCropTypes] = useState([]);
  const [cropSuggestions, setCropSuggestions] = useState([]);

  const [newModification, setNewModification] = useState("");
  const [harvestedKilos, setHarvestedKilos] = useState("");
  const [harvestLogs, setHarvestLogs] = useState([]);

  function formatModification(mod) {
    if (typeof mod === "string") return mod;
    if (mod && typeof mod === "object") {
      if (typeof mod.description === "string" && mod.description.trim()) {
        return mod.description;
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

  // Load crop types
  useEffect(() => {
    (async () => {
      const snap = await getDocs(collection(db, "crop_type_list"));
      setCropTypes(snap.docs.map((d) => d.data().crop_type_name));
    })();
  }, []);

  // Real-time load lots
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "lots"), where("userId", "==", userId));
    const unsub = onSnapshot(q, (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLots(arr);
      setFilteredLots(arr);
      setLoading(false);
      setCurrentPage(1); // Reset to first page on lots change
    });
    return () => unsub();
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
  }, [selectedLot]);

  function calculateDaysOld(plantingDateRaw) {
    if (!plantingDateRaw) return 0;
    return Math.floor((Date.now() - new Date(plantingDateRaw)) / (1000 * 60 * 60 * 24));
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

  function viewLot(lot) {
    setSelectedLot({ ...lot });
    setIsCleared(false);
  }
  function closeViewModal() {
    setSelectedLot(null);
    setCropSuggestions([]);
    setIsCleared(false);
  }

  function clearData() {
    setSelectedLot((prev) => ({
      ...prev,
      cropName: "",
      plantingDate: "",
      modifications: [],
    }));
    setIsCleared(true);
  }

  async function saveLotChanges() {
    if (!selectedLot) return;

    let typedName = (selectedLot.cropName || "").trim();
    // Validate against suggestions exactly or autofill
    if (!cropSuggestions.includes(typedName)) {
      const lower = typedName.toLowerCase();
      const matches = cropSuggestions.filter((s) => s.toLowerCase().startsWith(lower));
      if (matches.length === 1) {
        typedName = matches[0];
        setSelectedLot((prev) => ({ ...prev, cropName: matches[0] }));
      } else {
        return Swal.fire({
          icon: "warning",
          title: "Invalid Crop Name",
          text: "Please choose a valid suggestion or clear data to re-enter it.",
        });
      }
    }

    try {
      await updateDoc(doc(db, "lots", selectedLot.id), {
        cropName: typedName,
        plantingDate: selectedLot.plantingDate,
        modifications: selectedLot.modifications || [],
      });
      Swal.fire({
        icon: "success",
        title: "Saved",
        text: `Lot updated: Crop Name set to “${typedName}”.`,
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

  async function addModification() {
    if (!newModification.trim()) {
      return Swal.fire("No Modification", "Please type something first.", "warning");
    }
    const updated = [...(selectedLot.modifications || []), newModification];
    try {
      await updateDoc(doc(db, "lots", selectedLot.id), {
        modifications: updated,
      });
      setSelectedLot((prev) => ({ ...prev, modifications: updated }));
      setNewModification("");
      Swal.fire("Added", "Modification saved.", "success");
    } catch (e) {
      console.error("addModification:", e);
      Swal.fire("Error", "Could not add. Please try again.", "error");
    }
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
      const byLotIdQuery = query(collection(db, "harvested_crops"), where("lotId", "==", selectedLot.id));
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

  // Pagination logic
  const indexOfLastLot = currentPage * lotsPerPage;
  const indexOfFirstLot = indexOfLastLot - lotsPerPage;
  const currentLots = filteredLots.slice(indexOfFirstLot, indexOfLastLot);
  const totalPages = Math.ceil(filteredLots.length / lotsPerPage);

  function handlePageChange(page) {
    setCurrentPage(page);
  }

  if (loading) return <div>Loading…</div>;

  return (
    <>
      <div className="lots-container">
        <LotsNavbar />
        <div className="lots-content">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", }}>
                      <h2 style={{ marginBottom: "10px", color: "#3d6414" }}>Crop Monitoring</h2>

            <div className="header-right" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <NotificationBell />
              <UserNavbar />
            </div>
          </div>
          <input
            className="search-bar"
            placeholder="Enter Lot Name"
            onChange={(e) => {
              const v = e.target.value.toLowerCase();
              const filtered = lots.filter((l) => l.lotName.toLowerCase().includes(v));
              setFilteredLots(filtered);
              setCurrentPage(1); // Reset to first page on search
            }}
          />
          <div style={{ margin: "10px 0 18px 0", fontWeight: "500", color: "#316109" }}>
            Total Lots: {lots.length}
          </div>
          <div className="lots-monitoring-content">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Lot Size</th>
                  <th>Days Old</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {currentLots.map((lot) => (
                  <tr key={lot.id}>
                    <td>{lot.lotName}</td>
                    <td>{lot.cropType}</td>
                    <td>{lot.lotSize} m²</td>
                    <td>{calculateDaysOld(lot.plantingDate)}</td>
                    <td>
                      <button className="view-btn" onClick={() => viewLot(lot)}>
                        <span role="img" aria-label="View" style={{ marginRight: 6 }}>
                          View
                        </span>
                      </button>{" "}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination controls */}
          {filteredLots.length > lotsPerPage && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: "18px", gap: "8px" }}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                style={{
                  padding: "6px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: currentPage === 1 ? "#e5e7eb" : "#316109",
                  color: currentPage === 1 ? "#888" : "#fff",
                  cursor: currentPage === 1 ? "not-allowed" : "pointer",
                  fontWeight: "bold",
                }}
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i + 1}
                  onClick={() => handlePageChange(i + 1)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "none",
                    background: currentPage === i + 1 ? "#a4c639" : "#f9fafb",
                    color: currentPage === i + 1 ? "#fff" : "#316109",
                    fontWeight: currentPage === i + 1 ? "bold" : "normal",
                    cursor: "pointer",
                  }}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                style={{
                  padding: "6px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: currentPage === totalPages ? "#e5e7eb" : "#316109",
                  color: currentPage === totalPages ? "#888" : "#fff",
                  cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                  fontWeight: "bold",
                }}
              >
                Next
              </button>
            </div>
          )}
          <div className="lots-add-lot">
            <button onClick={openAddModal}>Add Lot</button>
          </div>
        </div>
      </div>

      {/* —— Add Lot Modal —— */}
      {showAddModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add a New Lot</h3>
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
                  cropName: "", // reset cropName when cropType changes
                }))
              }
              className="crop-select"
            >
              <option value="">Select Crop Type</option>
              {cropTypes.map((t, i) => (
                <option key={i} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Enter lot size (m²)"
              value={newLot.lotSize}
              onChange={(e) => setNewLot((prev) => ({ ...prev, lotSize: e.target.value }))}
            />
            <div className="lots-buttons">
              <button onClick={addLot}>Create</button>
              <button onClick={closeAddModal}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* —— View/Edit Lot Modal —— */}
      {selectedLot && (
        <div className="modal">
          <div className="modal-content">
            <h3>{selectedLot.lotName}</h3>
            <div className="modal-icons">
              <button className="history-btn" onClick={viewHistory}>
                History
              </button>
              <button className="delete-btn" onClick={deleteLot}>
                Delete
              </button>
              <button className="close-btn" onClick={closeViewModal}>
                Close
              </button>
            </div>

            {/* Crop Name */}
            <label>
              <strong>Name of Crop:</strong>
            </label>
            <input
              type="text"
              list="crop-suggestions"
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

            {/* Date Planted */}
            <label>
              <strong>Date Planted:</strong>
            </label>
            <input
              type="date"
              value={selectedLot.plantingDate || ""}
              onChange={(e) =>
                setSelectedLot((prev) => ({
                  ...prev,
                  plantingDate: e.target.value,
                }))
              }
            />

            {/* Modification History */}
            <label>
              <strong>Modification History:</strong>
            </label>
            <textarea
              value={toModificationLines(selectedLot.modifications).join("\n")}
              readOnly={!isCleared}
              onChange={(e) =>
                setSelectedLot((prev) => ({
                  ...prev,
                  modifications: e.target.value.split("\n"),
                }))
              }
            />

            <label>
              <strong>Add a New Modification:</strong>
            </label>
            <input type="text" value={newModification} onChange={(e) => setNewModification(e.target.value)} />

            {/* Clear button */}
            <div className="lots-buttons">
              <button onClick={clearData}>Clear Data</button>
              <button className="history-btn" onClick={addModification}>
                Add Modification
              </button>
              <button onClick={() => setShowHarvestModal(true)}>Crop Harvested</button>
              <button onClick={saveLotChanges}>Done</button>
            </div>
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

     
      {/* History Modal */}
      {showHistoryModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>History for {selectedLot?.lotName}</h3>
            <div style={{ marginBottom: "16px", textAlign: "left" }}>
              <div>
                <strong>Date Planted:</strong>{" "}
                {selectedLot?.plantingDate
                  ? new Date(selectedLot.plantingDate).toLocaleDateString()
                  : "N/A"}
              </div>
            </div>
            {harvestLogs.length === 0 ? (
              <p>No records found.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Crop Name</th>
                    <th>Date Harvested</th>
                    <th>Kilos</th>
                    <th>Days Old</th>
                    <th>Modifications</th>
                  </tr>
                </thead>
                <tbody>
                  {harvestLogs.map((log, i) => (
                    <tr key={i}>
                      <td>{log.cropName}</td>
                      <td>{new Date(log.harvestedDate).toLocaleString()}</td>
                      <td>{log.harvestedKilos} kg</td>
                      <td>{log.daysOld} days</td>
                      <td>
                        {log.modifications && log.modifications.length > 0 ? (
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {log.modifications.map((mod, idx) => (
                              <li key={idx}>{formatModification(mod)}</li>
                            ))}
                          </ul>
                        ) : (
                          <span style={{ color: "#888" }}>None</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <button onClick={() => setShowHistoryModal(false)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}