import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getAll, replaceCollection, seedCollection } from "../lib/db.js";
import siteData from "../siteData.js";
import footerData from "../footerData.js";
import chatFlow from "../components/chatFlow.js";

const dataDirectory = path.join(process.cwd(), "data");
const seedVersion = 8;
const seedStatePath = path.join(dataDirectory, ".seed-state.json");
const facilitiesCarouselSeed = JSON.parse(
  await readFile(path.join(dataDirectory, "facilities-carousel-seed.json"), "utf8"),
);

async function getSeedVersion() {
  try {
    const state = JSON.parse(await readFile(seedStatePath, "utf8"));
    return Number(state.version) || 0;
  } catch (error) {
    if (error.code === "ENOENT") return 0;
    throw error;
  }
}

function product(name, categoryId, description, image, sortOrder) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return {
    id: `product-${slug}`,
    name,
    slug,
    categoryId,
    shortDescription: description,
    description,
    images: image ? [image] : [],
    specifications: [],
    visible: true,
    seoTitle: `${name} | AR TECHNO CRAFT`,
    seoDescription: description,
    sortOrder,
  };
}

const categories = [
  ["automotive-parts", "Automotive Parts"],
  ["medical-parts", "Medical Parts"],
  ["toys", "Toys"],
  ["electrical-electronic-parts", "Electrical & Electronic Parts"],
  ["injection-moulds", "Injection Moulds"],
  ["press-tools-jigs-fixtures", "Press Tools / Jigs & Fixtures"],
].map(([id, name], sortOrder) => ({
  id: `category-${id}`,
  slug: id,
  name,
  visible: true,
  sortOrder,
}));

const productRecords = [
  product("Reflector Cover", "category-automotive-parts", "Precision moulded cover component for automotive reflector assemblies.", "", 0),
  product("Reflector Base", "category-automotive-parts", "Moulded base component developed for automotive reflector assemblies.", "", 1),
  product("Tail Lamp Shield (Type 1)", "category-automotive-parts", "Automotive tail lamp shield component, type 1.", "", 2),
  product("Tail Lamp Shield (Type 2)", "category-automotive-parts", "Automotive tail lamp shield component, type 2.", "", 3),
  product("Seat Belt Guide", "category-automotive-parts", "Moulded seat-belt guide component for automotive applications.", "/assets/images/seatbelt.webp", 4),
  product("Side Indicator (LH)", "category-automotive-parts", "Left-hand side indicator component for automotive applications.", "", 5),
  product("Side Indicator (RH)", "category-automotive-parts", "Right-hand side indicator component for automotive applications.", "", 6),
  product("Nebulizer Parts", "category-medical-parts", "Precision moulded components for nebulizer assemblies.", "", 7),
  product("Urine Bag Parts", "category-medical-parts", "Moulded components developed for urine-bag assemblies.", "", 8),
  product("Intersurgical Humidification Parts", "category-medical-parts", "Precision components for intersurgical humidification products.", "", 9),
  product("Toy Car", "category-toys", "Injection-moulded toy car components.", "", 10),
  product("Rabbit Pull Toy", "category-toys", "Moulded parts for a rabbit pull toy.", "", 11),
  product("Elephant Pull Toy", "category-toys", "Moulded parts for an elephant pull toy.", "", 12),
  product("Shape Sorter Cube", "category-toys", "Injection-moulded components for a shape sorter cube.", "", 13),
  product("Digital Ice Lolly", "category-toys", "Moulded components for a digital ice-lolly toy.", "", 14),
  product("Crocodile Toy", "category-toys", "Injection-moulded crocodile toy components.", "", 15),
  product("Screw-together Truck Set", "category-toys", "Moulded parts for a screw-together truck set.", "", 16),
  product("Building Blocks Set", "category-toys", "Injection-moulded building blocks for a construction set.", "", 17),
];

