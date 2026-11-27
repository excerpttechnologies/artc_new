"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FaBox,
  FaCogs,
  FaCubes,
  FaDraftingCompass,
  FaIndustry,
  FaTools,
} from "react-icons/fa";
import toolLabTools from "./toolLabTools";
import styles from "./ToolLab.module.css";

const MoldManufacturingEstimator = dynamic(
  () => import("./MoldManufacturingEstimator"),
  {
    ssr: false,
    loading: () => <p className={styles.estimatorLoading} role="status">Loading estimator...</p>,
  },
);

const icons = {
  FaBox,
  FaCogs,
  FaCubes,
  FaDraftingCompass,
  FaIndustry,
  FaTools,
};

const categories = ["All", ...new Set(toolLabTools.map((tool) => tool.category))];
const groupByCategory = {
  Process: "Moulding and machine",
  Design: "Design and structure",
  Material: "Materials and costing",
  Costing: "Materials and costing",
};
const groupOrder = [
  "Moulding and machine",
  "Design and structure",
  "Gates, runners and cooling",
  "Process and quality",
  "Materials and costing",
  "Cost and energy",
  "Converters",
  "Project checks",
  "Other tools",
];

function groupTools(tools) {
  const groups = new Map();
  for (const tool of tools) {
    const title = tool.group || groupByCategory[tool.category] || "Other tools";
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(tool);
  }
  return Array.from(groups, ([title, items]) => ({ title, tools: items }))
    .sort((left, right) => {
      const leftOrder = groupOrder.indexOf(left.title);
      const rightOrder = groupOrder.indexOf(right.title);
      return (leftOrder < 0 ? groupOrder.length : leftOrder) - (rightOrder < 0 ? groupOrder.length : rightOrder);
    });
}

export default function ToolLabIndex() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [shouldLoadEstimator, setShouldLoadEstimator] = useState(false);
  const estimatorRef = useRef(null);

  useEffect(() => {
    const target = estimatorRef.current;
    if (!target) return undefined;
    if (!("IntersectionObserver" in window)) {
      setShouldLoadEstimator(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShouldLoadEstimator(true);
      observer.disconnect();
    }, { rootMargin: "320px 0px" });

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const filteredTools = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return toolLabTools.filter((tool) => {
      const matchesCategory = activeCategory === "All" || tool.category === activeCategory;
      const searchableText = `${tool.name} ${tool.category} ${tool.group || ""} ${tool.description}`.toLocaleLowerCase();
      return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });
  }, [activeCategory, query]);

  const groupedTools = groupTools(filteredTools);

  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>AR Techno Craft · Tool Lab</p>
        <h1 className={styles.title}>Mold design &amp; costing tools</h1>
        <p className={styles.heroText}>
          Browse the currently configured calculators for injection molding teams.
          Additional tools can be added as their names, inputs, and formulas are confirmed.
        </p>
      </section>

      <section className={styles.catalog} aria-labelledby="tool-catalog-title">
        <div className={styles.toolbar}>
          <label className={styles.searchLabel}>
            <span className={styles.visuallyHidden}>Search calculators</span>
            <input
              className={styles.search}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. runner, vent or..."
            />
          </label>
          <label className={styles.categoryFilter}>
            <span>Category</span>
            <select
              className={styles.categorySelect}
              value={activeCategory}
              onChange={(event) => setActiveCategory(event.target.value)}
            >
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
        </div>

        <div className={styles.resultsHeading}>
          <h2 id="tool-catalog-title">Explore the calculators</h2>
          <p aria-live="polite">
            {filteredTools.length} {filteredTools.length === 1 ? "calculator" : "calculators"} found
          </p>
        </div>

        {groupedTools.length > 0 ? (
          <div className={styles.groups}>
            {groupedTools.map((group) => (
              <section className={styles.group} key={group.title} aria-labelledby={`group-${group.title.replace(/\W+/g, "-").toLowerCase()}`}>
                <h3 className={styles.groupTitle} id={`group-${group.title.replace(/\W+/g, "-").toLowerCase()}`}>
                  {group.title}
                </h3>
                <div className={styles.toolRows}>
                  {group.tools.map((tool) => {
                    const Icon = icons[tool.icon] || FaCubes;
                    return (
                      <Link
                        className={styles.toolRow}
                        href={`/tool-lab/${tool.slug}`}
                        key={tool.slug}
                        aria-label={`Open ${tool.name}`}
                      >
                        <span className={styles.rowIcon} aria-hidden="true"><Icon /></span>
                        <span className={styles.rowCopy}>
                          <span className={styles.rowName}>{tool.name}</span>
                          <span className={styles.rowDescription}>{tool.description}</span>
                        </span>
                        <span className={styles.rowCategory}>{tool.category}</span>
                        <span className={styles.rowArrow} aria-hidden="true">↗</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <p className={styles.emptyState}>No calculators match your search. Try another term or category.</p>
        )}
      </section>

      <div ref={estimatorRef}>
        {shouldLoadEstimator && <MoldManufacturingEstimator />}
      </div>
    </main>
  );
}
