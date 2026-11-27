"use client";

import { useMemo, useState } from "react";
import styles from "./MoldManufacturingEstimator.module.css";

const RESINS = {
  PP: { density: 0.9, cavityPressure: 250 },
  PE: { density: 0.95, cavityPressure: 250 },
  ABS: { density: 1.04, cavityPressure: 350 },
  PS: { density: 1.05, cavityPressure: 350 },
  PC: { density: 1.2, cavityPressure: 400 },
  PA6: { density: 1.13, cavityPressure: 400 },
};

const NUMERIC_FIELDS = [
  { id: "partWeight", label: "Part weight per cavity", unit: "g", min: 0.01 },
  { id: "wallThickness", label: "Average wall thickness", unit: "mm", min: 0.1 },
  { id: "length", label: "Part length / diameter", unit: "mm", min: 0.1 },
  { id: "width", label: "Part width", unit: "mm", min: 0.1 },
  { id: "height", label: "Part height", unit: "mm", min: 0.1 },
  { id: "cavities", label: "Number of cavities", unit: "cavities", min: 1, integer: true },
  { id: "gapX", label: "Cavity-to-cavity gap (X)", unit: "mm", min: 0 },
  { id: "gapY", label: "Cavity-to-cavity gap (Y)", unit: "mm", min: 0 },
  { id: "sideActions", label: "Number of side actions", unit: "actions", min: 0, integer: true },
  { id: "sliderTravel", label: "Slider travel", unit: "mm", min: 0 },
];

const INITIAL_VALUES = {
  resin: "PP",
  geometry: "rectangular",
  partWeight: "",
  wallThickness: "",
  length: "",
  width: "",
  height: "",
  cavities: "",
  gapX: "",
  gapY: "",
  sideActions: "",
  sliderTravel: "",
};

function formatNumber(value, digits = 2) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(value);
}

function buildEstimate(values, fields) {
  for (const field of fields) {
    const raw = values[field.id]?.trim();
    if (!raw) return { error: `${field.label} is required.`, results: null };
    const number = Number(raw);
    if (!Number.isFinite(number)) return { error: `${field.label} must be a number.`, results: null };
    if (number < field.min) return { error: `${field.label} must be at least ${field.min}.`, results: null };
    if (field.integer && !Number.isInteger(number)) {
      return { error: `${field.label} must be a whole number.`, results: null };
    }
  }

  const numbers = Object.fromEntries(fields.map((field) => [field.id, Number(values[field.id])]));
  if (numbers.sideActions > 0 && numbers.sliderTravel <= 0) {
    return { error: "Enter a slider travel when side actions are included.", results: null };
  }

  const resin = RESINS[values.resin];
  const isRound = values.geometry === "round";
  const cavityWidth = isRound ? numbers.length : numbers.width;
  const cavityLength = numbers.length;
  const projectedAreaPerCavity = isRound
    ? (Math.PI * numbers.length ** 2) / 4 / 100
    : (numbers.length * numbers.width) / 100;
  const projectedAreaWithRunnerAllowance = projectedAreaPerCavity * numbers.cavities * 1.2;
  const clampTonnage = projectedAreaWithRunnerAllowance * resin.cavityPressure * 1.2 / 1000;
  const estimatedShotWeight = numbers.partWeight * numbers.cavities * 1.2;
  const targetShotCapacity = estimatedShotWeight / 0.75;
  const columns = Math.ceil(Math.sqrt(numbers.cavities));
  const rows = Math.ceil(numbers.cavities / columns);
  const sliderClearance = numbers.sideActions > 0 ? numbers.sliderTravel * 2 : 0;
  const moldWidth = columns * cavityWidth + (columns - 1) * numbers.gapX + 100 + sliderClearance;
  const moldLength = rows * cavityLength + (rows - 1) * numbers.gapY + 100;
  const moldThickness = Math.max(150, numbers.height * 2 + 100 + sliderClearance);

  return {
    error: "",
    results: [
      { label: "Estimated clamp force", value: formatNumber(clampTonnage), unit: "tonnes" },
      { label: "Projected area incl. runner allowance", value: formatNumber(projectedAreaWithRunnerAllowance), unit: "cm²" },
      { label: "Estimated shot weight incl. runner allowance", value: formatNumber(estimatedShotWeight), unit: "g" },
      { label: "Target machine shot capacity at 75% utilization", value: formatNumber(targetShotCapacity), unit: "g" },
      { label: "Estimated net material volume per part", value: formatNumber(numbers.partWeight / resin.density), unit: "cm³" },
      { label: "Approximate mold base envelope", value: `${Math.ceil(moldWidth)} × ${Math.ceil(moldLength)} × ${Math.ceil(moldThickness)}`, unit: "mm" },
      { label: "Average wall thickness entered", value: formatNumber(numbers.wallThickness), unit: "mm" },
    ],
  };
}