const galleryImages = [
  ["44.webp", "Mould 1"], ["45.webp", "Mould 2"], ["7.webp", "Mould 3"],
  ["14.webp", "Mould 4"], ["13.webp", "Mould 5"], ["21.webp", "Mould 6"],
  ["17.webp", "Mould 7"], ["1.webp", "Mould 8"], ["31.webp", "Mould 9"],
  ["39.webp", "Mould 10"], ["16.webp", "Mould 11"], ["31.webp", "Mould 12"],
].map(([file, caption], sortOrder) => ({
  id: `mould-${sortOrder + 1}`,
  image: `/assets/images/Gallery/images/moulds/thumb/opti/${file}`,
  caption,
  category: "Moulds",
  mediaType: "image",
  visible: true,
  sortOrder,
}));
const galleryVideos = ["video1.mp4", "video17.mp4", "video22.mp4", "video23.mp4", "video24.mp4", "video.mp4"]
  .map((file, index) => ({
    id: `gallery-video-${index + 1}`,
    image: `/assets/images/${file}`,
    caption: file,
    category: "Videos",
    mediaType: "video",
    visible: true,
    sortOrder: galleryImages.length + index,
  }));

const companyIntro =
  "AR TECHNO CRAFT was established in 2022 and specializes in the design and manufacturing of moulds, press tools, jigs and fixtures, and production of injection moulding components. We serve satisfied clients in and around the state across Automotive, Medical, Toys, and Electrical & Electronic parts. We are committed to precision tool making and quality objectives.";
const qualityPolicy =
  "AR TECHNO CRAFT will consistently provide products & services that meet or exceed the requirements. We will actively pursue ever improving quality through programs that enable each employee to do their job right the first time and every time.";
const certificateDetails =
  "ISO 9001:2015 Quality Management System. Otabu Certification Pvt. Ltd. Certificate No. 0615Q198423, certified 15 June 2023. Scope: manufacturer of plastic injection moulds & moulded components, toys, automotive, medical, electrical and electronics components.";

const machiningRows = [
  { "Sl.No": "1", "Machine Type": "Milling Machine", "Machine Name": "Hooran 850x450 bed size" },
  { "Sl.No": "2", "Machine Type": "Cylindrical Grinding 1&2", "Machine Name": "Universal dia 150x500 L & Fortuna 670 dia 80x150 L" },
  { "Sl.No": "3", "Machine Type": "Surface Grinder 1&2", "Machine Name": "Kent (Taiwan make) 400x200x300 & John Shipman 300x150x200" },
  { "Sl.No": "4", "Machine Type": "Drilling machine 1&2", "Machine Name": "Vertical Column Ifco make & Bench Drilling Ifco make" },
  { "Sl.No": "5", "Machine Type": "Bench Grinder", "Machine Name": "Mico Makita" },
];
const cncRows = [
  { "Sl.No": "1", "Machine Type": "CNC VMC", "Machine Make": "Micron Machine (Agie Charmilles) 600x450x450 mm" },
  { "Sl.No": "2", "Machine Type": "CNC VMC", "Machine Make": "DOOSAN (Korean make) 600x500x500 mm" },
  { "Sl.No": "3", "Machine Type": "CNC Wirecut", "Machine Make": "Sodick bed size 550x350x300 mm" },
  { "Sl.No": "4", "Machine Type": "CNC Wirecut", "Machine Make": "Fanuc bed size 320x220x200 mm" },
  { "Sl.No": "5", "Machine Type": "CNC EDM", "Machine Make": "Electronica and Ecomax-4322, bed size 430x320x200" },
  { "Sl.No": "6", "Machine Type": "CNC VMC", "Machine Make": "COSMOS CVM-800 (800x510x510) export version" },
];
const injectionRows = [
  { "Sl.No": "1", "Machine Name": "GP-80", Tonnage: "80 T", Make: "Genius Plast", "Shot Wt": "180 g", "Tie Bar Distance": "240x350 mm" },
  { "Sl.No": "2", "Machine Name": "EL-80", Tonnage: "80 T", Make: "Electronica", "Shot Wt": "120 g", "Tie Bar Distance": "360x300 mm" },
  { "Sl.No": "3", "Machine Name": "HT-90", Tonnage: "90 T", Make: "Haitian", "Shot Wt": "170 g", "Tie Bar Distance": "360x350 mm" },
  { "Sl.No": "4", "Machine Name": "EL-120", Tonnage: "100 T", Make: "Haitian", "Shot Wt": "300 g", "Tie Bar Distance": "370x410 mm" },
  { "Sl.No": "5", "Machine Name": "HT-360", Tonnage: "100 T", Make: "Haitian", "Shot Wt": "1230 g", "Tie Bar Distance": "710x710 mm" },
];

