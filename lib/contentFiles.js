import { readFile } from "node:fs/promises";
import path from "node:path";

const dataFiles = Object.freeze({
  "hero-slides": "hero-slides.json",
  services: "services.json",
  taglines: "taglines.json",
  machines: "machines.json",
  workflow: "workflow.json",
  moulds: "moulds.json",
  certification: "certification.json",
  "corporate-video": "corporate-video.json",
  about: "about.json",
  footer: "footer.json",
  site: "site.json",
});

export async function readContentFile(name) {
  const fileName = dataFiles[name];
  if (!fileName) throw new RangeError(`Unknown content dataset: ${name}`);
  const filePath = path.join(process.cwd(), "data", fileName);
  return JSON.parse(await readFile(filePath, "utf8"));
}

export async function loadHomePageData() {
  const site = await readContentFile("site");
  const failures = [];

  async function load(name, fallback) {
    try {
      return await readContentFile(name);
    } catch (error) {
      console.error(`Unable to load home-page dataset "${name}".`, error);
      failures.push(name);
      return fallback;
    }
  }

  const [
    heroSlides,
    services,
    taglines,
    machines,
    workflow,
    moulds,
    certification,
    corporateVideo,
    about,
  ] = await Promise.all([
    load("hero-slides", { images: [] }),
    load("services", { intro: {}, items: [] }),
    load("taglines", { items: [] }),
    load("machines", { ariaLabel: "", items: [] }),
    load("workflow", { steps: [] }),
    load("moulds", { items: [] }),
    load("certification", {}),
    load("corporate-video", {}),
    load("about", {}),
  ]);

  return {
    site,
    heroSlides,
    services,
    taglines,
    machines,
    workflow,
    moulds,
    certification,
    corporateVideo,
    about,
    contentError: failures.length ? site.messages?.contentUnavailable || "" : "",
  };
}
