import siteData from "./siteData.js";

const footerData = {
  companyName: "AR TechnoCraft",
  tagline: "- Empowering mechanical minds to build the world of tomorrow. Start your journey here",
  socialLinks: siteData.socialLinks,
  contactInfo: {
    address: {
      ...siteData.contactInfo.address,
      footerLabel: "1st Floor, B134/1, KSSIDC ITI Estate, Whitefield Road, Mahadevpura Post Bangalore, Karnataka-560048",
    },
    phone: {
      ...siteData.contactInfo.phone,
      label: "+91 99163 67445",
    },
    email: siteData.contactInfo.email,
  },
  sectionTitles: {
    quickLinks: "QUICK LINKS",
    contactInfo: "CONTACT INFO",
  },
  quickLinks: [
    { id: "home", label: "Home", href: "/" },
    { id: "company", label: "Company Profile", href: "/about" },
    { id: "gallery", label: "Moulds Gallery", href: "/Gallry" },
    { id: "contact", label: "Contact Us", href: "/Contact" },
  ],
  copyright: {
    symbol: "©",
    year: new Date().getFullYear(),
    owner: "ARTC",
    rightsText: "All rights reserved.",
    designerPrefix: "Designed by",
    designerName: "Excerpt Technologies",
    designerUrl: "#",
  },
};

export default footerData;
