import type {
  AnalysisInput,
  AnalysisMode,
  AnalysisResult,
  ArchitecturePage,
  CompetitorResult,
  GraphEdge,
  GraphNode,
  LinkSuggestion,
  OutlineItem,
  RoadmapItem,
} from "./types";

type SerpSnapshot = {
  competitors: CompetitorResult[];
  questions: string[];
  related: string[];
  aiOverview: boolean | null;
};

type Enrichment = {
  intent: string;
  contentType: string;
  summary: string;
  title: string;
  h1: string;
  metaDescription: string;
  primaryKeywords: string[];
  secondaryKeywords: string[];
  entities: string[];
  questions: string[];
  headings: Array<{
    level: number;
    title: string;
    purpose: string;
    topic: string;
    entities: string[];
  }>;
};

export type AnalysisCredentials = {
  openAIKey?: string;
  openAIModel?: string;
  serperKey?: string;
};

const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, value));

const titleCase = (value: string) =>
  value
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const compactTopic = (topic: string) => {
  const normalized = titleCase(topic);
  return normalized.length > 62 ? `${normalized.slice(0, 59).trim()}...` : normalized;
};

const getDomain = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

async function fetchSerp(input: AnalysisInput, key: string): Promise<SerpSnapshot> {
  const response = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": key,
    },
    body: JSON.stringify({
      q: input.topic,
      gl: input.country.toLowerCase().slice(0, 2),
      hl: input.language.toLowerCase().startsWith("ben") ? "bn" : "en",
      num: 10,
    }),
  });

  if (!response.ok) {
    throw new Error(`SERP provider returned ${response.status}`);
  }

  const payload = (await response.json()) as {
    organic?: Array<{ title?: string; link?: string; snippet?: string; position?: number }>;
    peopleAlsoAsk?: Array<{ question?: string }>;
    relatedSearches?: Array<{ query?: string }>;
    aiOverview?: unknown;
  };

  return {
    competitors: (payload.organic ?? []).slice(0, 10).map((item, index) => ({
      position: item.position ?? index + 1,
      title: item.title ?? `Search result ${index + 1}`,
      domain: getDomain(item.link ?? ""),
      url: item.link ?? "",
      evidence: item.snippet ?? "Ranking page captured from the selected market.",
      coverageScore: clamp(94 - index * 4),
    })),
    questions: (payload.peopleAlsoAsk ?? [])
      .map((item) => item.question?.trim())
      .filter((item): item is string => Boolean(item)),
    related: (payload.relatedSearches ?? [])
      .map((item) => item.query?.trim())
      .filter((item): item is string => Boolean(item)),
    aiOverview: payload.aiOverview ? true : null,
  };
}

const enrichmentSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    intent: { type: "string" },
    contentType: { type: "string" },
    summary: { type: "string" },
    title: { type: "string" },
    h1: { type: "string" },
    metaDescription: { type: "string" },
    primaryKeywords: { type: "array", items: { type: "string" } },
    secondaryKeywords: { type: "array", items: { type: "string" } },
    entities: { type: "array", items: { type: "string" } },
    questions: { type: "array", items: { type: "string" } },
    headings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          level: { type: "integer", minimum: 1, maximum: 6 },
          title: { type: "string" },
          purpose: { type: "string" },
          topic: { type: "string" },
          entities: { type: "array", items: { type: "string" } },
        },
        required: ["level", "title", "purpose", "topic", "entities"],
      },
    },
  },
  required: [
    "intent",
    "contentType",
    "summary",
    "title",
    "h1",
    "metaDescription",
    "primaryKeywords",
    "secondaryKeywords",
    "entities",
    "questions",
    "headings",
  ],
} as const;

function extractResponseText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const response = payload as {
    output_text?: string;
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };
  if (typeof response.output_text === "string") return response.output_text;
  for (const item of response.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && typeof content.text === "string") {
        return content.text;
      }
    }
  }
  return null;
}

