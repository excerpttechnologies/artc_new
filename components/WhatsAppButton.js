export default function WhatsAppButton({ settings, config }) {
  const phoneNumber = settings?.whatsappNumber || settings?.phoneE164 || config.number;
  const number =
    typeof phoneNumber === "string"
      ? phoneNumber.replace(/\D/g, "")
      : "";

  if (!number || !config?.icon || !config?.label) return null;

  const message =
    typeof settings?.whatsappMessage === "string"
      ? settings.whatsappMessage.trim()
      : typeof config.defaultMessage === "string"
      ? config.defaultMessage.trim()
      : "";
  const hrefTemplate = message ? config.messageHrefTemplate : config.hrefTemplate;
  const href = hrefTemplate
    .replace("{number}", encodeURIComponent(number))
    .replace("{message}", encodeURIComponent(message));

  return (
    <a
      className="wa"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={config.label}
      title={config.label}
    >
      <i className={config.icon} aria-hidden="true" />
    </a>
  );
}
