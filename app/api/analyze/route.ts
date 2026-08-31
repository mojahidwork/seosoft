import { NextResponse } from "next/server";
import { saveAnalysis } from "../../../db/repository";
import { analyzeTopic } from "../../../lib/analysis";
import type { AnalysisInput } from "../../../lib/types";

export const dynamic = "force-dynamic";

function cleanInput(value: unknown): AnalysisInput {
  const source = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const text = (key: string, fallback: string) =>
    typeof source[key] === "string" && source[key].trim()
      ? source[key].trim().slice(0, 240)
      : fallback;
  const articles = Number(source.articlesPerWeek);
  return {
    projectName: text("projectName", "Untitled SEO Project"),
    topic: text("topic", "Semantic SEO"),
    domain: text("domain", ""),
    country: text("country", "United States"),
    language: text("language", "English"),
    businessType: text("businessType", "Professional service"),
    audience: text("audience", "Prospective customers"),
    goal: text("goal", "Topical authority and qualified leads"),
    articlesPerWeek: Number.isFinite(articles) ? Math.min(7, Math.max(1, articles)) : 2,
    competitorDomains: Array.isArray(source.competitorDomains)
      ? source.competitorDomains.filter((item): item is string => typeof item === "string").slice(0, 5)
      : [],
  };
}

export async function POST(request: Request) {
  try {
    const input = cleanInput(await request.json());
    if (input.topic.length < 3) {
      return NextResponse.json({ error: "Please enter a topic with at least three characters." }, { status: 400 });
    }
    const { env } = await import("cloudflare:workers");
    const runtime = env as unknown as Record<string, unknown>;
    const stringEnv = (name: string) =>
      typeof runtime[name] === "string" ? (runtime[name] as string) : undefined;
    const result = await analyzeTopic(input, {
      openAIKey: stringEnv("OPENAI_API_KEY"),
      openAIModel: stringEnv("OPENAI_MODEL"),
      serperKey: stringEnv("SERPER_API_KEY"),
    });

    const ownerEmail = request.headers.get("oai-authenticated-user-email") || "workspace-owner";
    let persisted = true;
    try {
      await saveAnalysis(ownerEmail, input, result);
    } catch {
      persisted = false;
    }
    return NextResponse.json({ result, persisted });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analysis could not be completed." },
      { status: 500 },
    );
  }
}