async function enrichWithOpenAI(
  input: AnalysisInput,
  serp: SerpSnapshot | null,
  key: string,
  model: string,
): Promise<Enrichment> {
  const evidence = serp
    ? {
        competitors: serp.competitors.map(({ title, domain, evidence }) => ({
          title,
          domain,
          evidence,
        })),
        questions: serp.questions,
        relatedSearches: serp.related,
      }
    : { competitors: [], questions: [], relatedSearches: [] };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "system",
          content:
            "You are a senior semantic SEO architect. Build a rigorous, people-first content brief from the supplied topic and evidence. Do not promise rankings. Use heading depth only when hierarchy requires it. Return concise, useful fields.",
        },
        {
          role: "user",
          content: JSON.stringify({ project: input, serpEvidence: evidence }),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "semantic_seo_brief",
          strict: true,
          schema: enrichmentSchema,
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI returned ${response.status}`);
  }

  const payload = await response.json();
  const text = extractResponseText(payload);
  if (!text) throw new Error("OpenAI response did not include structured text");
  return JSON.parse(text) as Enrichment;
}

function defaultEnrichment(input: AnalysisInput, serp: SerpSnapshot | null): Enrichment {
  const topic = compactTopic(input.topic);
  const lower = input.topic.toLowerCase();
  const commercial = /best|service|software|tool|agency|cost|price|buy|provider/.test(lower);
  const intent = commercial ? "Commercial investigation" : "Informational discovery";
  const questions = serp?.questions.length
    ? serp.questions.slice(0, 8)
    : [
        `What is ${input.topic}?`,
        `How does ${input.topic} work?`,
        `What are the main benefits of ${input.topic}?`,
        `What mistakes should people avoid with ${input.topic}?`,
        `How do you choose the right ${input.topic} approach?`,
        `How can ${input.topic} results be measured?`,
      ];
  const entities = [
    topic,
    `${topic} strategy`,
    "Search intent",
    "Topical authority",
    "User journey",
    "Internal linking",
    "Structured data",
    "Content quality",
  ];

  return {
    intent,
    contentType: commercial ? "Decision guide with comparison evidence" : "Comprehensive guide",
    summary: `Build a complete ${input.topic} resource that answers the core question first, then connects fundamentals, implementation, evidence, decisions, and measurement into one clear journey.`,
    title: `${topic}: A Complete Strategy and Implementation Guide`,
    h1: `The Complete Guide to ${topic}`,
    metaDescription: `Learn ${input.topic} with a practical framework covering strategy, implementation, key decisions, examples, and measurable next steps.`,
    primaryKeywords: [input.topic, `${input.topic} guide`, `${input.topic} strategy`],
    secondaryKeywords: [
      `${input.topic} examples`,
      `${input.topic} best practices`,
      `${input.topic} process`,
      `${input.topic} tools`,
      `${input.topic} results`,
      ...(serp?.related.slice(0, 3) ?? []),
    ],
    entities,
    questions,
    headings: [
      { level: 1, title: `The Complete Guide to ${topic}`, purpose: "Establish the central promise and search intent.", topic, entities: [topic] },
      { level: 2, title: `What ${topic} Means and Why It Matters`, purpose: "Define the subject and its practical importance.", topic: "Foundations", entities: [topic, "User journey"] },
      { level: 3, title: `The Core Principles Behind ${topic}`, purpose: "Explain the concepts readers need before taking action.", topic: "Core principles", entities: ["Search intent", "Content quality"] },
      { level: 2, title: `How ${topic} Works Step by Step`, purpose: "Match process-oriented follow-up queries.", topic: "Process", entities: [topic, "Content workflow"] },
      { level: 3, title: "Research, Planning, and Prioritization", purpose: "Turn the concept into an executable method.", topic: "Planning", entities: ["Research", "Prioritization"] },
      { level: 3, title: "Execution and Quality Control", purpose: "Cover implementation and validation.", topic: "Execution", entities: ["Content quality", "Validation"] },
      { level: 2, title: `${topic} Best Practices`, purpose: "Consolidate evidence-backed recommendations.", topic: "Best practices", entities: ["Topical authority", "Internal linking"] },
      { level: 3, title: "Common Mistakes and How to Avoid Them", purpose: "Resolve risk and objection queries.", topic: "Mistakes", entities: ["Risk", "Quality assurance"] },
      { level: 2, title: "Tools, Templates, and Practical Examples", purpose: "Add tangible value beyond generic explanations.", topic: "Resources", entities: ["Tools", "Examples"] },
      { level: 2, title: `How to Measure ${topic} Performance`, purpose: "Connect the topic to observable outcomes.", topic: "Measurement", entities: ["Metrics", "Performance"] },
      { level: 2, title: `Frequently Asked Questions About ${topic}`, purpose: "Answer high-value follow-up questions concisely.", topic: "FAQ", entities: ["Questions", topic] },
      { level: 2, title: "Next Steps", purpose: "Move readers toward the most relevant action.", topic: "Conversion", entities: ["CTA", "User journey"] },
    ],
  };
}

function buildArchitecture(input: AnalysisInput): ArchitecturePage[] {
  const topic = compactTopic(input.topic);
  const base = slugify(input.topic);
  const pages: Array<Omit<ArchitecturePage, "id" | "status">> = [
    { title: input.projectName || topic, url: "/", type: "Home", parent: "Root", intent: "Navigate", funnel: "Awareness", priority: 100 },
    { title: `${topic} Hub`, url: `/${base}/`, type: "Pillar", parent: "Home", intent: "Learn", funnel: "Awareness", priority: 98 },
    { title: `${topic} Services`, url: `/${base}/services/`, type: "Service", parent: "Home", intent: "Hire", funnel: "Decision", priority: 95 },
    { title: `${topic} Fundamentals`, url: `/${base}/fundamentals/`, type: "Pillar", parent: `${topic} Hub`, intent: "Understand", funnel: "Awareness", priority: 91 },
    { title: `${topic} Strategy`, url: `/${base}/strategy/`, type: "Pillar", parent: `${topic} Hub`, intent: "Plan", funnel: "Consideration", priority: 94 },
    { title: `${topic} Process`, url: `/${base}/process/`, type: "Article", parent: `${topic} Strategy`, intent: "Implement", funnel: "Consideration", priority: 88 },
    { title: `${topic} Best Practices`, url: `/${base}/best-practices/`, type: "Article", parent: `${topic} Strategy`, intent: "Improve", funnel: "Consideration", priority: 86 },
    { title: `${topic} Examples`, url: `/${base}/examples/`, type: "Resource", parent: `${topic} Hub`, intent: "Explore", funnel: "Consideration", priority: 82 },
    { title: `${topic} Tools`, url: `/${base}/tools/`, type: "Comparison", parent: `${topic} Hub`, intent: "Compare", funnel: "Decision", priority: 90 },
    { title: `${topic} Cost Guide`, url: `/${base}/cost/`, type: "Article", parent: `${topic} Services`, intent: "Evaluate", funnel: "Decision", priority: 89 },
    { title: `${topic} FAQ`, url: `/${base}/faq/`, type: "Resource", parent: `${topic} Hub`, intent: "Resolve", funnel: "Awareness", priority: 78 },
    { title: `${topic} Glossary`, url: `/${base}/glossary/`, type: "Resource", parent: `${topic} Fundamentals`, intent: "Define", funnel: "Awareness", priority: 72 },
  ];
  return pages.map((page, index) => ({
    ...page,
    id: `page-${index + 1}`,
    status: index < 2 ? "Draft" : "Planned",
  }));
}

function buildGraph(input: AnalysisInput, enrichment: Enrichment): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const topic = compactTopic(input.topic);
  const nodes: GraphNode[] = [
    { id: "core", label: topic, type: "core", x: 380, y: 210, score: 100 },
    { id: "foundations", label: "Foundations", type: "cluster", x: 150, y: 88, score: 91 },
    { id: "strategy", label: "Strategy", type: "cluster", x: 380, y: 62, score: 96 },
    { id: "execution", label: "Execution", type: "cluster", x: 612, y: 94, score: 89 },
    { id: "proof", label: "Evidence", type: "cluster", x: 618, y: 326, score: 84 },
    { id: "measure", label: "Measurement", type: "cluster", x: 380, y: 366, score: 87 },
    { id: "decision", label: "Decision", type: "intent", x: 146, y: 328, score: 88 },
    { id: "entity-1", label: enrichment.entities[1] ?? "Search intent", type: "entity", x: 68, y: 180, score: 83 },
    { id: "entity-2", label: enrichment.entities[2] ?? "User journey", type: "entity", x: 694, y: 196, score: 81 },
    { id: "question-1", label: "How it works", type: "question", x: 266, y: 286, score: 79 },
    { id: "question-2", label: "Best approach", type: "question", x: 496, y: 282, score: 82 },
  ];
  const edges: GraphEdge[] = [
    { source: "core", target: "foundations", label: "explained by" },
    { source: "core", target: "strategy", label: "planned through" },
    { source: "core", target: "execution", label: "implemented as" },
    { source: "core", target: "proof", label: "supported by" },
    { source: "core", target: "measure", label: "measured by" },
    { source: "core", target: "decision", label: "converts through" },
    { source: "foundations", target: "entity-1", label: "covers" },
    { source: "execution", target: "entity-2", label: "connects" },
    { source: "strategy", target: "question-1", label: "answers" },
    { source: "proof", target: "question-2", label: "answers" },
    { source: "question-1", target: "measure", label: "validates" },
  ];
  return { nodes, edges };
}

function buildRoadmap(input: AnalysisInput): RoadmapItem[] {
  const topic = compactTopic(input.topic);
  const topics = [
    ["Foundations", `What Is ${topic}? A Clear Beginner's Guide`, "Informational", "Awareness"],
    ["Foundations", `${topic} Terms Every Reader Should Know`, "Informational", "Awareness"],
    ["Strategy", `How to Build a ${topic} Strategy`, "Informational", "Consideration"],
    ["Strategy", `${topic} Planning Checklist`, "Informational", "Consideration"],
    ["Execution", `${topic} Step-by-Step Process`, "Informational", "Consideration"],
    ["Execution", `${topic} Best Practices for Better Results`, "Informational", "Consideration"],
    ["Problems", `Common ${topic} Mistakes and Fixes`, "Informational", "Awareness"],
    ["Problems", `Why ${topic} Projects Underperform`, "Informational", "Consideration"],
    ["Tools", `Best ${topic} Tools: A Practical Comparison`, "Commercial", "Decision"],
    ["Tools", `${topic} Templates and Resources`, "Commercial", "Consideration"],
    ["Proof", `${topic} Examples and Use Cases`, "Informational", "Consideration"],
    ["Proof", `${topic} Case Study Framework`, "Commercial", "Decision"],
    ["Decision", `${topic} Cost and Budget Guide`, "Commercial", "Decision"],
    ["Decision", `How to Choose a ${topic} Provider`, "Commercial", "Decision"],
    ["Advanced", `Advanced ${topic} Techniques`, "Informational", "Consideration"],
    ["Advanced", `${topic} for Growing Teams`, "Commercial", "Decision"],
    ["Measurement", `${topic} KPIs and Metrics`, "Informational", "Consideration"],
    ["Measurement", `How to Audit ${topic} Performance`, "Informational", "Consideration"],
    ["Authority", `${topic} Expert Interview Questions`, "Informational", "Awareness"],
    ["Authority", `${topic} Research and Statistics`, "Informational", "Awareness"],
    ["Refresh", `${topic} Content Gap Review`, "Informational", "Consideration"],
    ["Refresh", `${topic} Internal Linking Audit`, "Informational", "Consideration"],
    ["Conversion", `${topic} Service Comparison Guide`, "Commercial", "Decision"],
    ["Conversion", `${topic} FAQ and Next Steps`, "Informational", "Decision"],
  ] as const;
  return topics.map(([cluster, title, intent, funnel], index) => ({
    id: `roadmap-${index + 1}`,
    month: Math.floor(index / 4) + 1,
    week: (index % 4) + 1,
    title,
    cluster,
    intent,
    funnel,
    effort: index % 5 === 0 ? "High" : index % 2 === 0 ? "Medium" : "Low",
    priority: clamp(96 - index * 2 + (funnel === "Decision" ? 4 : 0)),
    dependency: index < 2 ? "Core hub" : topics[Math.max(0, index - 2)][1],
    status: index < Math.max(1, input.articlesPerWeek) ? "Ready" : "Planned",
  }));
}

