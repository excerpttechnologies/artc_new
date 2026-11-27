"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./CalculatorModal.module.css";

function makeValues(fields, useDefaults) {
  return Object.fromEntries(
    fields.map((field) => [
      field.id,
      useDefaults ? String(field.defaultValue ?? "") : "",
    ]),
  );
}

function getFieldError(field, rawValue) {
  const value = String(rawValue ?? "").trim();
  if (!value) return field.required === false ? "" : `${field.label} is required.`;

  if (Array.isArray(field.options)) {
    const optionValues = field.options.map((option) => (
      typeof option === "string" ? option : String(option.value)
    ));
    return optionValues.includes(value) ? "" : `Choose a valid ${field.label.toLowerCase()}.`;
  }
  if (field.type === "text") return "";

  const number = Number(value);
  if (!Number.isFinite(number)) return `${field.label} must be a number.`;
  if (!field.allowNegative && number < 0) return `${field.label} cannot be negative.`;
  if (field.min !== undefined && (field.minExclusive ? number <= field.min : number < field.min)) {
    return `${field.label} must be ${field.minExclusive ? "greater than" : "at least"} ${field.min}.`;
  }
  if (field.max !== undefined && number > field.max) return `${field.label} must be no more than ${field.max}.`;
  if (field.integer && !Number.isInteger(number)) return `${field.label} must be a whole number.`;
  return "";
}

function formatValue(value) {
  if (typeof value !== "number") return String(value);
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
}

function normalizeResults(result, resultLabel, resultUnit) {
  if (Array.isArray(result)) return result;
  if (result && typeof result === "object" && Array.isArray(result.results)) return result.results;
  if (result && typeof result === "object" && "value" in result) return [result];
  return [{ label: resultLabel, value: result, unit: resultUnit }];
}

function isValidResult(value) {
  return (typeof value === "string" && Boolean(value.trim())) ||
    (typeof value === "number" && Number.isFinite(value));
}

