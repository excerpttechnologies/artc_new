import ContentManager from "../../../../components/admin/ContentManager";
import LifecycleManager from "../../../../components/admin/LifecycleManager";
import { getAll, getById } from "../../../../lib/db";

export const dynamic = "force-dynamic";

const pageAliases = {
  home: "home",
  "about-us": "about-us",
  "company-profile": "company-profile",
  infrastructure: "infrastructure",
  clients: "clients",
  certificates: "certificates",
  contact: "contact",
};
const labels = {
  gallery: "Moulds Gallery",
  careers: "Careers",
  enquiries: "Enquiries",
  applications: "Applications",
  settings: "Contact details & footer",
  "chat-flow": "Chat assistant flow",
  "change-password": "Change password",
};

function prettify(value) {
  return value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function AdminSectionPage({ params }) {
  const { section: routeParts } = await params;
  const section = routeParts.join("/");

  if (section === "trash" || section === "activity") {
    return <LifecycleManager type={section} />;
  }

  if (routeParts[0] === "pages" && routeParts[1]) {
    const slug = pageAliases[routeParts[1]] || routeParts[1];
    const [page, settings] = await Promise.all([
      getById("pages", slug).then((record) => record || getAll("pages").then((records) => records.find((item) => item.slug === slug))),
      getById("settings", "site-settings"),
    ]);
    return <ContentManager key={section} section={section} title={`${prettify(routeParts[1])} page`} initialRecord={page || null} settings={settings} />;
  }

  if (section === "settings" || section === "chat-flow") {
    const settings = await getById("settings", "site-settings") || (await getAll("settings"))[0] || null;
    return <ContentManager key={section} section={section} title={labels[section]} initialRecord={settings} />;
  }

  if (["gallery", "careers", "enquiries", "applications"].includes(section)) {
    if (section === "careers") {
      const [records, settings] = await Promise.all([
        getAll("careers"),
        getById("settings", "site-settings").then((record) => record || getAll("settings").then((items) => items[0] || null)),
      ]);
      return <ContentManager key={section} section={section} title={labels[section]} initialRecords={records} initialSettings={settings} />;
    }
    const records = await getAll(section);
    return <ContentManager key={section} section={section} title={labels[section]} initialRecords={records} />;
  }

  if (section === "change-password") {
    return <ContentManager key={section} section={section} title={labels[section]} />;
  }

  return <section><h1>Admin section not found</h1><p>The requested admin page is not configured.</p></section>;
}
