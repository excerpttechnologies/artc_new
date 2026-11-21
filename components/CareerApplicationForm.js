"use client";

import { useState } from "react";
import styles from "./CareerApplicationForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[6-9]\d{9}$/;
const MAX_RESUME_SIZE = 5 * 1024 * 1024;
const RESUME_EXTENSIONS = /\.(pdf|doc|docx)$/i;

function isValidPhone(value) {
  const phone = value.trim().replace(/[\s()-]/g, "").replace(/^\+?91/, "");
  return PHONE_PATTERN.test(phone);
}

export default function CareerApplicationForm({ jobs, config }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const resume = values.get("resume");
    const nextErrors = {};

    if (!String(values.get("name") || "").trim()) nextErrors.name = config.errors.required;
    if (!EMAIL_PATTERN.test(String(values.get("email") || "").trim())) nextErrors.email = config.errors.email;
    if (!isValidPhone(String(values.get("phone") || ""))) nextErrors.phone = config.errors.phone;
    if (!(resume instanceof File) || resume.size === 0) nextErrors.resume = config.errors.resumeRequired;
    else if (!RESUME_EXTENSIONS.test(resume.name) || resume.size > MAX_RESUME_SIZE) {
      nextErrors.resume = config.errors.resumeInvalid;
    }
    if (values.get("consent") !== "on") nextErrors.consent = config.errors.consent;

    setFieldErrors(nextErrors);
    setStatus("");
    setError("");
    if (Object.keys(nextErrors).length) {
      document.querySelector(`[name="${Object.keys(nextErrors)[0]}"]`)?.focus();
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/career-application", {
        method: "POST",
        body: values,
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
          return;
        }
        throw new Error(result.error || config.errors.submit);
      }
      form.reset();
      setFieldErrors({});
      setStatus(config.successMessage);
    } catch (submitError) {
      setError(submitError.message || config.errors.submit);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-busy={busy}>
      <div className={styles.fields}>
        <label>
          {config.fields.name}
          <input name="name" autoComplete="name" maxLength={120} required aria-required="true" aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "career-name-error" : undefined} />
          {fieldErrors.name && <span className={styles.fieldError} id="career-name-error">{fieldErrors.name}</span>}
        </label>
        <label>
          {config.fields.email}
          <input name="email" type="email" autoComplete="email" maxLength={254} required aria-required="true" aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "career-email-error" : undefined} />
          {fieldErrors.email && <span className={styles.fieldError} id="career-email-error">{fieldErrors.email}</span>}
        </label>
        <label>
          {config.fields.phone}
          <input name="phone" type="tel" autoComplete="tel" maxLength={20} required aria-required="true" aria-invalid={Boolean(fieldErrors.phone)} aria-describedby={fieldErrors.phone ? "career-phone-error" : undefined} />
          {fieldErrors.phone && <span className={styles.fieldError} id="career-phone-error">{fieldErrors.phone}</span>}
        </label>
        <label>
          {config.fields.location}
          <input name="location" autoComplete="address-level2" maxLength={160} />
        </label>
        <label>
          {config.fields.experience}
          <input name="experience" maxLength={80} />
        </label>
        <label>
          {config.fields.functionalArea}
          <input name="functionalArea" maxLength={160} />
        </label>
        <label>
          {config.fields.applyingFor}
          <select name="jobId" defaultValue="">
            <option value="">{config.generalApplication}</option>
            {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
          </select>
        </label>
        <label>
          {config.fields.resume}
          <input name="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required aria-required="true" aria-invalid={Boolean(fieldErrors.resume)} aria-describedby="career-resume-help career-resume-error" />
          <span className={styles.helpText} id="career-resume-help">{config.resumeHelp}</span>
          {fieldErrors.resume && <span className={styles.fieldError} id="career-resume-error">{fieldErrors.resume}</span>}
        </label>
        {config.showCoverNote && (
          <label className={styles.fullWidth}>
            {config.fields.coverNote}
            <textarea name="coverNote" rows="4" maxLength={5000} />
          </label>
        )}
      </div>
      <label className={styles.consent}>
        <input name="consent" type="checkbox" required aria-required="true" aria-invalid={Boolean(fieldErrors.consent)} aria-describedby={fieldErrors.consent ? "career-consent-error" : undefined} />
        <span>{config.consentText}</span>
      </label>
      {fieldErrors.consent && <span className={styles.fieldError} id="career-consent-error">{fieldErrors.consent}</span>}
      <label className={styles.honeypot} aria-hidden="true">
        <span>{config.honeypotLabel}</span>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className={styles.status} role="status" aria-live="polite">{status}</p>
      {error && <p className={styles.error} role="alert" aria-live="assertive">{error}</p>}
      <button className={styles.submit} type="submit" disabled={busy}>
        {busy ? config.submittingLabel : config.submitLabel}
      </button>
    </form>
  );
}