const clientNames = [
  "Elmex", "Fancy Fittings Ltd.", "TE Connectivity", "Altigreen", "Little Fingers",
  "JTPL", "Matrix Moon", "Caker St.", "Xpanse", "Elite Technologies", "PlayShifu", "AP",
];
const clientEntries = clientNames.map((name, index) => ({
  name,
  image: index < 10 ? `/assets/images/client${index + 1}.webp` : "",
  visible: true,
}));
const infrastructureImages = [
  ["cnc1.webp", "CNC machine 1"], ["cnc2.webp", "CNC machine 2"], ["cnc3.webp", "CNC machine 3"],
].map(([file, caption]) => ({
  image: `/assets/images/${file}`,
  caption,
})).concat([
  "46.webp", "47.webp", "48.webp", "49.webp", "50.webp", "51.webp", "52.webp",
  "53.webp", "35.webp", "36.webp", "37.webp", "9.webp", "54.webp", "55.webp",
  "56.webp", "57.webp", "58.webp",
].map((file, index) => ({
  image: `/assets/images/Gallery/images/moulds/thumb/opti/${file}`,
  caption: `Infrastructure ${index + 1}`,
})));

const pages = [
  {
    id: "home", slug: "home", route: "/", title: "Home", visible: true,
    heroImage: "/assets/images/41.webp",
    facilitiesCarousel: facilitiesCarouselSeed,
    sections: [
      { type: "slides", items: [
        { image: "/assets/images/41.webp", heading: "Providing friendly consultation on product design, mould design and manufacture, and supplying the highest quality injection moulded components.", text: "", buttonLabel: "Get a Quote", buttonHref: "/Contact" },
        { image: "/assets/images/42.webp", heading: "Specialty machinery that makes our world", text: "", buttonLabel: "Learn more", buttonHref: "/inf" },
        { image: "/assets/images/27.webp", heading: "Engineered to be enjoyed", text: "", buttonLabel: "View products", buttonHref: "/products" },
        { image: "/assets/images/33.webp", heading: "Precision manufacture of moulds, to the tightest tolerances.", text: "", buttonLabel: "Contact us", buttonHref: "/Contact" },
      ] },
      { type: "clientCarousel", items: clientEntries.slice(0, 10) },
      { type: "intro", heading: "Precision Plastic Injection Moulding & Moulded Components", text: companyIntro },
      { type: "services", items: [
        { image: "/assets/images/41.webp", title: "Custom Plastic Moulding", description: "From concept to production, we deliver precision-engineered moulded parts with superior strength and consistency." },
        { image: "/assets/images/p2.webp", title: "Industry-Specific Manufacturing", description: "Tailored plastic solutions for automotive, medical, toys, and electrical and electronic applications." },
        { image: "/assets/images/p5.webp", title: "End-to-End Production & Delivery", description: "Complete in-house tooling, assembly, and packaging for fast turnaround and reliable delivery." },
        { image: "/assets/images/p4.webp", title: "Product Design & Prototyping", description: "Turn your concept into reality with advanced CAD/CAM design and rapid prototyping." },
        { image: "/assets/images/p6.webp", title: "Tooling & Mould Development", description: "Precision mould design and fabrication for longevity and cost efficiency." },
        { image: "/assets/images/p3.webp", title: "Quality Assurance & Compliance", description: "Testing and quality processes ensure every part meets high standards of safety and performance." },
      ] },
      { type: "features", image: "/assets/images/g1.webp", items: [
        { title: "Professional & Reliable", text: "Precision-engineered plastic solutions for automotive, medical, toys, and electrical and electronic industries." },
        { title: "Modern & Technology-Focused", text: "Advanced moulding technology and expertise for durable, high-performance plastic components." },
        { title: "Customer-Focused & Impactful", text: "Your trusted partner for customized plastic products built for quality and reliability." },
      ] },
      { type: "machinery", items: [
        { image: "/assets/images/cnc2.webp", title: "CNC Machine", text: "Rapid and precise product development with exceptional accuracy and surface finish. We specialize in prototype and small-batch production, complex geometries, and diverse materials." },
        { image: "/assets/images/cnc1.webp", title: "CNC Machine", text: "Our state-of-the-art CNC machining unit creates high-quality moulds, prototypes, and production components using advanced CAD/CAM tools and automated machining accuracy." },
        { image: "/assets/images/cnc3.webp", title: "VMC Machine", text: "Precision-engineered plastic and metal components for automotive, medical, toys, and electrical and electronic sectors, produced with accuracy and strict quality control." },
      ] },
      { type: "workflow", title: "Product Moulding Workflow", items: [
        ["Design", "AutoCAD Modelling"], ["Raw Material", "Procurement & Preparation"],
        ["CNC Machine", "Precision Moulding Process"], ["Delivery", "Final Product Dispatch"],
      ] },
      { type: "callout", title: "Products & Manufacturing Facilities", text: "AR TECHNO CRAFT consistently provides products and services that meet or exceed requirements, with a commitment to continual quality improvement.", href: "/products", linkLabel: "Read More" },
      { type: "aboutSummary", heading: "About Us", text: companyIntro, image: "/assets/images/company_profile_1-CVaGTy2M.jpg", buttonLabel: "Read More", buttonHref: "/about" },
    ],
  },
  {
    id: "about-us", slug: "about-us", route: "/about", title: "Company Profile", visible: true,
    heroImage: "/assets/images/company_profile_1-CVaGTy2M.jpg",
    sections: [
      { type: "text", heading: "Company Profile", text: companyIntro },
      { type: "text", heading: "Our experience", text: "The company is committed to precision tool making and manufacturing moulding components to customer requirements, monitoring and continually improving processes to achieve quality objectives." },
      { type: "text", heading: "Vision", text: "To be a leading global partner in precision plastic manufacturing, recognized for quality, innovation, and customer satisfaction." },
      { type: "text", heading: "Mission", text: "To continuously improve our technology, process, and people to provide sustainable and value-driven plastic products across diverse industries." },
      { type: "text", heading: "Quality Policy", text: qualityPolicy },
      { type: "imageText", heading: "ISO 9001:2015", text: certificateDetails, image: "/assets/images/certicates_1-Dua14a-F.jpg", imagePosition: "right" },
    ],
  },
  {
    id: "company-profile", slug: "company-profile", route: "/company-profile", title: "Company Profile", visible: true,
    heroImage: "/assets/images/company_profile_1-CVaGTy2M.jpg",
    sections: [
      { type: "text", heading: "Company Profile", text: companyIntro },
      { type: "text", heading: "Quality Policy", text: qualityPolicy },
      { type: "imageText", heading: "ISO 9001:2015", text: certificateDetails, image: "/assets/images/certicates_1-Dua14a-F.jpg", imagePosition: "right" },
    ],
  },
  {
    id: "values", slug: "values", route: "/about1", title: "Values", visible: true,
    heroImage: "/assets/images/values_1-Bq2m-76r.jpg",
    sections: [{ type: "values", heading: "Our Values", items: [
      { heading: "Customer Focus", text: "We listen closely to customer needs and deliver dependable, application-focused solutions.", image: "/assets/images/customer_focus-DcPAeUi0.png" },
      { heading: "Quality", text: "We work to consistently meet requirements and continually improve our products and processes.", image: "/assets/images/quality-wZfFQADE.png" },
      { heading: "Teamwork", text: "Our people collaborate across design, tooling, and production to achieve shared goals.", image: "/assets/images/teamwork-CQSd1X5T.png" },
      { heading: "Trust", text: "We build lasting relationships through responsible, transparent, and reliable work.", image: "/assets/images/trust-Mrr_M7xV.png" },
      { heading: "Co-operation", text: "We partner with customers and colleagues to solve challenges and deliver value.", image: "/assets/images/co_operation-LQHAhspg.png" },
    ] }],
  },
  {
    id: "product-design", slug: "product-design", route: "/product", title: "Product Design", visible: true,
    heroImage: "/moulds/thumbs/mould-03-3d-design.webp",
    heroAlt: "3D injection mould design from AR Techno Craft",
    sections: [{ type: "text", heading: "Product Design", text: "Our Product Design team bridges creativity and engineering precision. We use advanced CAD/CAM software and 3D modeling tools to design plastic components that meet functional, aesthetic, and production requirements. Our engineers collaborate closely with clients to optimize each design for durability, material efficiency, and moldability. From concept sketches to final 3D prototypes, we ensure every product is ready for manufacturing and real-world performance." }],
  },
  {
    id: "rapid-prototype", slug: "rapid-prototype", route: "/Rapid", title: "Rapid Prototype", visible: true,
    heroImage: "",
    sections: [
      { type: "text", heading: "Rapid Prototype", text: "Rapid prototyping creates physical samples of a design concept to evaluate form, fit, and function. We produce high-quality, cost-effective prototypes and support customers through volume manufacturing." },
      { type: "list", heading: "Benefits of Prototypes", items: ["Show customers and investors a model of your product", "Demonstrate appearance, dimensions, and features", "Test design suitability", "Identify design flaws early to save time and cost", "Improve and streamline production", "Compare colors and surface textures"] },
    ],
  },
  {
    id: "mould-design", slug: "mould-design", route: "/mould", title: "Mould Design", visible: true,
    heroImage: "/assets/images/mould/inner-bann/opti/mould_design_1.webp",
    sections: [{ type: "text", heading: "Mould Design", text: "With our wide-ranging experience in tooling, we have the expertise to design and deliver. Staying current with fundamental skills allows us to develop innovative solutions. Understanding the technical requirements lets us approach designs creatively, and automated programs allow us to test designs before production." }],
  },
  {
    id: "mould-manufacturing", slug: "mould-manufacturing", route: "/mmanu", title: "Mould manufacturing", visible: true,
    heroImage: "",
    sections: [
      { type: "text", heading: "Mould manufacturing", text: "With deep roots in mold tooling and design, we have the expertise to efficiently design, build, and deliver high-performing custom mould manufacturing solutions for a variety of applications." },
      { type: "text", heading: "Single & Multi-cavity Moulds", text: "From single-cavity moulds for smaller volumes to multi-cavity moulds for high-volume parts, we consider upfront costs, long-term maintenance, and overall quality." },
      { type: "text", heading: "Bridge Tooling", text: "Bridge tooling supports small quantities while a product gains market acceptance, helping customers evaluate performance before investing in production tooling." },
    ],
  },
  {
    id: "mould-testing", slug: "mould-testing", route: "/mtq", title: "Mould Testing & Qualifying", visible: true,
    heroImage: "/assets/images/infrastructure/infrastructure-13.png",
    heroAlt: "Precision injection mould plates used for testing and qualification",
    sections: [
      { type: "text", heading: "Mould Testing & Qualifying", text: "Mould testing is carried out at our premises using injection moulding machines across a range of capacities." },
      { type: "text", heading: "Qualification", text: "Our trained staff qualify moulds through careful stages and deliver validated tools to help ensure successful commissioning at customer sites." },
    ],
  },
  {
    id: "mass-production", slug: "mass-production", route: "/mp", title: "Mass Production", visible: true,
    heroImage: "",
    sections: [
      { type: "text", heading: "Mass Production", text: "We integrate in-house processes with outsource partners to maintain quality and efficiency. Oversight of material selection and mould design supports a successful run from start to finish and helps manage delivery schedules." },
      { type: "text", heading: "Service highlighting points", text: "We continually strive for sustainable manufacturing. Efficient and environmentally considerate practices help improve customer profitability through economical plastic components and industrial solutions." },
      { type: "text", heading: "Quality highlighting points", text: "We are committed to meeting long-term customer needs through continuous improvement and shared long-term value." },
    ],
  },
  {
    id: "infrastructure", slug: "infrastructure", route: "/inf", title: "Infrastructure", visible: true,
    heroImage: "/assets/images/cnc1.webp",
    sections: [
      { type: "text", heading: "Machining support", text: "Our machining and CNC facilities support precision mould and component manufacturing." },
      { type: "table", title: "Machining Support", columns: ["Sl.No", "Machine Type", "Machine Name"], rows: machiningRows },
      { type: "table", title: "CNC Machining Support", columns: ["Sl.No", "Machine Type", "Machine Make"], rows: cncRows },
      { type: "table", title: "Injection Moulding Support", columns: ["Sl.No", "Machine Name", "Tonnage", "Make", "Shot Wt", "Tie Bar Distance"], rows: injectionRows },
      { type: "gallery", heading: "CNC and Infrastructure Gallery", items: infrastructureImages },
    ],
  },
  {
    id: "clients", slug: "clients", route: "/Client", title: "Clients", visible: true,
    heroImage: "/assets/images/clients-Bm6C7IKY.jpg",
    sections: [
      { type: "text", heading: "Our Clients", text: "We are proud to work with customers across automotive, medical, toys, electrical and electronic sectors." },
      { type: "logoGrid", heading: "Our Clients", items: clientEntries },
    ],
    items: [],
  },
  {
    id: "certificates", slug: "certificates", route: "/certificates", title: "Certificates", visible: true,
    heroImage: "/assets/images/certicates_1-Dua14a-F.jpg",
    sections: [
      { type: "text", heading: "ISO 9001:2015", text: certificateDetails },
      { type: "text", heading: "Quality Policy", text: qualityPolicy },
      {
        type: "imageText",
        certificate: true,
        heading: "ISO 9001:2015 Certificate",
        text: certificateDetails,
        image: "/certificates/A-R-TECHNO-CRAFT-ISO-9001-2015-Final.pdf",
        previewImage: "/certificates/A-R-TECHNO-CRAFT-ISO-9001-2015-Final-preview.webp",
      },
      { type: "imageText", certificate: true, heading: "Quality Certificate", text: "Otabu · Certificate No. 0615Q198423", image: "/assets/images/certify3.webp" },
    ],
    items: [],
  },
  {
    id: "contact", slug: "contact", route: "/Contact", title: "Contact Us", visible: true,
    heroImage: "/assets/images/Contact/inner-bann/opti/contact.webp",
    sections: [
      { type: "text", heading: "Enquiry", text: "Contact AR TECHNO CRAFT for mould design, manufacturing, and injection moulding enquiries." },
      { type: "contact", heading: "Contact details" },
    ],
  },
];

