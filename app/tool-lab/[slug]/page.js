import { notFound } from "next/navigation";
import CalculatorRoute from "../../../components/CalculatorRoute";
import { getToolLabTool } from "../../../components/toolLabTools";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const tool = getToolLabTool(slug);
  return {
    title: tool ? `${tool.name} | AR Techno Craft Tool Lab` : "Calculator not found",
    description: tool?.description || "Explore the AR Techno Craft mold calculator Tool Lab.",
  };
}

export default async function ToolLabToolPage({ params }) {
  const { slug } = await params;
  const tool = getToolLabTool(slug);
  if (!tool) notFound();

  return <CalculatorRoute slug={slug} />;
}