export default function CalculatorModal({
  title,
  description,
  fields = [],
  formula,
  validate,
  resultLabel = "Calculated result",
  resultUnit = "",
  diagram = {},
  assumptions = "",
  backHref = "/tool-lab",
}) {
  const router = useRouter();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const [values, setValues] = useState(() => makeValues(fields, true));
  const inputPrefix = useMemo(() => `calculator-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, [title]);

  const close = useCallback(() => router.push(backHref), [backHref, router]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeys(event) {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled)',
      );
      if (!focusable?.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const focusIsOutside = !dialogRef.current.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || focusIsOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || focusIsOutside)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeys);
    return () => {
      document.removeEventListener("keydown", handleKeys);
      document.body.style.overflow = previousOverflow;
    };
  }, [close]);

  const calculation = useMemo(() => {
    if (!fields.length || typeof formula !== "function") {
      return { outputs: null, error: "", configured: false };
    }

    for (const field of fields) {
      const error = getFieldError(field, values[field.id]);
      if (error) return { outputs: null, error, configured: true };
    }

    const parsedValues = Object.fromEntries(fields.map((field) => [
      field.id,
      Array.isArray(field.options) || field.type === "text"
        ? values[field.id]
        : Number(values[field.id]),
    ]));
    const validationError = validate?.(parsedValues);
    if (validationError) return { outputs: null, error: validationError, configured: true };

    const outputs = normalizeResults(formula(parsedValues), resultLabel, resultUnit);
    if (!outputs.length || outputs.some((output) => !output || !isValidResult(output.value))) {
      return {
        outputs: null,
        error: "The result could not be calculated from these values.",
        configured: true,
      };
    }

    return { outputs, error: "", configured: true };
  }, [fields, formula, resultLabel, resultUnit, validate, values]);

  const inputLabels = fields.map((field) => field.shortLabel || field.label);
  const sourceLabel = diagram.source ||
    (inputLabels.length > 2 ? `${inputLabels.length} input fields` : inputLabels.join(" + ")) ||
    "Calculator inputs";
  const outputLabel = diagram.output || resultLabel;
  const describedInputs = inputLabels.slice(0, 3).join(", ");
  const extraInputCount = inputLabels.length - 3;
  const caption = diagram.caption || (inputLabels.length > 2
    ? `${describedInputs}${extraInputCount > 0 ? ` and ${extraInputCount} other input${extraInputCount === 1 ? "" : "s"}` : ""} feed the calculation to estimate ${outputLabel.toLowerCase()}.`
    : `${sourceLabel} feed the calculation to estimate ${outputLabel.toLowerCase()}.`);
  const hasInput = fields.some((field) => String(values[field.id] ?? "").trim());

  return (
    <div
      className={styles.backdrop}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${inputPrefix}-title`}
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Tool Lab calculator</p>
            <h1 id={`${inputPrefix}-title`}>{title}</h1>
          </div>
          <button
            ref={closeButtonRef}
            className={styles.closeButton}
            type="button"
            aria-label="Close calculator"
            onClick={close}
          >
            ×
          </button>
        </header>

        <div className={styles.content}>
          <p className={styles.description}>{description}</p>

          <figure className={styles.diagram}>
            <div className={styles.diagramFlow} role="img" aria-label={`${sourceLabel} to ${outputLabel}`}>
              <span className={styles.diagramNode}>{sourceLabel}</span>
              <span className={styles.diagramArrow} aria-hidden="true">→</span>
              <span className={`${styles.diagramNode} ${styles.diagramResult}`}>{outputLabel}</span>
            </div>
            <figcaption>{caption}</figcaption>
          </figure>

          <div className={styles.fieldGrid}>
            {fields.map((field) => {
              const value = values[field.id] ?? "";
              const fieldError = getFieldError(field, value);
              const fieldId = `${inputPrefix}-${field.id}`;
              const errorId = `${fieldId}-error`;

              return (
                <label className={styles.field} htmlFor={fieldId} key={field.id}>
                  <span className={styles.fieldLabel}>{field.label}</span>
                  <span className={styles.inputWrap}>
                    {Array.isArray(field.options) ? (
                      <select
                        id={fieldId}
                        className={styles.fieldInput}
                        value={value}
                        required={field.required !== false}
                        aria-invalid={Boolean(value && fieldError)}
                        aria-describedby={fieldError && value ? errorId : undefined}
                        onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
                      >
                        <option value="">Select…</option>
                        {field.options.map((option) => {
                          const optionValue = typeof option === "string" ? option : String(option.value);
                          const optionLabel = typeof option === "string" ? option : option.label;
                          return <option value={optionValue} key={optionValue}>{optionLabel}</option>;
                        })}
                      </select>
                    ) : (
                      <input
                        id={fieldId}
                        className={styles.fieldInput}
                        type={field.type || "number"}
                        inputMode={field.integer ? "numeric" : "decimal"}
                        min={field.min ?? (field.allowNegative ? undefined : 0)}
                        max={field.max}
                        step={field.integer ? 1 : "any"}
                        value={value}
                        required={field.required !== false}
                        aria-invalid={Boolean(value && fieldError)}
                        aria-describedby={fieldError && value ? errorId : undefined}
                        onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
                      />
                    )}
                    {field.unit && <span className={styles.unit}>{field.unit}</span>}
                  </span>
                  {fieldError && value && <span className={styles.fieldError} id={errorId}>{fieldError}</span>}
                  {field.hint && <span className={styles.fieldHint}>{field.hint}</span>}
                </label>
              );
            })}
          </div>

          <section className={styles.results} aria-live="polite" aria-label="Calculated results">
            <p className={styles.resultsTitle}>CALCULATED RESULTS</p>
            {calculation.outputs ? (
              <dl className={styles.resultList}>
                {calculation.outputs.map((output, index) => (
                  <div className={styles.resultRow} key={`${output.label || resultLabel}-${index}`}>
                    <dt>{output.label || resultLabel}</dt>
                    <dd>{formatValue(output.value)}{output.unit ? ` ${output.unit}` : ""}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className={styles.resultPlaceholder}>Enter valid values for all visible fields</p>
            )}
            {calculation.error && hasInput && (
              <p className={styles.calculationError} role="alert">{calculation.error}</p>
            )}
            {!calculation.configured && (
              <p className={styles.configurationNote}>
                Input definitions and a verified formula are needed before this calculator can return a result.
              </p>
            )}
            {assumptions && <p className={styles.assumptions}>{assumptions}</p>}
          </section>

          <div className={styles.actions}>
            <button type="button" className={styles.outlineButton} onClick={() => setValues(makeValues(fields, false))}>
              Clear inputs
            </button>
            <button type="button" className={styles.outlineButton} onClick={() => setValues(makeValues(fields, true))}>
              Reset to defaults
            </button>
            <Link className={styles.backLink} href={backHref}>← Back to all calculators</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