const settings = {
  id: "site-settings",
  companyName: siteData.registeredCompanyName,
  careersPage: siteData.careersPage,
  tagline: siteData.tagline,
  contactPerson: siteData.contactPerson,
  phone: siteData.contactInfo.phone.label,
  phoneE164: siteData.contactInfo.phone.e164,
  email: siteData.contactInfo.email.label,
  contactFormNotificationEmail: siteData.contactInfo.email.label,
  contactFormSuccessMessage: "Thank you. Your enquiry has been sent.",
  workingHours: "Monday to Saturday, 9:00 AM to 6:00 PM",
  address: siteData.contactInfo.address.contactPageLabel,
  footerAddress: siteData.contactInfo.address.footerLabel,
  mapEmbedUrl: siteData.contactInfo.address.mapEmbedUrl,
  website: siteData.contactInfo.website.label,
  whatsappNumber: siteData.contactInfo.phone.e164.replace(/\D/g, ""),
  whatsappMessage: siteData.whatsapp.defaultMessage,
  whatsappLabel: siteData.whatsapp.label,
  socialLinks: siteData.socialLinks,
  topBar: siteData.topBar,
  topBarLinks: siteData.topBar.links,
  brochure: siteData.brochure,
  copyright: footerData.copyright,
  footerQuickLinks: footerData.quickLinks.map((item) => item.id === "company" ? { ...item, href: "/company-profile" } : item),
  adminAccess: { enabled: true, href: "/admin", label: "Admin login", tooltip: "Admin" },
  chatFlow,
};

