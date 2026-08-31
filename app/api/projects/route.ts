import { NextResponse } from "next/server";
import { getLatestAnalysis, listProjects } from "../../../db/repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ownerEmail = request.headers.get("oai-authenticated-user-email") || "workspace-owner";
  try {
    const [projects, latest] = await Promise.all([
      listProjects(ownerEmail),
      getLatestAnalysis(ownerEmail),
    ]);
    return NextResponse.json({ projects, latest });
  } catch {
    return NextResponse.json({ projects: [], latest: null, persistence: "unavailable" });
  }
}
