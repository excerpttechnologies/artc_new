const toolLabTools = [
  {
    slug: "shrinkage-rate-calculator",
    name: "Shrinkage Rate Calculator",
    category: "Material",
    description: "Compare mold and finished-part dimensions for shrinkage planning.",
    icon: "FaCubes",
    calculatorId: "shrinkage-rate-calculator",
  },
  {
    slug: "plasticizing-limited-cycle-time",
    name: "Plasticizing-Limited Cycle Time",
    category: "Process",
    description: "Estimate the cycle-time limit imposed by the machine plasticizing rate.",
    icon: "FaCogs",
    calculatorId: "plasticizing-limited-cycle-time",
  },
  {
    slug: "cycle-time-calculator",
    name: "Cycle Time Calculator",
    category: "Process",
    description: "Add injection, cooling, mold movement, and ejection times for a cycle estimate.",
    icon: "FaCogs",
    calculatorId: "cycle-time-calculator",
  },
  {
    slug: "shot-weight",
    name: "Shot Weight",
    category: "Material",
    description: "Estimate total shot weight from part weight, cavity count, and runner weight.",
    icon: "FaBox",
    calculatorId: "shot-weight",
  },
  {
    slug: "material-cost-calculator",
    name: "Material Cost Calculator",
    category: "Costing",
    description: "Prepare a material-cost estimate using part weight and resin pricing.",
    icon: "FaBox",
  },
  {
    slug: "mold-cost-estimator",
    name: "Mold Cost Estimator",
    category: "Costing",
    description: "Explore the key inputs used when planning a mold-cost estimate.",
    icon: "FaTools",
  },
  {
    slug: "clamping-force-estimate",
    aliases: ["clamping-force-calculator"],
    name: "Clamping Force Estimate",
    category: "Process",
    description: "Estimate clamp tonnage from projected area and cavity pressure.",
    icon: "FaIndustry",
    calculatorId: "clamping-force-estimate",
  },
  {
    slug: "injection-pressure-calculator",
    name: "Injection Pressure Calculator",
    category: "Design",
    description: "Explore the inputs involved in injection-pressure planning.",
    icon: "FaDraftingCompass",
  },
];

export function getToolLabTool(slug) {
  return toolLabTools.find((tool) => tool.slug === slug || tool.aliases?.includes(slug)) || null;
}

export default toolLabTools;
