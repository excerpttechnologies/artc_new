"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import siteData from "../siteData";
import defaultChatFlow from "./chatFlow";
import styles from "./ChatAssistant.module.css";

const initialState = {
  messages: [],
  answers: {},
  activeStepId: "looking-for",
  completed: false,
};

function makeMessage(role, text, options) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    role,
    text,
    createdAt: Date.now(),
    options: options || [],
    interactive: Boolean(options?.length),
  };
}

function getStep(stepId, flow = defaultChatFlow) {
  return flow.steps.find((step) => step.id === stepId);
}

function getRelativeTime(timestamp, now, flow = defaultChatFlow) {
  const minutes = Math.floor(Math.max(0, now - timestamp) / 60000);
  if (minutes < 1) return flow.ui.time.justNow;
  if (minutes < 60) return `${minutes}${flow.ui.time.minuteSuffix}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}${flow.ui.time.hourSuffix}`;
  return `${Math.floor(hours / 24)}${flow.ui.time.daySuffix}`;
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function ChatAssistant({ configuredFlow, settings, isHomePage = false }) {
  const chatFlow = configuredFlow?.steps?.length ? configuredFlow : defaultChatFlow;
  const [isOpen, setIsOpen] = useState(false);
  const [chatState, setChatState] = useState(initialState);
  const [inputValue, setInputValue] = useState("");
  const [typing, setTyping] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(0);
  const [honeypot, setHoneypot] = useState("");
  const launcherRef = useRef(null);
  const panelRef = useRef(null);
  const messagesRef = useRef(null);
  const messageTimerRef = useRef(null);
  const interactionRef = useRef(0);
  const sessionIdRef = useRef("");
  const hasVisitorMessageRef = useRef(false);
  const saveQueueRef = useRef(Promise.resolve());

  const saveChatMessage = useCallback((role, text, contact = {}) => {
    const message = typeof text === "string" ? text.trim().slice(0, 1000).trim() : "";
    if (!message) return;
    if (role === "visitor") hasVisitorMessageRef.current = true;
    if (role === "assistant" && !hasVisitorMessageRef.current) return;

    let sessionId;
    try {
      if (!sessionIdRef.current) {
        const storageKey = `${chatFlow.storageKey}:session-id`;
        const storedId = window.sessionStorage.getItem(storageKey);
        const isUuid = typeof storedId === "string" &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storedId);
        sessionIdRef.current = isUuid ? storedId : window.crypto.randomUUID();
        if (!isUuid) window.sessionStorage.setItem(storageKey, sessionIdRef.current);
      }
      sessionId = sessionIdRef.current;
    } catch (error) {
      console.error("Unable to prepare the chat session for saving.", error);
      return;
    }

    saveQueueRef.current = saveQueueRef.current
      .catch(() => {})
      .then(async () => {
        const response = await fetch("/api/enquiries/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            role,
            text: message,
            pageUrl: `${window.location.pathname}${window.location.search}`,
            website: honeypot,
            ...contact,
          }),
        });
        if (response.ok) return;
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || `Chat message save failed with status ${response.status}.`);
      })
      .catch((error) => {
        console.error("Unable to save a chat message.", error);
      });
  }, [chatFlow.storageKey, honeypot]);

  const scheduleBotMessage = useCallback((text, options, onShown) => {
    window.clearTimeout(messageTimerRef.current);
    setTyping(true);
    messageTimerRef.current = window.setTimeout(() => {
      messageTimerRef.current = null;
      setChatState((current) => ({
        ...current,
        messages: [...current.messages, makeMessage("bot", text, options)],
      }));
      saveChatMessage("assistant", text);
      setTyping(false);
      if (onShown) onShown();
    }, chatFlow.typingDelay);
  }, [chatFlow.typingDelay, saveChatMessage]);

  const showWelcome = useCallback(() => {
    const firstStep = getStep("looking-for", chatFlow);
    scheduleBotMessage(firstStep.botMessage, firstStep.options);
  }, [chatFlow, scheduleBotMessage]);

  useEffect(() => {
    const bootstrapTimer = window.setTimeout(() => {
      try {
        const saved = window.sessionStorage.getItem(chatFlow.storageKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (
            parsed &&
            Array.isArray(parsed.messages) &&
            parsed.answers &&
            typeof parsed.answers === "object"
          ) {
            setChatState({
              ...initialState,
              ...parsed,
            });
            hasVisitorMessageRef.current = parsed.messages.some((message) => message?.role === "user");
          } else {
            showWelcome();
          }
        } else {
          showWelcome();
        }
      } catch (error) {
        console.error("Unable to restore the chat session.", error);
        showWelcome();
      }
      setNow(Date.now());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(bootstrapTimer);
  }, [chatFlow.storageKey, showWelcome]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.sessionStorage.setItem(chatFlow.storageKey, JSON.stringify(chatState));
    } catch (error) {
      console.error("Unable to save the chat session.", error);
    }
  }, [chatFlow.storageKey, chatState, hydrated]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(messageTimerRef.current);
    };
  }, []);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    window.setTimeout(() => launcherRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [chatState.messages, typing]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const focusTimer = window.setTimeout(() => {
      panelRef.current?.querySelector("button, input")?.focus();
    }, 0);
    const handleEscape = (event) => {
      if (event.key === "Escape") closeChat();
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [closeChat, isOpen]);

  const openChat = () => {
    setIsOpen(true);
  };

  const restartChat = () => {
    interactionRef.current += 1;
    window.clearTimeout(messageTimerRef.current);
    messageTimerRef.current = null;
    setInputValue("");
    setFormError("");
    setTyping(false);
    setSubmitting(false);
    setChatState(initialState);
    setHoneypot("");
    hasVisitorMessageRef.current = false;
    showWelcome();
  };

  const submitLead = (answers) => {
    const interaction = interactionRef.current;
    setSubmitting(true);
    setTyping(true);
    setChatState((current) => ({ ...current, completed: true, activeStepId: null }));
    const summary = chatFlow.ui.summaryFields
      .map(({ key, label }) => `${label}: ${answers[key] || ""}`)
      .join("\n");
    const finalText = chatFlow.final.summaryTemplate
      .replace("{heading}", chatFlow.ui.summaryHeading)
      .replace("{summary}", summary)
      .replace("{thankYou}", chatFlow.final.thankYou);
    messageTimerRef.current = window.setTimeout(() => {
      messageTimerRef.current = null;
      if (interaction !== interactionRef.current) return;
      setChatState((current) => ({
        ...current,
        messages: [
          ...current.messages,
          makeMessage("bot", finalText, chatFlow.final.actions),
        ],
      }));
      saveChatMessage("assistant", finalText);
      setTyping(false);
      setSubmitting(false);
    }, chatFlow.typingDelay);
  };

  const answerStep = (value) => {
    const step = getStep(chatState.activeStepId, chatFlow);
    if (!step || submitting || typing) return;

    const answer = value.trim();
    let validationError = "";
    if (step.type === "name" && !answer) {
      validationError = chatFlow.ui.requiredAnswer;
    } else if (step.type === "phone" && !/^[6-9]\d{9}$/.test(answer)) {
      validationError = chatFlow.ui.invalidPhone;
    } else if (step.type === "email" && !isValidEmail(answer)) {
      validationError = chatFlow.ui.invalidEmail;
    } else if (!answer) {
      validationError = chatFlow.ui.requiredAnswer;
    }

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError("");
    setInputValue("");
    const answers = { ...chatState.answers, [step.answerKey]: answer };
    const nextStepId =
      typeof step.next === "string" ? step.next : step.next?.[answer];
    saveChatMessage("visitor", answer, {
      name: step.answerKey === "name" ? answer : "",
      phone: step.answerKey === "phone" ? answer : "",
      email: step.answerKey === "email" ? answer : "",
      product: step.answerKey === "lookingFor" ? answer : "",
    });
    setChatState((current) => ({
      ...current,
      answers,
      activeStepId: nextStepId === "complete" ? current.activeStepId : nextStepId,
      messages: [
        ...current.messages.map((message) =>
          message.interactive ? { ...message, interactive: false } : message,
        ),
        makeMessage("user", answer),
      ],
    }));

    if (nextStepId === "complete") {
      submitLead(answers);
      return;
    }

    const nextStep = getStep(nextStepId, chatFlow);
    if (!nextStep) {
      setFormError(chatFlow.ui.requestError);
      return;
    }
    setChatState((current) => ({ ...current, activeStepId: nextStepId }));
    scheduleBotMessage(nextStep.botMessage, nextStep.options);
  };

  const handleOption = (option) => {
    if (option.action === "retry") {
      saveChatMessage("visitor", chatFlow.ui.retryUserText);
      setChatState((current) => ({
        ...current,
        messages: [
          ...current.messages.map((message) =>
            message.interactive ? { ...message, interactive: false } : message,
          ),
          makeMessage("user", chatFlow.ui.retryUserText),
        ],
      }));
      submitLead(chatState.answers);
      return;
    }
    if (option.action === "restart") {
      restartChat();
      return;
    }
    if (option.action === "whatsapp" || option.action === "call") return;
    answerStep(typeof option === "string" ? option : option.value || option.label);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    answerStep(inputValue);
  };

  const handleDialogKeyDown = (event) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll(
      'button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), a[href]',
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const currentStep = getStep(chatState.activeStepId, chatFlow);
  const phoneNumber = settings?.whatsappNumber || settings?.phoneE164 || siteData.contactInfo.phone.e164;
  const whatsappNumber = phoneNumber.replace(/\D/g, "");
  const summary = chatFlow.ui.summaryFields
    .map(({ key, label }) => `${label}: ${chatState.answers[key] || ""}`)
    .join("\n");
  const whatsappMessage = `${chatFlow.ui.summaryHeading}\n${summary}`;
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    whatsappMessage,
  )}`;

  return (
    <div className={styles.root}>
      {!isOpen && (
        <button
          ref={launcherRef}
          className={`${styles.launcher}${isHomePage ? ` ${styles.homeLauncher}` : ""}`}
          type="button"
          aria-label={chatFlow.ui.launcherAriaLabel}
          onClick={openChat}
        >
          <span className={styles.avatar}>{chatFlow.avatar.text}</span>
          <span className={styles.launcherText}>{chatFlow.ui.launcherLabel}</span>
          <span className={styles.launcherSend} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </span>
        </button>
      )}

      {isOpen && (
        <section
          ref={panelRef}
          className={styles.panel}
          role="dialog"
          aria-modal="true"
          aria-label={chatFlow.ui.title}
          onKeyDown={handleDialogKeyDown}
        >
          <header className={styles.header}>
            <span className={styles.avatar}>{chatFlow.avatar.text}</span>
            <div className={styles.headerCopy}>
              <strong>{chatFlow.ui.title}</strong>
              <span>{chatFlow.ui.online}</span>
            </div>
            <button
              className={styles.headerButton}
              type="button"
              aria-label={chatFlow.ui.restartLabel}
              title={chatFlow.ui.restartLabel}
              onClick={restartChat}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 7v5h-5M4 17v-5h5" />
                <path d="M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3" />
              </svg>
            </button>
            <button
              className={styles.headerButton}
              type="button"
              aria-label={chatFlow.ui.closeLabel}
              title={chatFlow.ui.closeLabel}
              onClick={closeChat}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          <div className={styles.messages} ref={messagesRef} aria-live="polite">
            {chatState.messages.map((message) => (
              <div
                className={`${styles.messageRow} ${
                  message.role === "user" ? styles.userRow : styles.botRow
                }`}
                key={message.id}
              >
                {message.role === "bot" && (
                  <span className={`${styles.avatar} ${styles.messageAvatar}`}>
                    {chatFlow.avatar.text}
                  </span>
                )}
                <div className={styles.messageContent}>
                  <div
                    className={`${styles.bubble} ${
                      message.role === "user" ? styles.userBubble : styles.botBubble
                    }`}
                  >
                    {message.text}
                  </div>
                  <time className={styles.timestamp} dateTime={new Date(message.createdAt).toISOString()}>
                    {getRelativeTime(message.createdAt, now, chatFlow)}
                  </time>
                  {message.options?.length > 0 && (
                    <div className={styles.options}>
                      {message.options.map((option) => {
                        const action = option.action;
                        if (action === "whatsapp") {
                          return (
                            <a
                              className={styles.option}
                              href={whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              key={option.id}
                            >
                              {option.label}
                            </a>
                          );
                        }
                        if (action === "call") {
                          return (
                            <a className={styles.option} href={`tel:${phoneNumber}`} key={option.id}>
                              {option.label}
                            </a>
                          );
                        }
                        return (
                          <button
                            className={styles.option}
                            type="button"
                            key={option.id || option}
                            disabled={!message.interactive || typing || submitting}
                            onClick={() => handleOption(option)}
                          >
                            {option.label || option}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className={`${styles.messageRow} ${styles.botRow}`}>
                <span className={`${styles.avatar} ${styles.messageAvatar}`}>
                  {chatFlow.avatar.text}
                </span>
                <div className={styles.typing} role="status" aria-label={chatFlow.ui.typingLabel}>
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>

          {currentStep && currentStep.type !== "options" && (
            <form className={styles.inputForm} onSubmit={handleSubmit}>
              <label className={styles.visuallyHidden} htmlFor="chat-answer">
                {chatFlow.ui.inputLabel}
              </label>
              <input
                id="chat-answer"
                type={
                  currentStep.type === "phone"
                    ? "tel"
                    : currentStep.type === "email"
                      ? "email"
                      : "text"
                }
                inputMode={currentStep.type === "phone" ? "numeric" : undefined}
                autoComplete={
                  currentStep.type === "name"
                    ? "name"
                    : currentStep.type === "phone"
                      ? "tel-national"
                      : currentStep.type === "email"
                        ? "email"
                        : "off"
                }
                placeholder={currentStep.placeholder}
                maxLength={currentStep.maxLength}
                value={inputValue}
                onChange={(event) => {
                  setInputValue(event.target.value);
                  setFormError("");
                }}
                disabled={typing || submitting}
              />
              <input
                className={styles.honeypot}
                type="text"
                name="website"
                tabIndex="-1"
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
              />
              <button
                className={styles.sendButton}
                type="submit"
                aria-label={chatFlow.ui.sendLabel}
                disabled={!inputValue.trim() || typing || submitting}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 11 16-7-7 16-2-7-7-2Z" />
                  <path d="m11 13 5-5" />
                </svg>
              </button>
            </form>
          )}
          <p className={styles.saveNotice}>Your messages may be saved so our team can follow up.</p>
          {formError && <p className={styles.error} role="alert">{formError}</p>}
          <footer className={styles.footer}>{chatFlow.ui.footer}</footer>
        </section>
      )}
    </div>
  );
}
