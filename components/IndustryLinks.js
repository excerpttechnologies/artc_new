import Link from "next/link";
import industryData from "../data/industries.json";

const industryRoutes = new Map(
  industryData.map((industry) => [industry.name.toLowerCase(), industry.slug]),
);

export default function IndustryLinks({ industries, variant = "standard" }) {
  return industries.map((industry) => {
    const slug = industryRoutes.get(industry.name.toLowerCase());
    const href = slug ? `/industries/${slug}` : null;
    const content = (
      <>
        <i
          className={`fa ${industry.icon}${variant === "gallery" ? " icon9" : ""}`}
          aria-hidden="true"
        />
        <span>{industry.name}</span>
      </>
    );

    return (
      <li key={industry.name}>
        {href ? (
          <Link href={href}>{content}</Link>
        ) : (
          content
        )}
      </li>
    );
  });
}
