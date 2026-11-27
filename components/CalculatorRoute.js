"use client";

import CalculatorModal from "./CalculatorModal";
import { toolLabCalculators } from "./toolLabCalculators";
import { getToolLabTool } from "./toolLabTools";

export default function CalculatorRoute({ slug }) {
  const tool = getToolLabTool(slug);
  const calculator = tool?.calculatorId ? toolLabCalculators[tool.calculatorId] : null;

  return (
    <CalculatorModal
      key={slug}
      title={tool.name}
      description={tool.description}
      fields={calculator?.fields}
      formula={calculator?.formula}
      validate={calculator?.validate}
      resultLabel={calculator?.resultLabel || "Calculated result"}
      resultUnit={calculator?.resultUnit || ""}
      diagram={calculator?.diagram}
      assumptions={calculator?.assumptions || ""}
    />
  );
}
