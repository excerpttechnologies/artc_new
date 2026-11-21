const contactPageAddress =
  "Plot No: 1st Floor & B134/1, KSSIDC ITI Estate, Whitefield Road, Mahadevpura Post Bangalore, Karnataka-560048";
const footerAddress =
  "Floor, B134/1, KSSIDC ITI Estate, Whitefield Road, Mahadevpura Post, Bangalore, Karnataka-560048";
const phoneNumber = "+919916367445";
const emailAddress = "info@artechnocraft.com";

const siteData = {
  registeredCompanyName: "AR TECHNO CRAFT",
  brand: {
    name: "AR TECHNO CRAFT",
    subline: "TECHNICALLY CRAFTED",
    showSubline: true,
  },
  tagline: "Expertise in Plastic injection moulding & Moulded components.",
  careersPage: {
    title: "Careers",
    bannerEyebrow: "Careers at AR Techno Craft",
    bannerHeading: "Join Our Team at AR Techno Craft",
    bannerText: "Build your career with a team focused on quality, innovation, and growth.",
    introLine: "Currently we have Vacancies for:",
    noOpeningsMessage: "There are no current openings, but we are always happy to hear from talented people.",
    forwardCvLine: "Forward your CV to",
    showCoverNote: false,
    successMessage: "Thank you. We have received your application.",
    consentText: "I agree that AR Techno Craft may store my details and resume for recruitment purposes.",
    heroImage: "/assets/images/Gallery/images/moulds/thumb/opti/54.webp",
    heroAlt: "",
    form: {
      generalApplication: "General application",
      submitLabel: "Submit",
      submittingLabel: "Submitting...",
      resumeHelp: "PDF, DOC or DOCX, maximum 5 MB.",
      honeypotLabel: "Leave this field empty",
      fields: {
        name: "Name*",
        email: "E-Mail*",
        phone: "Mobile*",
        location: "Location",
        experience: "Years of Experience",
        functionalArea: "Functional Area",
        applyingFor: "Applying for",
        resume: "Upload Resume*",
        coverNote: "Cover note",
      },
      errors: {
        required: "Please enter your name.",
        email: "Enter a valid email address.",
        phone: "Enter a valid 10-digit Indian mobile number.",
        resumeRequired: "Please upload your resume.",
        resumeInvalid: "Upload a PDF, DOC or DOCX file no larger than 5 MB.",
        consent: "Please provide consent to submit your application.",
        submit: "Unable to submit your application right now.",
      },
    },
  },
  contactPerson: "Ramchandra V",
  socialLinks: [
    { id: "facebook", label: "Facebook", icon: "fa-brands fa-facebook-f", url: "#", visible: true, showInTopBar: true, showInFooter: false },
    { id: "twitter", label: "Twitter", icon: "fa-brands fa-twitter", url: "#", visible: true, showInTopBar: true, showInFooter: false },
    { id: "linkedin", label: "LinkedIn", icon: "fa-brands fa-linkedin-in", url: "#", visible: true, showInTopBar: true, showInFooter: false },
    { id: "instagram", label: "Instagram", icon: "fa-brands fa-instagram", url: "#", visible: true, showInTopBar: true, showInFooter: false },
  ],
  topBar: {
    enabled: true,
    showIcons: true,
    links: [
      { id: "news-events", label: "News & Events", href: "/news-events", visible: true },
      { id: "clients", label: "Clients", href: "/clients", visible: true },
      { id: "careers", label: "Careers", href: "/careers", visible: true },
      { id: "contact", label: "Contact us", href: "/Contact", visible: true },
    ],
  },
  sidebar: {
    industriesLabel: "Industries",
    industries: [
      { icon: "fa-car", name: "Automotive" },
      { icon: "fa-stethoscope", name: "Medical" },
      { icon: "fa-puzzle-piece", name: "Toys" },
      { icon: "fa-bolt", name: "Electrical & Electronic Parts" },
    ],
  },
  brochure: {
    label: "Corporate Brochure",
    mode: "link",
    linkType: "googleDrive",
    url: "https://drive.google.com/file/d/1SrhzhRj6zv-F819FyWCkWdatuvLiFQNQ/view?usp=drive_link",
    clickAction: "view",
    file: "/assets/brochure/AR_TECHNO_CRAFT_COMPANY_PROFILE.pdf",
    downloadName: "AR-Techno-Craft-Company-Profile.pdf",
    openInNewTab: true,
    icon: "fa fa-download",
    visible: true,
  },
  contactInfo: {
    heading: "AR Techno Craft",
    address: {
      contactPageLabel: contactPageAddress,
      footerLabel: footerAddress,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contactPageAddress)}`,
      mapEmbedUrl:
        "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3244.7019808397727!2d77.6987291!3d12.999456299999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae11e9faec1367%3A0x11b13e6bedaab7fe!2sAR%20TECHNO%20CRAFT!5e1!3m2!1sen!2sin!4v1762519081513!5m2!1sen!2sin",
      icon: "fa-solid fa-location-dot",
      target: "_blank",
      rel: "noopener noreferrer",
    },
    phone: {
      label: "+91-9916367445",
      fieldLabel: "Phone No:",
      e164: phoneNumber,
      href: `tel:${phoneNumber}`,
      icon: "fa-solid fa-phone",
    },
    email: {
      label: emailAddress,
      fieldLabel: "Email-Id:",
      href: `mailto:${emailAddress}`,
      icon: "fa-solid fa-envelope",
    },
    website: {
      label: "www.artechnocraft.com",
      fieldLabel: "Web:",
      href: "https://artechnocraft.com",
    },
  },
  whatsapp: {
    defaultMessage: "Hello, I would like to know more about AR TECHNOCRAFT.",
    label: "Chat with us on WhatsApp",
    icon: "fa-brands fa-whatsapp",
  },
  adminAccess: {
    enabled: true,
    href: "/admin",
    label: "Admin login",
    tooltip: "Admin",
  },
};

export default siteData;
