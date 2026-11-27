import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("mould-testing", { title: "AR-TECHNO- CRAFT", description: "Mould Testing & Qualifying" });
}

export default function MouldTestingPage() {
  return <ContentDataPage pageId="mould-testing" fallbackTitle="Mould Testing & Qualifying" fallbackImage="/assets/images/infrastructure/injection-machine.webp" fallbackAlt="Injection moulding machine used for testing and qualification" />;
}
