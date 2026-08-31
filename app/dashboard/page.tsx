import type { Metadata } from "next";
import { headers } from "next/headers";
import { analyzeTopic, demoInput } from "../../lib/analysis";
import DashboardClient from "./dashboard-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Build semantic SEO architecture, outlines, graphs, links, and content roadmaps.",
};

export default async function DashboardPage() {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email") || "workspace@architopic.ai";
  const encodedName = requestHeaders.get("oai-authenticated-user-full-name");
  const displayName =
    encodedName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") === "percent-encoded-utf-8"
      ? decodeURIComponent(encodedName)
      : email.split("@")[0].replace(/[._-]/g, " ");
  const demoAnalysis = await analyzeTopic(demoInput, {});

  return (
    <DashboardClient
      initialAnalysis={demoAnalysis}
      displayName={displayName || "Workspace owner"}
      email={email}
    />
  );
}
