"use client";

import { useState } from "react";

export default function ContactForm({ successMessage = "Thank you. Your enquiry has been sent." }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus("");
    setError("");
    try {
      const response = await fetch("/api/contact-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.elements.fullname.value,
          email: form.elements.email.value,
          phone: form.elements.phone.value,
          subject: form.elements.subject.value,
          requirement: form.elements.description.value,
          website: form.elements.website.value,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit your enquiry.");
      form.reset();
      setStatus(successMessage);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <label>
        Fullname
        <input className="form-control" name="fullname" placeholder="Fullname" type="text" required maxLength={120} />
      </label>
      <label>
        Email
        <input className="form-control" name="email" placeholder="Email" type="email" maxLength={254} />
      </label>
      <label>
        Phone
        <input className="form-control" name="phone" placeholder="Phone" type="tel" maxLength={30} />
      </label>
      <label>
        Subject
        <input className="form-control" name="subject" placeholder="Subject" type="text" maxLength={200} />
      </label>
      <label>
        Message
        <textarea className="form-control" name="description" placeholder="Your message" required maxLength={3000} />
      </label>
      <label aria-hidden="true" style={{ position: "absolute", left: "-10000px" }}>
        Website <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Submit"}</button>
    </form>
  );
}
