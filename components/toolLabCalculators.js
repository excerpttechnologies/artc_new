export const toolLabCalculators = {
  "shrinkage-rate-calculator": {
    fields: [
      { id: "moldDimension", label: "Mold cavity dimension", unit: "mm", defaultValue: "" },
      { id: "partDimension", label: "Finished part dimension", unit: "mm", defaultValue: "" },
    ],
    validate: ({ moldDimension, partDimension }) => (
      moldDimension > partDimension
        ? ""
        : "Mold dimension must be larger than part dimension."
    ),
    formula: ({ moldDimension, partDimension }) => (
      ((moldDimension - partDimension) / moldDimension) * 100
    ),
    resultLabel: "Shrinkage Rate",
    resultUnit: "%",
  },
  "plasticizing-limited-cycle-time": {
    fields: [
      { id: "shotMass", label: "Shot mass", unit: "g", defaultValue: "" },
      { id: "plasticizingRate", label: "Plasticizing rate", unit: "g/s", defaultValue: "", min: 0, minExclusive: true },
    ],
    formula: ({ shotMass, plasticizingRate }) => shotMass / plasticizingRate,
    resultLabel: "Plasticizing-limited cycle time",
    resultUnit: "s",
  },
  "cycle-time-calculator": {
    fields: [
      { id: "injectionTime", label: "Injection time", unit: "s", defaultValue: "" },
      { id: "coolingTime", label: "Cooling time", unit: "s", defaultValue: "" },
      { id: "moldOpenCloseTime", label: "Mold open/close time", unit: "s", defaultValue: "" },
      { id: "ejectionTime", label: "Ejection time", unit: "s", defaultValue: "" },
    ],
    formula: ({ injectionTime, coolingTime, moldOpenCloseTime, ejectionTime }) => (
      injectionTime + coolingTime + moldOpenCloseTime + ejectionTime
    ),
    resultLabel: "Total cycle time",
    resultUnit: "s",
  },
  "shot-weight": {
    fields: [
      { id: "partWeight", label: "Part weight", unit: "g", defaultValue: "" },
      { id: "numberOfCavities", label: "Number of cavities", unit: "cavities", defaultValue: "", min: 1, integer: true },
      { id: "runnerSprueWeight", label: "Runner & sprue weight", unit: "g", defaultValue: "" },
    ],
    formula: ({ partWeight, numberOfCavities, runnerSprueWeight }) => (
      partWeight * numberOfCavities + runnerSprueWeight
    ),
    resultLabel: "Total shot weight",
    resultUnit: "g",
  },
  "clamping-force-estimate": {
    fields: [
      { id: "projectedArea", label: "Projected area", unit: "cm²", defaultValue: "" },
      { id: "cavityPressure", label: "Cavity pressure", unit: "kg/cm²", defaultValue: "" },
    ],
    formula: ({ projectedArea, cavityPressure }) => projectedArea * cavityPressure / 1000,
    resultLabel: "Estimated clamping force",
    resultUnit: "tons",
  },
};
