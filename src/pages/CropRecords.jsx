import React, { useState, useEffect } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
} from "recharts";
import LotsNavbar from "../components/Navbar";
import { NotificationBell } from "../components/NotificationBell.jsx";
import { useNavigate } from "react-router-dom";
import "../css/CropRecords.css";
import UserNavbar from "../components/UserNavbar.jsx";
import { db } from "../firebase.js";
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
} from "firebase/firestore";

export default function CropRecords() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const uid = localStorage.getItem("user_uid");
    if (!uid) {
      navigate("/", { replace: true });
      return;
    }
    setUserId(uid);
  }, [navigate]);

  // Lots and Crops states
  const [userLots, setUserLots] = useState([]);
  const [lotsLoading, setLotsLoading] = useState(true);
  const [selectedLotId, setSelectedLotId] = useState("");
  const [harvestedCrops, setHarvestedCrops] = useState([]);
  const [selectedCropId, setSelectedCropId] = useState("");
  const [cropsLoading, setCropsLoading] = useState(false);

  // Calculation states (auto-populated)
  const [estimatedHarvestKg, setEstimatedHarvestKg] = useState("");
  const [totalHarvested, setTotalHarvested] = useState("");
  const [totalSpending, setTotalSpending] = useState("");
  const [desiredMargin, setDesiredMargin] = useState("20"); // Default margin

  const [srp, setSrp] = useState(0);
  const [roi, setRoi] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [profit, setProfit] = useState(0);
  const [cropLossQty, setCropLossQty] = useState(0);
  const [cropLossValue, setCropLossValue] = useState(0);
  const [efficiency, setEfficiency] = useState(0);
  const [chartData, setChartData] = useState([]);
  
  // Plant Spacing Calculator states
  const [selectedSpacingLotId, setSelectedSpacingLotId] = useState("");
  const [selectedLotSize, setSelectedLotSize] = useState(null);
  const [plantSpacing, setPlantSpacing] = useState("");
  const [spacingUnit, setSpacingUnit] = useState("cm");
  const [totalPlants, setTotalPlants] = useState(null);
  const spacingUnits = ["cm", "m", "inches", "ft"];

  // Load user lots
  useEffect(() => {
    if (!userId) {
      setLotsLoading(false);
      return;
    }
    
    const q = query(collection(db, "lots"), where("userId", "==", userId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const lotsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        lotName: doc.data().lotName,
        size: doc.data().lotSize,
        cropType: doc.data().cropType,
        cropName: doc.data().cropName,
        plantingDate: doc.data().plantingDate,
      }));
      setUserLots(lotsData);
      setLotsLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  // Load harvested crops when a lot is selected
  const onLotChanged = async (lotId) => {
    setSelectedLotId(lotId);
    setSelectedCropId("");
    setHarvestedCrops([]);
    
    // Reset calculation fields
    setEstimatedHarvestKg("");
    setTotalHarvested("");
    setTotalSpending("");
    setDesiredMargin("20");
    resetResults();

    if (!lotId) return;

    setCropsLoading(true);
    try {
      const q = query(
        collection(db, "harvested_crops"),
        where("userId", "==", userId)
      );
      const snapshot = await getDocs(q);
      const crops = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter((crop) => crop.lotName === userLots.find(l => l.id === lotId)?.lotName);
      
      setHarvestedCrops(crops);
    } catch (error) {
      console.error("Error loading harvested crops:", error);
      alert("Failed to load harvested crops.");
    } finally {
      setCropsLoading(false);
    }
  };

  // Calculate total expenses from modifications
  const calculateTotalExpenses = async (cropData) => {
    let totalExpenses = 0;
    
    // Get expenses from modifications array
    if (cropData.modifications && Array.isArray(cropData.modifications)) {
      for (const mod of cropData.modifications) {
        if (mod.cost || mod.amount || mod.expense) {
          totalExpenses += parseFloat(mod.cost || mod.amount || mod.expense || 0);
        }
      }
    }

    // If no modifications, try to get from the lot's expense records
    if (totalExpenses === 0 && selectedLotId) {
      try {
        const expensesQuery = query(
          collection(db, "expenses"),
          where("lotId", "==", selectedLotId),
          where("userId", "==", userId)
        );
        const expensesSnapshot = await getDocs(expensesQuery);
        expensesSnapshot.forEach((doc) => {
          const expenseData = doc.data();
          totalExpenses += parseFloat(expenseData.amount || expenseData.cost || 0);
        });
      } catch (error) {
        console.error("Error loading expenses:", error);
      }
    }

    return totalExpenses;
  };

  // Calculate estimated harvest based on lot size and historical data
  const estimateHarvestQuantity = (lotSize, cropType) => {
    // Average yield per square meter for different crop types (in kg)
    const yieldRates = {
      "Gulay (Vegetables)": 3.5,
      "Prutas (Fruits)": 4.0,
      "Ornamental": 2.0,
      "Herbs": 1.5,
      "Root Crops": 5.0,
      "Leafy Vegetables": 3.0,
    };
    
    const rate = yieldRates[cropType] || 3.0; // Default 3kg per m²
    return Math.floor(lotSize * rate);
  };

  // Load crop data when a crop is selected
  const onCropChanged = async (cropId) => {
    setSelectedCropId(cropId);
    const crop = harvestedCrops.find((c) => c.id === cropId);
    
    if (crop) {
      // Auto-fill harvested quantity
      const harvested = crop.harvestedKilos || crop.quantityHarvested || 0;
      setTotalHarvested(harvested);

      // Auto-fill or estimate harvest in kg
      const estimated = crop.estimatedHarvest || estimateHarvestQuantity(crop.lotSize || 100, crop.cropType);
      setEstimatedHarvestKg(estimated);

      // Calculate total expenses
      const expenses = await calculateTotalExpenses(crop);
      setTotalSpending(expenses);

      // Auto-calculate ROI
      setTimeout(() => {
        if (harvested > 0 && expenses > 0) {
          calculateROI();
        }
      }, 200);
    }
  };

  const resetResults = () => {
    setSrp(0);
    setTotalEarnings(0);
    setProfit(0);
    setRoi(0);
    setCropLossQty(0);
    setCropLossValue(0);
    setEfficiency(0);
    setChartData([]);
  };

  const calculateROI = () => {
    const estimated = parseFloat(estimatedHarvestKg) || 0;
    const harvested = parseFloat(totalHarvested) || 0;
    const margin = parseFloat(desiredMargin) || 0;
    const spent = parseFloat(totalSpending) || 0;

    if (harvested === 0) {
      alert("No harvested crops to calculate.");
      return;
    }

    if (spent === 0) {
      alert("No expenses recorded. Please add expenses or enter manually.");
      return;
    }

    const calculatedSrp = (spent * (1 + margin / 100)) / harvested;
    const earnings = calculatedSrp * harvested;
    const calculatedProfit = earnings - spent;
    const calculatedRoi = (calculatedProfit / spent) * 100;
    const lossQty = estimated > harvested ? estimated - harvested : 0;
    const lossValue = lossQty > 0 ? lossQty * calculatedSrp : 0;
    const eff = estimated > 0 ? (harvested / estimated) * 100 : 100;

    setSrp(calculatedSrp);
    setTotalEarnings(earnings);
    setProfit(calculatedProfit);
    setRoi(calculatedRoi);
    setCropLossQty(lossQty);
    setCropLossValue(lossValue);
    setEfficiency(eff);

    const pts = [];
    const min = calculatedSrp * 0.8;
    const max = calculatedSrp * 1.2;
    const step = (max - min) / 10;
    for (let s = min; s <= max; s += step) {
      const ptEarnings = s * harvested;
      const ptRoi = ((ptEarnings - spent) / spent) * 100;
      pts.push({
        sales: parseFloat(s.toFixed(2)),
        roi: parseFloat(ptRoi.toFixed(2)),
      });
    }
    setChartData(pts);
  };

  const onSpacingLotChanged = (lotId) => {
    setSelectedSpacingLotId(lotId);
    const lot = userLots.find(l => l.id === lotId);
    setSelectedLotSize(lot ? lot.size : null);
    setTotalPlants(null); 
  };

  const calculateTotalPlants = () => {
    if (!selectedLotSize || !plantSpacing) {
      alert("Please select a lot and enter plant spacing.");
      return;
    }

    const spacing = parseFloat(plantSpacing);
    if (spacing <= 0) {
      alert("Please enter a valid plant spacing.");
      return;
    }

    let spacingInMeters = spacing;
    switch (spacingUnit) {
      case "cm":
        spacingInMeters = spacing / 100;
        break;
      case "inches":
        spacingInMeters = spacing * 0.0254;
        break;
      case "ft":
        spacingInMeters = spacing * 0.3048;
        break;
      default: 
        spacingInMeters = spacing;
    }

    const plantsPerSqM = 1 / (spacingInMeters * spacingInMeters);
    const total = Math.floor(selectedLotSize * plantsPerSqM);
    setTotalPlants(total);
  };

  return (
    <div className="crop-records-container">
      <LotsNavbar />
      <div className="crop-records-content">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem" }}>
          <h2 style={{ marginBottom: "10px", color: "#3d6414" }}>Crop Records & Analysis</h2>
          <div className="header-right" style={{ display: "flex" }}>
            <div style={{display:'flex'}}>
              <NotificationBell />
              <UserNavbar />
            </div>
          </div>
        </div>

        <div className="crop-records-sections">
          {/* Calculator Section with Dropdowns */}
          <div className="calc-section">
            <h3>Financial Calculator</h3>
            
            {/* Selection Dropdowns */}
            <div className="selection-inputs-inline">
              <div className="selection-input-group">
                <label htmlFor="lot-select">Select Lot</label>
                <select
                  id="lot-select"
                  value={selectedLotId}
                  onChange={(e) => onLotChanged(e.target.value)}
                  className="selection-dropdown"
                  disabled={lotsLoading}
                >
                  <option value="">
                    {lotsLoading ? "Loading lots..." : userLots.length === 0 ? "No lots available" : "Choose a lot..."}
                  </option>
                  {userLots.map((lot) => (
                    <option key={lot.id} value={lot.id}>
                      {lot.lotName} - {lot.cropName || lot.cropType} ({lot.size} m²)
                    </option>
                  ))}
                </select>
              </div>

              <div className="selection-input-group">
                <label htmlFor="crop-select">Select Harvested Crop</label>
                <select
                  id="crop-select"
                  value={selectedCropId}
                  onChange={(e) => onCropChanged(e.target.value)}
                  className="selection-dropdown"
                  disabled={!selectedLotId || cropsLoading}
                >
                  <option value="">
                    {!selectedLotId 
                      ? "Select a lot first" 
                      : cropsLoading 
                      ? "Loading crops..." 
                      : harvestedCrops.length === 0 
                      ? "No harvested crops in this lot" 
                      : "Choose a harvested crop..."}
                  </option>
                  {harvestedCrops.map((crop) => (
                    <option key={crop.id} value={crop.id}>
                      {crop.cropName || crop.cropType} - {crop.harvestedKilos} kg (Harvested: {new Date(crop.harvestedDate).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Display and Edit Harvest Information - Always Visible */}
            <div className="harvest-info-display">
              {/* Read-only: Total Harvested */}
              <div className="info-row">
                <span className="info-label">Actual Harvest:</span>
                <span className="info-value readonly">{totalHarvested || "0"} kg</span>
              </div>
              
              {/* Editable: Estimated Harvest */}
              <div className="info-row editable-row">
                <label htmlFor="estimated-input" className="info-label">Expected Harvest:</label>
                <div className="input-with-unit">
                  <input
                    id="estimated-input"
                    type="number"
                    value={estimatedHarvestKg}
                    onChange={(e) => setEstimatedHarvestKg(e.target.value)}
                    className="info-input editable with-unit"
                    placeholder="Enter kg"
                  />
                  <span className="unit-label">kg</span>
                </div>
              </div>
              
              {/* Editable: Total Expenses */}
              <div className="info-row editable-row">
                <label htmlFor="expenses-input" className="info-label">Total Expenses:</label>
                <div className="input-with-currency">
                  <span className="currency-symbol">₱</span>
                  <input
                    id="expenses-input"
                    type="number"
                    value={totalSpending}
                    onChange={(e) => setTotalSpending(e.target.value)}
                    className="info-input editable with-currency"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
              </div>
            </div>
            
            <div className="calc-other-inputs">
              <div className="input-with-label">
                <label htmlFor="margin-input">Desired Profit Margin (%)</label>
                <input
                  id="margin-input"
                  type="number"
                  value={desiredMargin}
                  onChange={(e) => setDesiredMargin(e.target.value)}
                  placeholder="e.g. 20"
                  className="margin-input"
                />
              </div>
            </div>

            <button 
              className="calc-btn" 
              onClick={calculateROI}
            >
              Calculate ROI & Pricing
            </button>
          </div>

          {/* Financial Summary Section - Always Visible */}
          <div className="summary-section">
            <h3>Financial Summary</h3>
            {!selectedCropId && (
              <div className="summary-empty-state">
                <span className="empty-icon">📋</span>
                <p>Select a lot and harvested crop to view financial analysis</p>
              </div>
            )}
            <div className="summary-grid">
              <div className="summary-item highlight">
                <span className="summary-label">Suggested Retail Price (SRP):</span>
                <span className="summary-value">₱{srp.toFixed(2)}/kg</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Total Earnings:</span>
                <span className="summary-value positive">₱{totalEarnings.toFixed(2)}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Total Expenses:</span>
                <span className="summary-value negative">₱{parseFloat(totalSpending || 0).toFixed(2)}</span>
              </div>
              <div className="summary-item highlight">
                <span className="summary-label">Net Profit:</span>
                <span className="summary-value" style={{ color: profit >= 0 ? '#4caf50' : '#f44336' }}>
                  ₱{profit.toFixed(2)}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Return on Investment:</span>
                <span className="summary-value">{roi.toFixed(2)}%</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Crop Loss Quantity:</span>
                <span className="summary-value">{cropLossQty.toFixed(2)} kg</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Total Crop Loss Value:</span>
                <span className="summary-value negative">₱{cropLossValue.toFixed(2)}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Harvest Efficiency:</span>
                <span className="summary-value">{efficiency.toFixed(2)}%</span>
              </div>
            </div>
          </div>

          {/* Chart Section */}
          <div className="chart-section">
            <h3>ROI Analysis Chart</h3>
            <p className="chart-subtitle">Visualize ROI at different price points</p>
            {chartData.length === 0 ? (
              <div className="chart-empty-state">
                <span className="empty-icon">📊</span>
                <p>Calculate ROI to generate the analysis chart</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    type="number" 
                    dataKey="sales" 
                    name="SRP (₱)" 
                    unit="₱"
                    label={{ value: 'Price per kg (₱)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="roi" 
                    name="ROI (%)" 
                    unit="%"
                    label={{ value: 'ROI (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Scatter name="ROI vs Price" data={chartData} fill="#3d6414" />
                  <Line
                    type="monotone"
                    dataKey="roi"
                    data={chartData}
                    stroke="#8bc34a"
                    strokeWidth={2}
                    dot={false}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Plant Spacing Calculator Section */}
                <div className="plant-spacing-horizontal">
            <div className="spacing-horizontal-header">
              <div className="spacing-title-section">
                <span className="spacing-icon"></span>
                <h3>Plant Spacing Calculator</h3>
                <p className="spacing-subtitle">Calculate optimal plant distribution for your lots</p>
              </div>
            </div>

            <div className="spacing-horizontal-content">
              {/* First Row: Select Lot and Plant Spacing */}
              <div className="spacing-inputs-row">
                <div className="spacing-input-group">
                  <label htmlFor="lot-select-horizontal">Select Lot</label>
                  <select
                    id="lot-select-horizontal"
                    value={selectedSpacingLotId}
                    onChange={(e) => onSpacingLotChanged(e.target.value)}
                    className="spacing-select-horizontal"
                    disabled={lotsLoading}
                  >
                    <option value="">
                      {lotsLoading ? "Loading lots..." : userLots.length === 0 ? "No lots available" : "Choose a lot..."}
                    </option>
                    {userLots.map((lot) => (
                      <option key={lot.id} value={lot.id}>
                        {lot.lotName} ({lot.size} m²)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="spacing-input-group">
                  <label htmlFor="plant-spacing-horizontal">Plant Spacing</label>
                  <input
                    id="plant-spacing-horizontal"
                    type="number"
                    value={plantSpacing}
                    onChange={(e) => setPlantSpacing(e.target.value)}
                    placeholder="e.g., 30"
                    className="spacing-input-horizontal"
                  />
                </div>
              </div>

              {/* Second Row: Unit and Calculate Button */}
              <div className="spacing-inputs-row-second">
                <div className="spacing-input-group spacing-unit-group">
                  <label htmlFor="spacing-unit-horizontal">Unit</label>
                  <select
                    id="spacing-unit-horizontal"
                    value={spacingUnit}
                    onChange={(e) => setSpacingUnit(e.target.value)}
                    className="spacing-unit-select"
                  >
                    {spacingUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="spacing-calculate-group">
                  <label style={{ visibility: 'hidden' }}>.</label>
                  <button
                    onClick={calculateTotalPlants}
                    className="calculate-plants-btn-horizontal"
                  >
                    <span className="btn-icon"></span>
                    Calculate
                  </button>
                </div>
              </div>

              {/* Results Section */}
              <div className="spacing-results-section">
                {selectedLotSize && (
                  <div className="lot-info-horizontal">
                    <span className="lot-info-label">Selected Lot Size:</span>
                    <span className="lot-info-value">{selectedLotSize.toFixed(2)} m²</span>
                  </div>
                )}
                
                {totalPlants !== null && (
                  <div className="plants-result-horizontal">
                    <span className="result-icon">🌱</span>
                    <div className="result-content">
                      <span className="result-label">Estimated Total Plants:</span>
                      <span className="result-number">{totalPlants.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}