const sampleEnquiries = [
  { id: "sample-enquiry-1", sample: true, name: "Sample Enquiry", phone: "9000000001", email: "sample1@example.invalid", product: "Injection mould enquiry", requirement: "Sample record for admin testing.", source: "Contact form", createdAt: "2026-01-01T10:00:00.000Z", status: "New" },
  { id: "sample-enquiry-2", sample: true, name: "Sample Enquiry", phone: "9000000002", email: "sample2@example.invalid", product: "Moulded component enquiry", requirement: "Sample record for admin testing.", source: "Chat assistant", createdAt: "2026-01-02T10:00:00.000Z", status: "New" },
];
const installedSeedVersion = await getSeedVersion();
if (installedSeedVersion >= seedVersion) {
  console.log(`Seed version ${seedVersion} is already installed; existing admin edits were preserved.`);
  process.exit(0);
}

const previousProducts = await getAll("products");
const isPlaceholderCatalog = previousProducts.length === 0 || previousProducts.every((item) => /^Product \d+$/i.test(item.name || ""));
if (!isPlaceholderCatalog && previousProducts.length && installedSeedVersion === 0) {
  throw new Error("Existing non-placeholder products were found. Seed stopped to avoid overwriting admin-managed catalog data.");
}

if (installedSeedVersion === 0) {
  await replaceCollection("categories", categories);
  await replaceCollection("products", productRecords);
  await replaceCollection("gallery", [...galleryImages, ...galleryVideos]);
  await replaceCollection("pages", pages);
  await replaceCollection("settings", [settings]);
  await seedCollection("careers", []);
  await seedCollection("enquiries", sampleEnquiries);
  await seedCollection("applications", []);
} else {
  const existingPages = await getAll("pages");
  const migratedPages = existingPages.map((page) => {
    const seedPage = pages.find((candidate) => candidate.id === page.id);
    if (!seedPage) return page;
    if (page.id === "home") {
      const sections = (page.sections || []).map((section) => {
        const seeded = seedPage.sections.find((candidate) => candidate.type === section.type);
        if (section.type === "intro" && seeded) {
          return { ...section, heading: seeded.heading, text: seeded.text };
        }
        if (section.type === "aboutSummary") {
          return { ...section, text: companyIntro };
        }
        if (section.type === "services") {
          return {
            ...section,
            items: (section.items || []).map((item) => {
              const seededItem = seeded?.items?.find((candidate) => candidate.title === item.title);
              return seededItem ? { ...item, description: seededItem.description } : item;
            }),
          };
        }
        if (section.type === "features") {
          return {
            ...section,
            items: (section.items || []).map((item) => {
              const seededItem = seeded?.items?.find((candidate) => candidate.title === item.title);
              return seededItem ? { ...item, text: seededItem.text } : item;
            }),
          };
        }
        if (section.type === "machinery") {
          return {
            ...section,
            items: (section.items || []).map((item) => {
              const seededItem = seeded?.items?.find((candidate) => candidate.image === item.image);
              return seededItem ? { ...item, text: seededItem.text } : item;
            }),
          };
        }
        return section;
      });
      return { ...page, sections };
    }
    if (page.id === "infrastructure") {
      return {
        ...page,
        sections: [
          ...(page.sections || []).filter((section) => !["table", "gallery"].includes(section.type)),
          ...seedPage.sections.filter((section) => ["table", "gallery"].includes(section.type)),
        ],
        tables: [],
        images: [],
      };
    }
    if (page.id === "values") {
      const oldValues = (page.sections || []).filter((section) => section.type === "value");
      const seededValues = seedPage.sections[0];
      return {
        ...page,
        sections: [
          ...(page.sections || []).filter((section) => section.type !== "value" && section.type !== "values"),
          {
            ...seededValues,
            items: seededValues.items.map((item) => {
              const old = oldValues.find((value) => value.heading === item.heading);
              return old ? { ...item, ...old, text: old.text || item.text } : item;
            }),
          },
        ],
      };
    }
    if (["about-us", "company-profile"].includes(page.id)) {
      const certificate = seedPage.sections.find((section) => section.type === "imageText" && section.heading === "ISO 9001:2015");
      const sections = (page.sections || []).map((section) => {
        const seeded = seedPage.sections.find((candidate) =>
          candidate.type === section.type && (candidate.heading || candidate.title) === (section.heading || section.title),
        );
        if (!seeded) return section;
        if (section.type === "text" && ["Company Profile", "Quality Policy"].includes(section.heading)) {
          return { ...section, text: seeded.text };
        }
        if (section.type === "imageText" && section.heading === certificate.heading) {
          return { ...section, text: certificate.text, image: section.image || certificate.image };
        }
        return section;
      });
      const alreadyHasCertificate = sections.some((section) => section.type === "imageText" && section.heading === certificate.heading);
      return { ...page, sections: [...sections, ...(!alreadyHasCertificate ? [certificate] : [])] };
    }
    if (page.id === "clients") {
      const existingGrid = (page.sections || []).find((section) => section.type === "logoGrid");
      const logos = existingGrid?.items?.length ? [...existingGrid.items] : page.items?.length ? [...page.items] : [];
      for (const client of clientEntries) {
        if (!logos.some((item) => item.name?.toLowerCase() === client.name.toLowerCase())) logos.push(client);
      }
      if (existingGrid) {
        return {
          ...page,
          sections: (page.sections || []).map((section) => section === existingGrid ? { ...section, items: logos } : section),
        };
      }
      return {
        ...page,
        sections: [...(page.sections || []), { type: "logoGrid", heading: "Our Clients", items: logos }],
        items: [],
      };
    }
    if (page.id === "certificates") {
      const sections = (page.sections || []).map((section) => {
        if (section.type === "text" && section.heading === "ISO 9001:2015") {
          return { ...section, text: certificateDetails };
        }
        if (section.type === "imageText" && section.heading === "ISO 9001:2015 Certificate") {
          return { ...section, text: certificateDetails };
        }
        return section;
      });
      return { ...page, sections };
    }
    if (page.id === "contact" && !(page.sections || []).some((section) => section.type === "contact")) {
      return {
        ...page, sections: [...(page.sections || []), { type: "contact", heading: "Contact details" }],
      };
    }
    return page;
  });
  if (!migratedPages.some((page) => page.id === "infrastructure")) {
    migratedPages.push(pages.find((page) => page.id === "infrastructure"));
  }
  await replaceCollection("pages", migratedPages);
  const currentSettings = await getAll("settings");
  const currentSiteSettings = currentSettings.find((entry) => entry.id === "site-settings") || settings;
  const legacyTopBarLinks = [
    { label: "Clients", href: "/Client" },
    { label: "Contact us", href: "/Contact" },
  ];
  const usesDefaultLegacyTopBar =
    JSON.stringify(currentSiteSettings.topBarLinks || []) === JSON.stringify(legacyTopBarLinks);
  const topBarLinks = currentSiteSettings.topBar?.links ||
    (usesDefaultLegacyTopBar ? siteData.topBar.links : currentSiteSettings.topBarLinks || siteData.topBar.links);
  const oldTagline = "Empowering mechanical minds to build the world of tomorrow. Start your journey here";
  const oldBrochureFile = "/assets/images/brochure.pdf";
  await replaceCollection("settings", [{
    ...settings,
    ...currentSiteSettings,
    companyName: currentSiteSettings.companyName || settings.companyName,
    tagline: currentSiteSettings.tagline === oldTagline ? siteData.tagline : currentSiteSettings.tagline || siteData.tagline,
    contactPerson: currentSiteSettings.contactPerson || siteData.contactPerson,
    phone: currentSiteSettings.phone === "+91 99163 67445" ? siteData.contactInfo.phone.label : currentSiteSettings.phone || settings.phone,
    socialLinks: currentSiteSettings.socialLinks || siteData.socialLinks,
    topBar: {
      enabled: currentSiteSettings.topBar?.enabled ?? siteData.topBar.enabled,
      showIcons: currentSiteSettings.topBar?.showIcons ?? siteData.topBar.showIcons,
      links: topBarLinks,
    },
    topBarLinks,
    brochure: {
      ...siteData.brochure,
      ...currentSiteSettings.brochure,
      file: currentSiteSettings.brochure?.file === oldBrochureFile
        ? siteData.brochure.file
        : currentSiteSettings.brochure?.file || siteData.brochure.file,
    },
    contactFormNotificationEmail: currentSiteSettings.contactFormNotificationEmail || currentSiteSettings.email || settings.contactFormNotificationEmail,
    contactFormSuccessMessage: currentSiteSettings.contactFormSuccessMessage || settings.contactFormSuccessMessage,
    workingHours: currentSiteSettings.workingHours || settings.workingHours,
  }]);
}
await writeFile(seedStatePath, `${JSON.stringify({ version: seedVersion, seededAt: new Date().toISOString() }, null, 2)}\n`, "utf8");

console.log("AR TECHNO CRAFT seed complete:");
console.log(`- Products: ${(await getAll("products")).length}`);
console.log(`- Categories: ${(await getAll("categories")).length}`);
console.log(`- Gallery items: ${(await getAll("gallery")).length} (seed defines ${galleryImages.length} images and ${galleryVideos.length} videos)`);
console.log(`- Enquiries: ${(await getAll("enquiries")).length} (sample records retained)`);
console.log(`- Careers: ${(await getAll("careers")).length} (sample records retained)`);
console.log(`- Applications: ${ (await getAll("applications")).length}`);
console.log(`- Website pages: ${(await getAll("pages")).length}`);
console.log(`- Settings: ${(await getAll("settings")).length}`);
if (installedSeedVersion > 0) console.log(`- Existing version ${installedSeedVersion} upgraded without replacing products, enquiries, careers, or applications.`);
