import { RESOURCES_DESCRIPTION, ResourceIndex } from "@/components/public/resource-index";
import { RESOURCES_PATH } from "@/content/resources";
import { hubMetadata } from "@/lib/public/seo-metadata";
import { absoluteUrl } from "@/lib/public/site-url";

const base = hubMetadata({
  title: "AI Coding Usage and Spend Resources",
  description: RESOURCES_DESCRIPTION,
  path: RESOURCES_PATH,
});

export const metadata = {
  ...base,
  alternates: {
    ...base.alternates,
    types: { "application/rss+xml": absoluteUrl(`${RESOURCES_PATH}/rss.xml`) },
  },
};

export default function ResourcesPage() {
  return <ResourceIndex />;
}
