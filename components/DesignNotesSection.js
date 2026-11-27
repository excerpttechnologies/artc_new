import styles from "./DesignNotesSection.module.css";

const DESIGN_NOTES = [
  {
    number: "01",
    title: "Tolerance planning",
    description: "Define critical fit, seal, and functional dimensions first. A target such as ±0.01 mm may suit selected features, subject to resin, geometry, tooling, process control, and inspection. Confirm feasibility for each part.",
  },
  {
    number: "02",
    title: "Design for manufacturability",
    description: "Review wall thickness, draft, ribs, bosses, undercuts, parting lines, gates, and ejection before cutting steel. Early design checks can help reduce tooling changes and production risk.",
  },
  {
    number: "03",
    title: "Material selection",
    description: "Choose a resin grade for the part's strength, stiffness, impact, heat and chemical exposure, appearance, cost, and shrinkage. Material choice affects cavity design and final part dimensions.",
  },
  {
    number: "04",
    title: "Runner and gate design",
    description: "Plan the resin path and gate location around cavity balance, fill pressure, weld lines, gate marks, and material use. Hot runner systems may be considered for suitable tooling and production needs.",
  },
  {
    number: "05",
    title: "Cooling design",
    description: "Cooling layout influences temperature balance, cycle time, shrinkage, and warpage. Place channels with the part geometry and expected production process in mind.",
  },
  {
    number: "06",
    title: "Mold flow analysis",
    description: "CAE simulation can help review filling, pressure, air traps, weld lines, and cooling behaviour before the tool is built. Validate the finished mould with trial parts.",
  },
];

export default function DesignNotesSection() {
  return (
    <section className={styles.section} aria-labelledby="design-notes-heading">
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>DESIGN NOTES</p>
          <h2 className={styles.heading} id="design-notes-heading">Plan the Mold Before It&apos;s Built</h2>
          <p className={styles.intro}>
            Good mould development brings part function, material behaviour, tooling design, and production requirements together early.
          </p>
        </header>

        <div className={styles.grid}>
          {DESIGN_NOTES.map((note) => (
            <article className={styles.card} key={note.number}>
              <span className={styles.number}>{note.number}</span>
              <h3 className={styles.cardTitle}>{note.title}</h3>
              <p className={styles.description}>{note.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
