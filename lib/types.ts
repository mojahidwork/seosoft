export type AnalysisMode = "demo" | "serp" | "live";

export type AnalysisInput = {
  projectName: string;
  topic: string;
  domain?: string;
  country: string;
  language: string;
  businessType: string;
  audience: string;
  goal: string;
  articlesPerWeek: number;
  competitorDomains?: string[];
};

export type CompetitorResult = {
  position: number;
  title: string;
  domain: string;
  url: string;
  evidence: string;
  coverageScore: number;
};

export type OutlineItem = {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  purpose: string;
  topic: string;
  entities: string[];
  source: string;
  confidence: number;
};

export type GraphNode = {
  id: string;
  label: string;
  type: "core" | "cluster" | "entity" | "intent" | "question";
  x: number;
  y: number;
  score: number;
};

export type GraphEdge = {
  source: string;
  target: string;
  label: string;
};

export type ArchitecturePage = {
  id: string;
  title: string;
  url: string;
  type: "Home" | "Pillar" | "Service" | "Article" | "Resource" | "Comparison";
  parent: string;
  intent: string;
  funnel: "Awareness" | "Consideration" | "Decision";
  priority: number;
  status: "Planned" | "Draft" | "Published";
};

export type RoadmapItem = {
  id: string;
  month: number;
  week: number;
  title: string;
  cluster: string;
  intent: string;
  funnel: "Awareness" | "Consideration" | "Decision";
  effort: "Low" | "Medium" | "High";
  priority: number;
  dependency: string;
  status: "Planned" | "Ready" | "Published";
};

export type LinkSuggestion = {
  id: string;
  source: string;
  destination: string;
  anchor: string;
  reason: string;
  placement: string;
  priority: "High" | "Medium" | "Low";
  relevance: number;
};

export type HealthMetric = {
  label: string;
  score: number;
  detail: string;
};

export type AnalysisResult = {
  id: string;
  projectId: string;
  projectName: string;
  topic: string;
  mode: AnalysisMode;
  generatedAt: string;
  country: string;
  language: string;
  summary: string;
  intent: string;
  contentType: string;
  aiOverview: "Detected" | "Not detected" | "Requires live SERP";
  title: string;
  h1: string;
  metaDescription: string;
  slug: string;
  primaryKeywords: string[];
  secondaryKeywords: string[];
  entities: string[];
  questions: string[];
  competitors: CompetitorResult[];
  outline: OutlineItem[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
  architecture: ArchitecturePage[];
  roadmap: RoadmapItem[];
  links: LinkSuggestion[];
  health: {
    overall: number;
    orphanPages: number;
    cannibalizationRisks: number;
    metrics: HealthMetric[];
    recommendations: string[];
  };
  evidence: string[];
};

export type SavedProject = {
  id: string;
  name: string;
  topic: string;
  domain: string | null;
  country: string;
  status: string;
  mode: AnalysisMode;
  createdAt: string;
  updatedAt: string;
};
