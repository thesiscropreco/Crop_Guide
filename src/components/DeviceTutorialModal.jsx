import React, { useEffect } from "react";


function SensorIllustration({ mode }) {
  const correct = mode === "correct";
  const groundY = correct ? 172 : 112; // where the soil starts
  const headY = correct ? 64 : 142; // top of the black body

  return (
    <svg
      className="device-tut-svg"
      viewBox="0 0 220 270"
      role="img"
      aria-label={
        correct
          ? "Correct: only the two metal prongs are in the soil, the black body stays above the ground"
          : "Wrong: the whole device is buried in the soil"
      }
    >
      {/* sky */}
      <rect x="0" y="0" width="220" height="270" fill="#eaf3f7" />
      <circle cx="40" cy="38" r="16" fill="#f7d86b" />

      {/* soil */}
      <rect x="0" y={groundY} width="220" height={270 - groundY} fill="#7a5a3a" />
      <rect x="0" y={groundY} width="220" height="10" fill="#5e8a3c" />
      <g fill="#5f4529">
        <circle cx="26" cy={groundY + 34} r="4" />
        <circle cx="188" cy={groundY + 48} r="5" />
        <circle cx="40" cy={groundY + 78} r="3.5" />
        <circle cx="176" cy={groundY + 86} r="4" />
        <circle cx="160" cy={groundY + 22} r="3" />
      </g>

      {/* cable */}
      <path
        d={
          correct
            ? "M110 66 C110 30 168 18 176 46 S150 84 196 72"
            : `M110 ${headY + 2} C110 100 112 80 118 54 C124 30 170 24 180 48`
        }
        fill="none"
        stroke="#1b1b1b"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* black body + blue label */}
      <rect x="78" y={headY} width="64" height="62" rx="9" fill="#262626" />
      <rect x="89" y={headY + 12} width="42" height="32" rx="3" fill="#1fa3d6" />

      {/* two metal prongs */}
      <rect x="91" y={headY + 60} width="6" height={correct ? 96 : 52} rx="3" fill="#bfc3c9" />
      <rect x="123" y={headY + 60} width="6" height={correct ? 96 : 52} rx="3" fill="#bfc3c9" />

      {/* status badge */}
      {correct ? (
        <g transform="translate(184 30)">
          <circle r="20" fill="#3d8b3d" />
          <path d="M-9 1 L-3 8 L10 -7" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : (
        <g transform="translate(184 30)">
          <circle r="20" fill="#c84f4f" />
          <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export default function DeviceTutorialModal({ open, onClose }) {
  // Close with the Escape key
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="device-tut-overlay" onClick={onClose}>
      <div
        className="device-tut-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-tut-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="device-tut-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <h2 id="device-tut-title" className="device-tut-title">How to use the soil sensor</h2>
        <p className="device-tut-lead">
          Push <strong>only the two metal prongs</strong> into the soil.
          Do <strong>not</strong> bury the whole device.
        </p>
        <p className="device-tut-lead device-tut-lead-tl">
          Ipasok lang sa lupa ang <strong>dalawang bakal</strong>. Huwag ibaon ang buong device.
        </p>

        <div className="device-tut-compare">
          <figure className="device-tut-figure device-tut-good">
            <SensorIllustration mode="correct" />
            <figcaption>
              <strong>Correct</strong>
              <span>Only the 2 prongs are in the soil. The black body stays above ground.</span>
              <em>Tama: dalawang bakal lang ang nasa lupa.</em>
            </figcaption>
          </figure>

          <figure className="device-tut-figure device-tut-bad">
            <SensorIllustration mode="wrong" />
            <figcaption>
              <strong>Wrong</strong>
              <span>The whole device is buried. Soil and water can damage it.</span>
              <em>Mali: huwag ibaon ang buong device.</em>
            </figcaption>
          </figure>
        </div>

        <ol className="device-tut-steps">
          <li>Choose a spot near the plant roots.</li>
          <li>Push the two metal prongs straight down into the soil.</li>
          <li>Stop when the prongs are in. Keep the black body and blue sticker above the ground.</li>
        </ol>

        <button type="button" className="device-tut-ok" onClick={onClose}>
          Got it
        </button>
      </div>
    </div>
  );
}