function buildLinks(input: AnalysisInput): LinkSuggestion[] {
  const topic = compactTopic(input.topic);
  const rows = [
    [`${topic} Fundamentals`, `${topic} Hub`, topic, "Reinforces the central entity", "First explanatory section", "High", 98],
    [`${topic} Strategy`, `${topic} Process`, `${input.topic} process`, "Moves readers from planning to action", "After the strategy framework", "High", 96],
    [`${topic} Process`, `${topic} Best Practices`, `${input.topic} best practices`, "Adds implementation guidance", "Quality control section", "High", 93],
    [`${topic} Examples`, `${topic} Services`, `${input.topic} support`, "Creates a contextual conversion path", "After the strongest example", "Medium", 88],
    [`${topic} Tools`, `${topic} Cost Guide`, `${input.topic} costs`, "Supports decision-stage research", "Comparison summary", "High", 92],
    [`${topic} FAQ`, `${topic} Fundamentals`, `learn ${input.topic}`, "Returns broad questions to the definition hub", "Short answer body", "Medium", 84],
    [`${topic} Glossary`, `${topic} Hub`, `${input.topic} guide`, "Passes contextual relevance to the pillar", "Glossary introduction", "Medium", 82],
    [`${topic} Cost Guide`, `${topic} Services`, `${input.topic} services`, "Connects commercial evaluation to the offer", "Final decision section", "High", 95],
  ] as const;
  return rows.map(([source, destination, anchor, reason, placement, priority, relevance], index) => ({
    id: `link-${index + 1}`,
    source,
    destination,
    anchor,
    reason,
    placement,
    priority,
    relevance,
  }));
}