export default function MoldManufacturingEstimator() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const visibleNumericFields = useMemo(
    () => values.geometry === "round"
      ? NUMERIC_FIELDS.filter((field) => field.id !== "width")
      : NUMERIC_FIELDS,
    [values.geometry],
  );
  const estimate = useMemo(
    () => buildEstimate(values, visibleNumericFields),
    [values, visibleNumericFields],
  );
  const hasInput = visibleNumericFields.some((field) => String(values[field.id] ?? "").trim());

  function updateValue(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  return (
    <section className={styles.estimator} aria-labelledby="mold-estimator-title">
      <header className={styles.heading}>
        <p className={styles.eyebrow}>GUIDED MOLD DESIGN TOOL</p>
        <h2 id="mold-estimator-title">Mold Manufacturing Estimator</h2>
        <p>
          Enter the part envelope, resin, weight, wall thickness, cavity count, and any slider travel
          for a preliminary mold and machine screening estimate. Final requirements depend on the
          actual part, mold design, and process.
        </p>
      </header>

      <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
        <div className={styles.fieldGrid}>
          <label className={styles.field}>
            <span>Resin type</span>
            <select value={values.resin} onChange={(event) => updateValue("resin", event.target.value)}>
              {Object.keys(RESINS).map((resin) => <option key={resin} value={resin}>{resin}</option>)}
            </select>
          </label>

          <label className={styles.field}>
            <span>Part geometry</span>
            <select value={values.geometry} onChange={(event) => updateValue("geometry", event.target.value)}>
              <option value="rectangular">Rectangular</option>
              <option value="round">Round</option>
            </select>
          </label>

          {visibleNumericFields.map((field) => (
            <label className={styles.field} key={field.id}>
              <span>{field.label}</span>
              <span className={styles.inputWrap}>
                <input
                  type="number"
                  inputMode={field.integer ? "numeric" : "decimal"}
                  min={field.min}
                  step={field.integer ? 1 : "any"}
                  value={values[field.id]}
                  required
                  onChange={(event) => updateValue(field.id, event.target.value)}
                />
                <span className={styles.unit}>{field.unit}</span>
              </span>
            </label>
          ))}
        </div>
      </form>

      <section className={styles.results} aria-live="polite" aria-label="Mold manufacturing estimate">
        <p className={styles.resultsTitle}>CALCULATED RESULTS</p>
        {estimate.results ? (
          <dl className={styles.resultList}>
            {estimate.results.map((result) => (
              <div className={styles.resultRow} key={result.label}>
                <dt>{result.label}</dt>
                <dd>{result.value} {result.unit}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={styles.placeholder}>Enter valid values for all visible fields</p>
        )}
        {estimate.error && hasInput && <p className={styles.error} role="alert">{estimate.error}</p>}
      </section>

      <p className={styles.assumptions}>
        Screening assumptions: runner weight is estimated at 20% of part shot weight; shot capacity
        is limited to 75% utilization; clamp force uses a 1.2 safety factor and resin-based cavity
        pressure (PP/PE 250, ABS/PS 350, PC/PA6 400 kg/cm²). The mold envelope uses a balanced cavity
        grid, 100 mm total border allowance, and twice the slider travel when side actions are present;
        mold thickness is screened as at least 150 mm or twice the part height plus allowances.
        Wall thickness is recorded for review, not used to predict cooling time. These are preliminary
        estimates, not a mold design or machine selection.
      </p>
    </section>
  );
}
