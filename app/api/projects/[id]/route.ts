import { NextResponse } from "next/server";
import { getProjectAnalysis } from "../../../../db/repository";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ownerEmail = request.headers.get("oai-authenticated-user-email") || "workspace-owner";
  const { id } = await context.params;
  if (!id || id.length > 120) {
    return NextResponse.json({ error: "Invalid project identifier." }, { status: 400 });
  }

  try {
    const result = await getProjectAnalysis(ownerEmail, id);
    if (!result) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json({ error: "Project storage is unavailable." }, { status: 503 });
  }
}