function demoCompetitors(topic: string): CompetitorResult[] {
  const slug = slugify(topic);
  return [
    ["The Complete Guide", "searchatlas.example", 92],
    ["Strategy and Best Practices", "growthlibrary.example", 88],
    ["Step-by-Step Framework", "contentlab.example", 84],
    ["Tools and Practical Examples", "marketpath.example", 80],
    ["Expert Guide", "authoritydesk.example", 76],
  ].map(([label, domain, score], index) => ({
    position: index + 1,
    title: `${topic}: ${label}`,
    domain: String(domain),
    url: `https://${domain}/${slug}`,
    evidence: "Illustrative competitor row. Connect a SERP key for live ranking evidence.",
    coverageScore: Number(score),
  }));
}

export async function analyzeTopic(
  input: AnalysisInput,
  credentials: AnalysisCredentials,
): Promise<AnalysisResult> {
  let serp: SerpSnapshot | null = null;
  let enrichment: Enrichment | null = null;
  let mode: AnalysisMode = "demo";
  const evidence: string[] = [];

  if (credentials.serperKey) {
    try {
      serp = await fetchSerp(input, credentials.serperKey);
      mode = "serp";
      evidence.push(`Live SERP snapshot: ${serp.competitors.length} organic results captured.`);
    } catch (error) {
      evidence.push(error instanceof Error ? error.message : "SERP provider was unavailable.");
    }
  }

  if (credentials.openAIKey) {
    try {
      enrichment = await enrichWithOpenAI(
        input,
        serp,
        credentials.openAIKey,
        credentials.openAIModel || "gpt-5.6",
      );
      mode = serp ? "live" : "demo";
      evidence.push(`Semantic enrichment completed with ${credentials.openAIModel || "gpt-5.6"}.`);
    } catch (error) {
      evidence.push(error instanceof Error ? error.message : "AI enrichment was unavailable.");
    }
  }

  enrichment ??= defaultEnrichment(input, serp);
  const projectId = crypto.randomUUID();
  const analysisId = crypto.randomUUID();
  const architecture = buildArchitecture(input);
  const roadmap = buildRoadmap(input);
  const links = buildLinks(input);
  const graph = buildGraph(input, enrichment);
  const outline: OutlineItem[] = enrichment.headings.map((heading, index) => ({
    id: `heading-${index + 1}`,
    level: clamp(Math.round(heading.level), 1, 6) as 1 | 2 | 3 | 4 | 5 | 6,
    title: heading.title,
    purpose: heading.purpose,
    topic: heading.topic,
    entities: heading.entities,
    source: serp
      ? index < 5
        ? "SERP pattern + semantic relationship"
        : "Coverage gap + user journey"
      : "Planning model + semantic relationship",
    confidence: clamp(94 - index * 2),
  }));

  if (!evidence.length) {
    evidence.push("Planning demo is active. Add SERP and OpenAI keys for live evidence.");
  }

  return {
    id: analysisId,
    projectId,
    projectName: input.projectName || `${compactTopic(input.topic)} Project`,
    topic: input.topic,
    mode,
    generatedAt: new Date().toISOString(),
    country: input.country,
    language: input.language,
    summary: enrichment.summary,
    intent: enrichment.intent,
    contentType: enrichment.contentType,
    aiOverview: serp?.aiOverview === true ? "Detected" : serp ? "Not detected" : "Requires live SERP",
    title: enrichment.title,
    h1: enrichment.h1,
    metaDescription: enrichment.metaDescription.slice(0, 160),
    slug: slugify(enrichment.h1),
    primaryKeywords: enrichment.primaryKeywords.slice(0, 6),
    secondaryKeywords: enrichment.secondaryKeywords.slice(0, 12),
    entities: enrichment.entities.slice(0, 12),
    questions: [...new Set([...enrichment.questions, ...(serp?.questions ?? [])])].slice(0, 10),
    competitors: serp?.competitors.length ? serp.competitors : demoCompetitors(input.topic),
    outline,
    graph,
    architecture,
    roadmap,
    links,
    health: {
      overall: mode === "live" ? 91 : mode === "serp" ? 87 : 82,
      orphanPages: 0,
      cannibalizationRisks: 2,
      metrics: [
        { label: "Topic coverage", score: mode === "live" ? 94 : 86, detail: "Core and supporting clusters mapped" },
        { label: "Entity coverage", score: mode === "live" ? 91 : 81, detail: `${enrichment.entities.length} entities identified` },
        { label: "Intent coverage", score: 89, detail: "Awareness through decision stages" },
        { label: "Internal links", score: 92, detail: `${links.length} contextual links prioritized` },
        { label: "Conversion paths", score: 78, detail: "Two decision paths need stronger proof" },
      ],
      recommendations: [
        "Publish the central hub before dependent cluster pages.",
        "Differentiate the strategy and best-practices pages to reduce intent overlap.",
        "Add first-hand examples or proprietary evidence to the core guide.",
        "Link every supporting article back to its parent pillar with descriptive context.",
      ],
    },
    evidence,
  };
}

export const demoInput: AnalysisInput = {
  projectName: "Dental Growth Studio",
  topic: "Pediatric Dental Marketing",
  domain: "dentalgrowth.example",
  country: "United States",
  language: "English",
  businessType: "Professional service",
  audience: "Pediatric dental practice owners",
  goal: "Qualified leads and topical authority",
  articlesPerWeek: 2,
  competitorDomains: [],
};
