"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  AnalysisInput,
  AnalysisResult,
  GraphNode,
  SavedProject,
} from "../../lib/types";
import styles from "./dashboard.module.css";

type ViewKey =
  | "overview"
  | "projects"
  | "serp"
  | "architecture"
  | "outline"
  | "graph"
  | "roadmap"
  | "links"
  | "health"
  | "exports"
  | "settings";

type Props = {
  initialAnalysis: AnalysisResult;
  displayName: string;
  email: string;
};

const navItems: Array<{ key: ViewKey; label: string; glyph: string }> = [
  { key: "overview", label: "Overview", glyph: "⌂" },
  { key: "projects", label: "Projects", glyph: "▦" },
  { key: "serp", label: "SERP Lab", glyph: "⌕" },
  { key: "architecture", label: "Site Map", glyph: "⌘" },
  { key: "outline", label: "Outline", glyph: "≡" },
  { key: "graph", label: "Topic Graph", glyph: "⌬" },
  { key: "roadmap", label: "Roadmap", glyph: "▤" },
  { key: "links", label: "Link Map", glyph: "⇄" },
  { key: "health", label: "Health", glyph: "◔" },
  { key: "exports", label: "Exports", glyph: "⇩" },
];

const viewMeta: Record<ViewKey, { eyebrow: string; title: string; copy: string }> = {
  overview: { eyebrow: "Workspace", title: "Strategy overview", copy: "Your semantic architecture, publishing priorities, and health at a glance." },
  projects: { eyebrow: "Workspace", title: "Projects", copy: "Create, reopen, and compare semantic content planning projects." },
  serp: { eyebrow: "Research", title: "SERP Evidence Lab", copy: "Analyze search intent, competitor patterns, questions, entities, and content gaps." },
  architecture: { eyebrow: "Architecture", title: "Website structure", copy: "A page-level hierarchy built around relevance, user journey, and business goals." },
  outline: { eyebrow: "Article intelligence", title: "Semantic outline", copy: "A complete, explainable heading structure with entities and section direction." },
  graph: { eyebrow: "Knowledge model", title: "Topic relationship graph", copy: "Explore how topics, entities, questions, intent, and pages connect." },
  roadmap: { eyebrow: "Execution", title: "Six-month roadmap", copy: "A dependency-aware publishing plan balancing authority and business outcomes." },
  links: { eyebrow: "Connections", title: "Internal link map", copy: "Contextual link recommendations with anchors, placement, and relevance scores." },
  health: { eyebrow: "Quality control", title: "Semantic architecture health", copy: "Coverage, cannibalization, orphan pages, links, intent, and conversion paths." },
  exports: { eyebrow: "Handoff", title: "Export center", copy: "Give writers, developers, and clients the right planning format." },
  settings: { eyebrow: "Workspace", title: "Settings & integrations", copy: "Manage project defaults, analysis providers, and workspace preferences." },
};

const defaultForm: AnalysisInput = {
  projectName: "",
  topic: "",
  domain: "",
  country: "United States",
  language: "English",
  businessType: "Professional service",
  audience: "Prospective customers",
  goal: "Topical authority and qualified leads",
  articlesPerWeek: 2,
  competitorDomains: [],
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));

const shortLabel = (value: string, length = 22) =>
  value.length > length ? `${value.slice(0, length - 1)}…` : value;

function ModePill({ mode }: { mode: AnalysisResult["mode"] }) {
  const labels = { demo: "Planning demo", serp: "Live SERP", live: "Live AI + SERP" };
  return <span className={`${styles.modePill} ${styles[`mode_${mode}`]}`}><i />{labels[mode]}</span>;
}

function ScoreBar({ score, tone = "green" }: { score: number; tone?: "green" | "blue" | "coral" }) {
  return <div className={styles.scoreBar}><i className={styles[tone]} style={{ width: `${score}%` }} /></div>;
}

function EmptyState({ title, copy }: { title: string; copy: string }) {
  return <div className={styles.emptyState}><span>◇</span><strong>{title}</strong><p>{copy}</p></div>;
}

export default function DashboardClient({ initialAnalysis, displayName, email }: Props) {
  const [activeView, setActiveView] = useState<ViewKey>(() => {
    if (typeof window === "undefined") return "overview";
    const current = new URLSearchParams(window.location.search).get("view") as ViewKey | null;
    return current && viewMeta[current] ? current : "overview";
  });
  const [analysis, setAnalysis] = useState(initialAnalysis);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [form, setForm] = useState<AnalysisInput>(defaultForm);
  const [quickTopic, setQuickTopic] = useState(initialAnalysis.topic);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isOpeningProject, setIsOpeningProject] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [roadmapMonth, setRoadmapMonth] = useState(1);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(
    initialAnalysis.graph.nodes[0] ?? null,
  );

  const navigate = useCallback((view: ViewKey) => {
    setActiveView(view);
    setMobileNav(false);
    const url = new URL(window.location.href);
    url.searchParams.set("view", view);
    window.history.pushState({ view }, "", url);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const value = new URLSearchParams(window.location.search).get("view") as ViewKey | null;
      setActiveView(value && viewMeta[value] ? value : "overview");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/projects")
      .then((response) => response.json())
      .then((payload: { projects?: SavedProject[]; latest?: AnalysisResult | null }) => {
        if (cancelled) return;
        if (payload.projects) setProjects(payload.projects);
        if (payload.latest) {
          setAnalysis(payload.latest);
          setQuickTopic(payload.latest.topic);
          setSelectedNode(payload.latest.graph.nodes[0] ?? null);
        }
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const runAnalysis = async (input: AnalysisInput) => {
    setIsAnalyzing(true);
    setError("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload = (await response.json()) as { result?: AnalysisResult; error?: string; persisted?: boolean };
      if (!response.ok || !payload.result) throw new Error(payload.error || "Analysis could not be completed.");
      setAnalysis(payload.result);
      setQuickTopic(payload.result.topic);
      setSelectedNode(payload.result.graph.nodes[0] ?? null);
      setRoadmapMonth(1);
      setShowProjectForm(false);
      setToast(payload.persisted === false ? "Analysis ready. Project storage will connect after deployment." : "Analysis complete and project saved.");
      navigate("serp");
      fetch("/api/projects").then((r) => r.json()).then((p) => p.projects && setProjects(p.projects)).catch(() => undefined);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const runQuickAnalysis = () => runAnalysis({
    ...defaultForm,
    projectName: `${quickTopic} Strategy`,
    topic: quickTopic,
    country: analysis.country,
    language: analysis.language,
  });

  const openProject = async (projectId: string) => {
    if (projectId === analysis.projectId) {
      navigate("overview");
      return;
    }
    setIsOpeningProject(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}`);
      const payload = (await response.json()) as { result?: AnalysisResult; error?: string };
      if (!response.ok || !payload.result) throw new Error(payload.error || "Project could not be opened.");
      setAnalysis(payload.result);
      setQuickTopic(payload.result.topic);
      setSelectedNode(payload.result.graph.nodes[0] ?? null);
      setRoadmapMonth(1);
      setToast(`Opened ${payload.result.projectName}.`);
      navigate("overview");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Project could not be opened.");
    } finally {
      setIsOpeningProject(false);
    }
  };

  const download = (name: string, body: string, type: string) => {
    const blob = new Blob([body], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
    setToast(`${name} is ready.`);
  };

  const exportJson = () => download(`${analysis.slug}-architopic.json`, JSON.stringify(analysis, null, 2), "application/json");
  const exportCsv = () => {
    const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ["Month", "Week", "Title", "Cluster", "Intent", "Funnel", "Priority", "Effort", "Dependency"],
      ...analysis.roadmap.map((item) => [item.month, item.week, item.title, item.cluster, item.intent, item.funnel, item.priority, item.effort, item.dependency]),
    ];
    download(`${analysis.slug}-roadmap.csv`, rows.map((row) => row.map(quote).join(",")).join("\n"), "text/csv");
  };
  const exportMarkdown = () => {
    const architecture = analysis.architecture.map((page) =>
      `- **${page.title}** (${page.type}) — \`${page.url}\` — ${page.intent} — Priority ${page.priority}`,
    ).join("\n");
    const outline = analysis.outline.map((item) =>
      `${"#".repeat(Math.min(6, Math.max(1, item.level)))} ${item.title}\n\n${item.purpose}\n\nEntities: ${item.entities.join(", ")}`,
    ).join("\n\n");
    const links = analysis.links.map((link) =>
      `- ${link.source} → ${link.destination} | Anchor: **${link.anchor}** | ${link.reason}`,
    ).join("\n");
    const body = `# ${analysis.projectName}\n\nGenerated: ${analysis.generatedAt}\n\n## Strategy Summary\n\n${analysis.summary}\n\n## Recommended Website Architecture\n\n${architecture}\n\n## Semantic Article Brief\n\n${outline}\n\n## Internal Link Plan\n\n${links}\n`;
    download(`${analysis.slug}-developer-handoff.md`, body, "text/markdown");
  };

  const activeMeta = viewMeta[activeView];
  const projectRows = useMemo(() => {
    if (projects.length) return projects;
    return [{
      id: analysis.projectId,
      name: analysis.projectName,
      topic: analysis.topic,
      domain: "dentalgrowth.example",
      country: analysis.country,
      status: "sample",
      mode: analysis.mode,
      createdAt: analysis.generatedAt,
      updatedAt: analysis.generatedAt,
    }] satisfies SavedProject[];
  }, [projects, analysis]);

  return (
    <div className={styles.workspace}>
      {toast && <div className={styles.toast}><span>✓</span>{toast}</div>}
      <aside className={`${styles.sidebar} ${mobileNav ? styles.sidebarOpen : ""}`}>
        <div className={styles.sideTop}>
          <Link className={styles.brand} href="/">
            <span className={styles.brandMark}><i /><i /><i /></span>
            <span>Architopic <strong>Intelligence</strong></span>
          </Link>
          <button className={styles.closeNav} onClick={() => setMobileNav(false)} aria-label="Close navigation">×</button>
        </div>
        <button className={styles.newProjectButton} onClick={() => { setShowProjectForm(true); navigate("projects"); }}>
          <span>＋</span> New project
        </button>
        <nav className={styles.sideNav} aria-label="Workspace navigation">
          <small>PLAN</small>
          {navItems.slice(0, 6).map((item) => (
            <button key={item.key} className={activeView === item.key ? styles.navActive : ""} onClick={() => navigate(item.key)}>
              <span>{item.glyph}</span>{item.label}{item.key === "health" && <i>2</i>}
            </button>
          ))}
          <small>EXECUTE</small>
          {navItems.slice(6).map((item) => (
            <button key={item.key} className={activeView === item.key ? styles.navActive : ""} onClick={() => navigate(item.key)}>
              <span>{item.glyph}</span>{item.label}{item.key === "health" && <i>2</i>}
            </button>
          ))}
        </nav>
        <div className={styles.sideFooter}>
          <button className={activeView === "settings" ? styles.navActive : ""} onClick={() => navigate("settings")}><span>⚙</span>Settings</button>
          <div className={styles.planCard}>
            <span>FOUNDING WORKSPACE</span>
            <strong>Planning mode active</strong>
            <p>Connect providers for live evidence.</p>
            <button onClick={() => navigate("settings")}>Manage integrations ↗</button>
          </div>
          <div className={styles.profile}>
            <span>{displayName.slice(0, 2).toUpperCase()}</span>
            <div><strong>{displayName}</strong><small>{email}</small></div>
            <i>•••</i>
          </div>
        </div>
      </aside>

      <section className={styles.main}>
        <header className={styles.topbar}>
          <button className={styles.menuButton} onClick={() => setMobileNav(true)} aria-label="Open navigation">☰</button>
          <button className={styles.projectPicker} onClick={() => navigate("projects")}>
            <span className={styles.projectAvatar}>DG</span>
            <span><small>ACTIVE PROJECT</small><strong>{analysis.projectName}</strong></span>
            <i>⌄</i>
          </button>
          <div className={styles.topActions}>
            <ModePill mode={analysis.mode} />
            <button className={styles.iconButton} aria-label="Search">⌕</button>
            <button className={styles.iconButton} aria-label="Notifications">♢<i /></button>
            <button className={styles.helpButton}>?</button>
          </div>
        </header>

        <main className={styles.content}>
          <div className={styles.pageHeading}>
            <div>
              <p>{activeMeta.eyebrow} <span>/</span> {analysis.topic}</p>
              <h1>{activeMeta.title}</h1>
              <small>{activeMeta.copy}</small>
            </div>
            {activeView !== "projects" && activeView !== "settings" && (
              <div className={styles.headingActions}>
                <button className={styles.ghostButton} onClick={() => navigate("exports")}>⇩ Export</button>
                <button className={styles.primaryButton} onClick={() => navigate("serp")}>Run new analysis <span>↗</span></button>
              </div>
            )}
          </div>

          {activeView === "overview" && (
            <OverviewView analysis={analysis} navigate={navigate} />
          )}

          {activeView === "projects" && (
            <ProjectsView
              rows={projectRows}
              form={form}
              setForm={setForm}
              showForm={showProjectForm}
              setShowForm={setShowProjectForm}
              runAnalysis={runAnalysis}
              isAnalyzing={isAnalyzing}
              error={error}
              openProject={openProject}
              isOpeningProject={isOpeningProject}
            />
          )}

          {activeView === "serp" && (
            <SerpView
              analysis={analysis}
              quickTopic={quickTopic}
              setQuickTopic={setQuickTopic}
              runQuickAnalysis={runQuickAnalysis}
              isAnalyzing={isAnalyzing}
              error={error}
              navigate={navigate}
            />
          )}

          {activeView === "architecture" && <ArchitectureView analysis={analysis} navigate={navigate} />}
          {activeView === "outline" && <OutlineView analysis={analysis} />}
          {activeView === "graph" && (
            <GraphView analysis={analysis} selectedNode={selectedNode} setSelectedNode={setSelectedNode} />
          )}
          {activeView === "roadmap" && (
            <RoadmapView analysis={analysis} month={roadmapMonth} setMonth={setRoadmapMonth} />
          )}
          {activeView === "links" && <LinksView analysis={analysis} />}
          {activeView === "health" && <HealthView analysis={analysis} navigate={navigate} />}
          {activeView === "exports" && <ExportsView analysis={analysis} exportJson={exportJson} exportCsv={exportCsv} exportMarkdown={exportMarkdown} />}
          {activeView === "settings" && <SettingsView analysis={analysis} />}
        </main>
      </section>
    </div>
  );
}

function OverviewView({ analysis, navigate }: { analysis: AnalysisResult; navigate: (view: ViewKey) => void }) {
  const ready = analysis.roadmap.filter((item) => item.status === "Ready").slice(0, 4);
  return (
    <div className={styles.viewStack}>
      <section className={styles.welcomeStrip}>
        <div><span>SEMANTIC STRATEGY READY</span><h2>{analysis.summary}</h2></div>
        <button onClick={() => navigate("roadmap")}>View publishing plan <span>↗</span></button>
      </section>

      <section className={styles.metricsGrid}>
        <article className={styles.healthMetricCard} onClick={() => navigate("health")}>
          <div className={styles.metricHead}><span>Architecture health</span><i>↗</i></div>
          <div className={styles.healthScore}><strong>{analysis.health.overall}</strong><small>/100</small><span>Strong</span></div>
          <ScoreBar score={analysis.health.overall} />
          <p><b>+8 potential</b> after priority fixes</p>
        </article>
        <article>
          <div className={styles.metricHead}><span>Mapped pages</span><i>⌘</i></div>
          <strong className={styles.bigMetric}>{analysis.architecture.length}</strong>
          <p><b>{analysis.architecture.filter((p) => p.type === "Pillar").length} pillars</b> · {analysis.architecture.filter((p) => p.type === "Article").length} supporting pages</p>
          <button onClick={() => navigate("architecture")}>Open site map →</button>
        </article>
        <article>
          <div className={styles.metricHead}><span>Roadmap progress</span><i>▤</i></div>
          <strong className={styles.bigMetric}>24<small> weeks</small></strong>
          <p><b>{ready.length} briefs ready</b> for production</p>
          <button onClick={() => navigate("roadmap")}>Open roadmap →</button>
        </article>
        <article>
          <div className={styles.metricHead}><span>Link opportunities</span><i>⇄</i></div>
          <strong className={styles.bigMetric}>{analysis.links.length}</strong>
          <p><b>{analysis.links.filter((link) => link.priority === "High").length} high priority</b> contextual links</p>
          <button onClick={() => navigate("links")}>Open link map →</button>
        </article>
      </section>

      <section className={styles.overviewGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>TOPIC TERRITORY</span><h3>Semantic relationship map</h3></div><button onClick={() => navigate("graph")}>Explore graph ↗</button></div>
          <MiniGraph analysis={analysis} />
          <div className={styles.graphLegend}><span><i className={styles.coreDot} />Core topic</span><span><i className={styles.clusterDot} />Cluster</span><span><i className={styles.entityDot} />Entity</span><span><i className={styles.intentDot} />Intent</span></div>
        </article>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>NEXT TO PUBLISH</span><h3>Priority content</h3></div><button onClick={() => navigate("roadmap")}>View all</button></div>
          <div className={styles.priorityList}>
            {analysis.roadmap.slice(0, 5).map((item, index) => (
              <div key={item.id}>
                <span className={styles.priorityNumber}>0{index + 1}</span>
                <div><strong>{item.title}</strong><small>{item.cluster} · {item.intent}</small></div>
                <b>{item.priority}</b>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className={styles.overviewGridBottom}>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>SEARCH INTELLIGENCE</span><h3>Evidence snapshot</h3></div><ModePill mode={analysis.mode} /></div>
          <div className={styles.evidenceCards}>
            <div><span>Primary intent</span><strong>{analysis.intent}</strong></div>
            <div><span>Content type</span><strong>{analysis.contentType}</strong></div>
            <div><span>AI Overview</span><strong>{analysis.aiOverview}</strong></div>
          </div>
          <div className={styles.chipRow}>{analysis.primaryKeywords.slice(0, 4).map((item) => <span key={item}>{item}</span>)}</div>
        </article>
        <article className={`${styles.panel} ${styles.alertPanel}`}>
          <div className={styles.panelHead}><div><span>ATTENTION NEEDED</span><h3>{analysis.health.cannibalizationRisks + analysis.health.orphanPages} architecture warnings</h3></div><span className={styles.alertCount}>2</span></div>
          <div className={styles.alertRow}><span>!</span><div><strong>Intent overlap</strong><small>Strategy and best-practices pages need sharper boundaries.</small></div></div>
          <div className={styles.alertRow}><span>↗</span><div><strong>Conversion proof</strong><small>Add first-hand evidence to two decision-stage pages.</small></div></div>
          <button onClick={() => navigate("health")}>Review health report →</button>
        </article>
      </section>
    </div>
  );
}

function MiniGraph({ analysis }: { analysis: AnalysisResult }) {
  const nodes = analysis.graph.nodes.slice(0, 9);
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  return (
    <div className={styles.miniGraph}>
      <svg viewBox="0 0 760 430" role="img" aria-label={`Semantic relationship map for ${analysis.topic}`}>
        <g className={styles.graphEdges}>
          {analysis.graph.edges.filter((edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target)).map((edge, index) => {
            const source = nodeMap.get(edge.source)!;
            const target = nodeMap.get(edge.target)!;
            return <line key={`${edge.source}-${edge.target}-${index}`} x1={source.x} y1={source.y} x2={target.x} y2={target.y} />;
          })}
        </g>
        {nodes.map((node) => (
          <g key={node.id} className={`${styles.svgNode} ${styles[`svg_${node.type}`]}`}>
            <circle cx={node.x} cy={node.y} r={node.type === "core" ? 48 : node.type === "cluster" ? 34 : 25} />
            <text x={node.x} y={node.y + 4} textAnchor="middle">{shortLabel(node.label, node.type === "core" ? 18 : 12)}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function ProjectsView({
  rows, form, setForm, showForm, setShowForm, runAnalysis, isAnalyzing, error, openProject, isOpeningProject,
}: {
  rows: SavedProject[];
  form: AnalysisInput;
  setForm: (form: AnalysisInput) => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
  runAnalysis: (form: AnalysisInput) => Promise<void>;
  isAnalyzing: boolean;
  error: string;
  openProject: (projectId: string) => void;
  isOpeningProject: boolean;
}) {
  const [query, setQuery] = useState("");
  const filteredRows = rows.filter((project) =>
    [project.name, project.topic, project.domain || "", project.country]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  if (showForm) {
    return (
      <section className={styles.formLayout}>
        <form className={styles.projectForm} onSubmit={(event) => { event.preventDefault(); runAnalysis(form); }}>
          <div className={styles.formHead}><div><span>NEW PROJECT</span><h2>Define the territory</h2><p>Give Architopic the context it needs to create a useful architecture.</p></div><button type="button" onClick={() => setShowForm(false)}>×</button></div>
          <div className={styles.formGrid}>
            <label><span>Project name</span><input required value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} placeholder="e.g. Northstar Dental Growth" /></label>
            <label><span>Main topic or niche</span><input required value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Pediatric Dental Marketing" /></label>
            <label><span>Website domain <small>Optional</small></span><input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="example.com" /></label>
            <label><span>Target country</span><select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>Bangladesh</option></select></label>
            <label><span>Language</span><select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}><option>English</option><option>Bengali</option><option>Spanish</option><option>French</option></select></label>
            <label><span>Business type</span><select value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}><option>Professional service</option><option>Local business</option><option>Personal brand</option><option>SaaS</option><option>Ecommerce</option></select></label>
            <label className={styles.formWide}><span>Target audience</span><input value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} placeholder="Who should find and act on this content?" /></label>
            <label><span>Primary goal</span><select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}><option>Topical authority and qualified leads</option><option>Organic traffic</option><option>Service enquiries</option><option>Product sales</option><option>Brand authority</option></select></label>
            <label><span>Articles per week</span><select value={form.articlesPerWeek} onChange={(e) => setForm({ ...form, articlesPerWeek: Number(e.target.value) })}><option value={1}>1 article</option><option value={2}>2 articles</option><option value={3}>3 articles</option><option value={5}>5 articles</option></select></label>
          </div>
          {error && <p className={styles.formError}>{error}</p>}
          <div className={styles.formActions}><button type="button" className={styles.ghostButton} onClick={() => setShowForm(false)}>Cancel</button><button className={styles.primaryButton} disabled={isAnalyzing}>{isAnalyzing ? <><i className={styles.spinner} /> Building architecture…</> : <>Build architecture <span>↗</span></>}</button></div>
        </form>
        <aside className={styles.formAside}>
          <span>WHAT YOU WILL GET</span>
          <div><b>01</b><strong>SERP evidence</strong><p>Intent, competitors, questions, entities, and gaps.</p></div>
          <div><b>02</b><strong>Connected structure</strong><p>Pages, hierarchy, topical graph, and internal links.</p></div>
          <div><b>03</b><strong>Execution roadmap</strong><p>Six months of prioritized content with dependencies.</p></div>
          <small>Live data activates when provider keys are connected in the hosted environment.</small>
        </aside>
      </section>
    );
  }
  return (
    <div className={styles.viewStack}>
      <div className={styles.tableToolbar}>
        <div className={styles.tableSearch}>⌕ <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" aria-label="Search projects" /></div>
        <div><button className={styles.primaryButton} onClick={() => setShowForm(true)}>＋ New project</button></div>
      </div>
      <section className={styles.dataTable}>
        <div className={`${styles.tableRow} ${styles.tableHeader}`}><span>Project</span><span>Primary topic</span><span>Market</span><span>Mode</span><span>Updated</span><span /></div>
        {filteredRows.map((project) => (
          <button className={styles.tableRow} key={project.id} onClick={() => openProject(project.id)} disabled={isOpeningProject}>
            <span className={styles.projectCell}><i>{project.name.slice(0, 2).toUpperCase()}</i><b>{project.name}<small>{project.domain || "New website"}</small></b></span>
            <span>{project.topic}</span><span>{project.country}</span><span><em className={`${styles.tableMode} ${styles[`tableMode_${project.mode}`]}`}>{project.mode}</em></span><span>{formatDate(project.updatedAt)}</span><span>↗</span>
          </button>
        ))}
        {!filteredRows.length && <EmptyState title="No matching projects" copy="Try another search term or create a new project." />}
      </section>
      <section className={styles.projectSummaryCards}>
        <article><span>ACTIVE PROJECTS</span><strong>{rows.length}</strong><small>Across {new Set(rows.map((row) => row.country)).size} market</small></article>
        <article><span>CONTENT PAGES</span><strong>{rows.length * 12}</strong><small>Mapped across all projects</small></article>
        <article><span>ANALYSIS MODE</span><strong>Hybrid</strong><small>Demo fallback + live providers</small></article>
      </section>
    </div>
  );
}

function SerpView({ analysis, quickTopic, setQuickTopic, runQuickAnalysis, isAnalyzing, error, navigate }: {
  analysis: AnalysisResult; quickTopic: string; setQuickTopic: (value: string) => void; runQuickAnalysis: () => void; isAnalyzing: boolean; error: string; navigate: (view: ViewKey) => void;
}) {
  return (
    <div className={styles.viewStack}>
      <section className={styles.searchLab}>
        <div><span className={styles.labIcon}>⌕</span><label><small>ANALYZE A TOPIC OR KEYWORD</small><input value={quickTopic} onChange={(e) => setQuickTopic(e.target.value)} onKeyDown={(e) => e.key === "Enter" && runQuickAnalysis()} placeholder="Enter a topic, product, or service" /></label></div>
        <div className={styles.searchOptions}><span>{analysis.country}</span><span>{analysis.language}</span><button onClick={runQuickAnalysis} disabled={isAnalyzing}>{isAnalyzing ? <><i className={styles.spinner} /> Analyzing</> : <>Analyze SERP <b>↗</b></>}</button></div>
      </section>
      {error && <p className={styles.formError}>{error}</p>}
      <section className={styles.serpSummary}>
        <article><span>DOMINANT INTENT</span><strong>{analysis.intent}</strong><small>Based on query language and result patterns</small></article>
        <article><span>CONTENT FORMAT</span><strong>{analysis.contentType}</strong><small>Recommended dominant page experience</small></article>
        <article><span>AI OVERVIEW</span><strong>{analysis.aiOverview}</strong><small>Never treated as a ranking guarantee</small></article>
        <article><span>EVIDENCE MODE</span><ModePill mode={analysis.mode} /><small>Generated {formatDate(analysis.generatedAt)}</small></article>
      </section>
      <section className={styles.serpGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>RANKING EVIDENCE</span><h3>Top result patterns</h3></div><small>{analysis.competitors.length} results</small></div>
          <div className={styles.competitorList}>
            {analysis.competitors.slice(0, 7).map((item) => (
              <div key={`${item.position}-${item.domain}`}>
                <span className={styles.position}>{item.position}</span>
                <div><strong>{item.title}</strong><small>{item.domain}</small><p>{item.evidence}</p></div>
                <span className={styles.coverageScore}>{item.coverageScore}<small>coverage</small></span>
              </div>
            ))}
          </div>
        </article>
        <div className={styles.serpSide}>
          <article className={styles.panel}>
            <div className={styles.panelHead}><div><span>QUERY FAN-OUT</span><h3>Questions to answer</h3></div></div>
            <div className={styles.questionList}>{analysis.questions.slice(0, 7).map((question, index) => <div key={question}><span>0{index + 1}</span><p>{question}</p></div>)}</div>
          </article>
          <article className={styles.panel}>
            <div className={styles.panelHead}><div><span>ENTITY COVERAGE</span><h3>Important concepts</h3></div><button onClick={() => navigate("graph")}>Map ↗</button></div>
            <div className={styles.entityCloud}>{analysis.entities.map((entity, index) => <span key={entity} className={index < 3 ? styles.entityPrimary : ""}>{entity}</span>)}</div>
          </article>
        </div>
      </section>
      <section className={styles.evidenceNote}><span>i</span><div><strong>Evidence transparency</strong><p>{analysis.evidence.join(" ")}</p></div><button onClick={() => navigate("settings")}>Configure providers →</button></section>
    </div>
  );
}

function ArchitectureView({ analysis, navigate }: { analysis: AnalysisResult; navigate: (view: ViewKey) => void }) {
  return (
    <div className={styles.viewStack}>
      <section className={styles.architectureStats}>
        <div><strong>{analysis.architecture.length}</strong><span>Total pages</span></div><div><strong>{analysis.architecture.filter((p) => p.type === "Pillar").length}</strong><span>Pillar pages</span></div><div><strong>{analysis.architecture.filter((p) => p.funnel === "Decision").length}</strong><span>Decision pages</span></div><div><strong>2.4</strong><span>Average depth</span></div><div><strong>0</strong><span>Orphan pages</span></div>
      </section>
      <section className={styles.architectureLayout}>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>PAGE HIERARCHY</span><h3>Recommended architecture</h3></div><div className={styles.segmented}><button className={styles.segmentActive}>Tree</button><button>Table</button></div></div>
          <div className={styles.siteTree}>
            {analysis.architecture.map((page, index) => (
              <div key={page.id} style={{ marginLeft: `${Math.min(3, page.parent === "Root" ? 0 : page.parent === "Home" ? 22 : 44)}px` }}>
                <span className={`${styles.pageTypeIcon} ${styles[`page_${page.type.toLowerCase()}`]}`}>{page.type.slice(0, 1)}</span>
                <div><strong>{page.title}</strong><small>{page.url}</small></div>
                <span className={styles.intentTag}>{page.intent}</span><b>{page.priority}</b><button aria-label={`Open ${page.title}`}>•••</button>
                {index < analysis.architecture.length - 1 && <i />}
              </div>
            ))}
          </div>
        </article>
        <aside className={styles.architectureSide}>
          <article className={styles.panel}>
            <div className={styles.panelHead}><div><span>STRUCTURE LOGIC</span><h3>Why this architecture?</h3></div></div>
            <p className={styles.logicCopy}>The structure moves readers from definitions to strategy, execution, proof, and a clear commercial decision path.</p>
            {[
              ["Central entity", "One hub consolidates the broad intent."],
              ["Intent separation", "Strategy, tools, and cost serve distinct decisions."],
              ["Contextual depth", "Supporting resources reinforce each pillar."],
              ["Conversion path", "Decision pages lead naturally to services."],
            ].map(([title, copy], index) => <div className={styles.logicRow} key={title}><span>0{index + 1}</span><div><strong>{title}</strong><small>{copy}</small></div></div>)}
          </article>
          <article className={`${styles.panel} ${styles.impactCard}`}><span>IMPACT SIMULATOR</span><h3>Test a structural change</h3><p>See which pages, links, and clusters would be affected before moving or deleting a page.</p><button onClick={() => navigate("graph")}>Open graph simulator ↗</button></article>
        </aside>
      </section>
    </div>
  );
}

function OutlineView({ analysis }: { analysis: AnalysisResult }) {
  const [expanded, setExpanded] = useState<string | null>(analysis.outline[1]?.id ?? null);
  return (
    <div className={styles.viewStack}>
      <section className={styles.briefHeader}>
        <div><span>RECOMMENDED TITLE</span><h2>{analysis.title}</h2><p><b>H1:</b> {analysis.h1}</p></div>
        <div><span>BRIEF CONFIDENCE</span><strong>91<small>/100</small></strong><ScoreBar score={91} /></div>
      </section>
      <section className={styles.metaGrid}>
        <article><span>URL SLUG</span><strong>/{analysis.slug}/</strong><button onClick={() => navigator.clipboard?.writeText(analysis.slug)}>Copy</button></article>
        <article><span>META DESCRIPTION · {analysis.metaDescription.length} CHARS</span><p>{analysis.metaDescription}</p></article>
        <article><span>PRIMARY INTENT</span><strong>{analysis.intent}</strong></article>
      </section>
      <section className={styles.outlineLayout}>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>HEADING HIERARCHY</span><h3>Article structure</h3></div><span className={styles.outlineCount}>{analysis.outline.length} sections</span></div>
          <div className={styles.outlineTree}>
            {analysis.outline.map((item) => (
              <div key={item.id} className={`${styles.outlineItem} ${expanded === item.id ? styles.outlineExpanded : ""}`} style={{ marginLeft: `${Math.max(0, item.level - 1) * 22}px` }}>
                <button className={styles.outlineMain} onClick={() => setExpanded(expanded === item.id ? null : item.id)}>
                  <span className={styles.headingLevel}>H{item.level}</span><div><strong>{item.title}</strong><small>{item.topic} · {item.entities.slice(0, 2).join(" · ")}</small></div><b>{item.confidence}</b><i>{expanded === item.id ? "−" : "+"}</i>
                </button>
                {expanded === item.id && <div className={styles.outlineWhy}><span>WHY THIS HEADING?</span><p>{item.purpose}</p><div><em>{item.source}</em>{item.entities.map((entity) => <small key={entity}>{entity}</small>)}</div></div>}
              </div>
            ))}
          </div>
        </article>
        <aside className={styles.outlineSide}>
          <article className={styles.panel}><div className={styles.panelHead}><div><span>KEYWORD SET</span><h3>Primary queries</h3></div></div><div className={styles.keywordList}>{analysis.primaryKeywords.map((keyword, index) => <div key={keyword}><span>{keyword}</span><b>{index === 0 ? "Primary" : "Supporting"}</b></div>)}</div></article>
          <article className={styles.panel}><div className={styles.panelHead}><div><span>ORIGINAL VALUE</span><h3>What the writer should add</h3></div></div><ul className={styles.checkList}><li>First-hand process or experience</li><li>One real example with an outcome</li><li>Expert quote or named methodology</li><li>Current, attributable supporting evidence</li></ul></article>
          <article className={styles.panel}><div className={styles.panelHead}><div><span>AI ANSWER OPPORTUNITY</span><h3>Answer pattern</h3></div></div><p className={styles.logicCopy}>Open with a direct 40–60 word answer, then support it with a definition, process, comparison, evidence, and clear limitations.</p></article>
        </aside>
      </section>
    </div>
  );
}

function GraphView({ analysis, selectedNode, setSelectedNode }: { analysis: AnalysisResult; selectedNode: GraphNode | null; setSelectedNode: (node: GraphNode) => void }) {
  const nodeMap = new Map(analysis.graph.nodes.map((node) => [node.id, node]));
  return (
    <div className={styles.viewStack}>
      <section className={styles.graphToolbar}><div className={styles.segmented}><button>Outline tree</button><button className={styles.segmentActive}>Topic graph</button><button>Entity graph</button></div><div><button>−</button><span>100%</span><button>＋</button><button>Fit</button></div></section>
      <section className={styles.graphWorkspace}>
        <div className={styles.fullGraph}>
          <svg viewBox="0 0 760 430" role="img" aria-label={`Interactive topic graph for ${analysis.topic}`}>
            <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" /></marker></defs>
            {analysis.graph.edges.map((edge, index) => {
              const source = nodeMap.get(edge.source); const target = nodeMap.get(edge.target); if (!source || !target) return null;
              const mx = (source.x + target.x) / 2; const my = (source.y + target.y) / 2;
              return <g className={styles.fullEdge} key={`${edge.source}-${edge.target}-${index}`}><line x1={source.x} y1={source.y} x2={target.x} y2={target.y} markerEnd="url(#arrow)" /><text x={mx} y={my - 5} textAnchor="middle">{edge.label}</text></g>;
            })}
            {analysis.graph.nodes.map((node) => (
              <g key={node.id} role="button" tabIndex={0} aria-label={`${node.type}: ${node.label}`} onClick={() => setSelectedNode(node)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelectedNode(node)} className={`${styles.fullNode} ${styles[`full_${node.type}`]} ${selectedNode?.id === node.id ? styles.nodeSelected : ""}`}>
                <circle cx={node.x} cy={node.y} r={node.type === "core" ? 51 : node.type === "cluster" ? 38 : 29} />
                <text x={node.x} y={node.y + 3} textAnchor="middle">{shortLabel(node.label, node.type === "core" ? 18 : 12)}</text>
                <text className={styles.nodeScore} x={node.x} y={node.y + (node.type === "core" ? 22 : 18)} textAnchor="middle">{node.score}</text>
              </g>
            ))}
          </svg>
          <div className={styles.graphLegend}><span><i className={styles.coreDot} />Core topic</span><span><i className={styles.clusterDot} />Cluster</span><span><i className={styles.entityDot} />Entity</span><span><i className={styles.intentDot} />Intent</span><span><i className={styles.questionDot} />Question</span></div>
        </div>
        <aside className={styles.nodeInspector}>
          {selectedNode ? <><div className={styles.inspectorHead}><span className={styles[`inspector_${selectedNode.type}`]}>{selectedNode.type.slice(0, 1).toUpperCase()}</span><div><small>{selectedNode.type.toUpperCase()}</small><h3>{selectedNode.label}</h3></div><button aria-label="Close inspector">×</button></div><div className={styles.inspectorScore}><span>Importance score</span><strong>{selectedNode.score}</strong><ScoreBar score={selectedNode.score} /></div><div className={styles.inspectorSection}><span>WHY IT IS INCLUDED</span><p>This node supports the central search journey and connects a distinct informational or decision need to the main topic.</p></div><div className={styles.inspectorSection}><span>RELATIONSHIPS</span>{analysis.graph.edges.filter((edge) => edge.source === selectedNode.id || edge.target === selectedNode.id).map((edge, index) => <div className={styles.relationRow} key={index}><i />{edge.label}<b>→</b></div>)}</div><div className={styles.inspectorSection}><span>RECOMMENDED ACTION</span><p>{selectedNode.type === "core" ? "Keep this entity visible across the hub, title, introduction, and related navigation." : "Cover this relationship explicitly and link it to the most relevant parent page."}</p></div></> : <EmptyState title="Select a node" copy="Click any node to inspect its role and relationships." />}
        </aside>
      </section>
    </div>
  );
}

function RoadmapView({ analysis, month, setMonth }: { analysis: AnalysisResult; month: number; setMonth: (month: number) => void }) {
  const items = analysis.roadmap.filter((item) => item.month === month);
  return (
    <div className={styles.viewStack}>
      <section className={styles.roadmapSummary}><div><span>24</span><small>Weeks planned</small></div><div><span>{analysis.roadmap.length}</span><small>Total content pieces</small></div><div><span>{analysis.roadmap.filter((i) => i.funnel === "Decision").length}</span><small>Decision-stage pages</small></div><div><span>{analysis.roadmap.filter((i) => i.status === "Ready").length}</span><small>Ready to brief</small></div></section>
      <section className={styles.monthTabs}>{[1,2,3,4,5,6].map((item) => <button key={item} onClick={() => setMonth(item)} className={month === item ? styles.monthActive : ""}><span>MONTH {item}</span><strong>{["Foundation","First cluster","Problem solving","Commercial","Authority","Refresh"][item - 1]}</strong><small>{analysis.roadmap.filter((entry) => entry.month === item).length} pieces</small></button>)}</section>
      <section className={styles.roadmapLayout}>
        <article className={styles.panel}>
          <div className={styles.panelHead}><div><span>MONTH {month} · WEEKS {(month - 1) * 4 + 1}–{month * 4}</span><h3>{["Build the core foundation","Complete the first cluster","Resolve important problems","Capture commercial intent","Add proof and authority","Refresh and consolidate"][month - 1]}</h3></div><span className={styles.outlineCount}>{items.length} briefs</span></div>
          <div className={styles.roadmapList}>{items.map((item) => <div key={item.id}><span className={styles.weekBadge}>W{item.week}</span><div className={styles.roadmapTitle}><strong>{item.title}</strong><small>{item.cluster} · Depends on: {shortLabel(item.dependency, 34)}</small></div><span className={`${styles.funnelTag} ${styles[`funnel_${item.funnel.toLowerCase()}`]}`}>{item.funnel}</span><span className={styles.effortTag}>{item.effort}</span><b>{item.priority}</b><button>•••</button></div>)}</div>
        </article>
        <aside className={styles.roadmapSide}>
          <article className={styles.panel}><div className={styles.panelHead}><div><span>MONTHLY MIX</span><h3>Intent balance</h3></div></div><div className={styles.donutRow}><div className={styles.donut}><span>4<small>pieces</small></span></div><div><span><i className={styles.awarenessDot} />Awareness <b>50%</b></span><span><i className={styles.considerationDot} />Consideration <b>25%</b></span><span><i className={styles.decisionDot} />Decision <b>25%</b></span></div></div></article>
          <article className={styles.panel}><div className={styles.panelHead}><div><span>DEPENDENCY LOGIC</span><h3>Why this order?</h3></div></div><p className={styles.logicCopy}>Parent pages publish before supporting content so every new page enters a connected structure with a clear internal link destination.</p><div className={styles.dependencyFlow}><span>Hub</span><i>→</i><span>Pillar</span><i>→</i><span>Support</span><i>→</i><span>Decision</span></div></article>
        </aside>
      </section>
    </div>
  );
}

function LinksView({ analysis }: { analysis: AnalysisResult }) {
  return (
    <div className={styles.viewStack}>
      <section className={styles.linkStats}><article><strong>{analysis.links.length}</strong><span>Recommended links</span></article><article><strong>{analysis.links.filter((l) => l.priority === "High").length}</strong><span>High priority</span></article><article><strong>0</strong><span>Orphan pages</span></article><article><strong>3.2</strong><span>Avg. contextual links</span></article></section>
      <section className={styles.panel}>
        <div className={styles.panelHead}><div><span>CONTEXTUAL RECOMMENDATIONS</span><h3>Internal linking opportunities</h3></div><div className={styles.segmented}><button className={styles.segmentActive}>All</button><button>High priority</button><button>Unresolved</button></div></div>
        <div className={styles.linkTable}><div className={styles.linkTableHead}><span>Source page</span><span>Destination page</span><span>Suggested anchor</span><span>Placement & reason</span><span>Score</span></div>{analysis.links.map((link) => <div className={styles.linkTableRow} key={link.id}><div><i>S</i><strong>{link.source}</strong></div><div><i>D</i><strong>{link.destination}</strong></div><span className={styles.anchorChip}>{link.anchor}</span><div><strong>{link.placement}</strong><small>{link.reason}</small></div><b>{link.relevance}<small>{link.priority}</small></b></div>)}</div>
      </section>
    </div>
  );
}

function HealthView({ analysis, navigate }: { analysis: AnalysisResult; navigate: (view: ViewKey) => void }) {
  return (
    <div className={styles.viewStack}>
      <section className={styles.healthHero}>
        <div className={styles.healthRing} style={{ background: `conic-gradient(#36d99a ${analysis.health.overall * 3.6}deg, #dfe8e1 0deg)` }}><div><strong>{analysis.health.overall}</strong><small>/100</small><span>STRONG</span></div></div>
        <div><span>SEMANTIC ARCHITECTURE HEALTH</span><h2>Your foundation is strong, with a few high-impact improvements available.</h2><p>Complete the priority actions below to improve intent separation, proof, and conversion coverage.</p></div>
        <button onClick={() => navigate("roadmap")}>View priority plan <span>↗</span></button>
      </section>
      <section className={styles.healthMetrics}>{analysis.health.metrics.map((metric, index) => <article key={metric.label}><div><span>{metric.label}</span><strong>{metric.score}</strong></div><ScoreBar score={metric.score} tone={index === 4 ? "coral" : index === 2 ? "blue" : "green"} /><small>{metric.detail}</small></article>)}</section>
      <section className={styles.healthLayout}>
        <article className={styles.panel}><div className={styles.panelHead}><div><span>PRIORITY ACTIONS</span><h3>Recommended improvements</h3></div><span className={styles.outlineCount}>{analysis.health.recommendations.length} actions</span></div><div className={styles.recommendationList}>{analysis.health.recommendations.map((item, index) => <div key={item}><span className={index < 2 ? styles.highRisk : styles.mediumRisk}>{index < 2 ? "HIGH" : "MED"}</span><div><strong>{item}</strong><small>{["Publishing order · Architecture","Intent overlap · Cannibalization","Content value · Evidence","Internal linking · Relevance"][index]}</small></div><b>+{[3,2,2,1][index]}</b><button>Review ↗</button></div>)}</div></article>
        <aside className={styles.healthSide}><article className={styles.panel}><div className={styles.panelHead}><div><span>RISK SUMMARY</span><h3>Architecture checks</h3></div></div>{[["Orphan pages", analysis.health.orphanPages, "good"],["Cannibalization", analysis.health.cannibalizationRisks, "warn"],["Dead ends", 0, "good"],["Click depth > 3", 1, "warn"]].map(([label,value,tone]) => <div className={styles.riskRow} key={String(label)}><span>{label}</span><b className={tone === "good" ? styles.riskGood : styles.riskWarn}>{value}</b></div>)}</article><article className={`${styles.panel} ${styles.impactCard}`}><span>NO RANKING GUARANTEES</span><h3>Health measures architecture quality</h3><p>It does not predict or guarantee ranking. Search performance depends on many additional signals.</p></article></aside>
      </section>
    </div>
  );
}

function ExportsView({ analysis, exportJson, exportCsv, exportMarkdown }: { analysis: AnalysisResult; exportJson: () => void; exportCsv: () => void; exportMarkdown: () => void }) {
  const cards = [
    ["CSV", "Content roadmap", "Publishing calendar with priority, effort, intent, funnel, and dependencies.", exportCsv],
    ["JSON", "Complete project data", "Structured architecture, graph, outline, links, roadmap, health, and evidence.", exportJson],
    ["PDF", "Client-ready report", "Print a presentation-ready summary of the active workspace.", () => window.print()],
    ["MD", "Developer handoff", "URLs, hierarchy, article brief, internal links, and implementation notes.", exportMarkdown],
  ] as const;
  return (
    <div className={styles.viewStack}>
      <section className={styles.exportHero}><div><span>ACTIVE PROJECT</span><h2>{analysis.projectName}</h2><p>{analysis.architecture.length} pages · {analysis.outline.length} outline sections · {analysis.roadmap.length} roadmap items · {analysis.links.length} links</p></div><ModePill mode={analysis.mode} /></section>
      <section className={styles.exportGrid}>{cards.map(([format,title,copy,action]) => <article key={format}><span>{format}</span><h3>{title}</h3><p>{copy}</p><button onClick={action}>Export {format} <b>⇩</b></button></article>)}</section>
      <section className={styles.panel}><div className={styles.panelHead}><div><span>HANDOFF CHECKLIST</span><h3>What every export includes</h3></div></div><div className={styles.handoffGrid}>{["Project context and target market","Page titles, URLs, and hierarchy","Search intent and funnel stage","Topic and entity relationships","Writer-ready section direction","Internal anchors and placement","Priority and effort scores","Evidence mode and confidence"].map((item) => <span key={item}><i>✓</i>{item}</span>)}</div></section>
    </div>
  );
}

function SettingsView({ analysis }: { analysis: AnalysisResult }) {
  return (
    <div className={styles.settingsLayout}>
      <section className={styles.settingsMain}>
        <article className={styles.panel}><div className={styles.panelHead}><div><span>PROJECT DEFAULTS</span><h3>Analysis preferences</h3></div></div><div className={styles.settingFields}><label><span>Default country</span><select defaultValue={analysis.country}><option>{analysis.country}</option><option>United Kingdom</option><option>Canada</option><option>Bangladesh</option></select></label><label><span>Default language</span><select defaultValue={analysis.language}><option>{analysis.language}</option><option>Bengali</option><option>Spanish</option></select></label><label><span>Content capacity</span><select defaultValue="2"><option value="1">1 article per week</option><option value="2">2 articles per week</option><option value="3">3 articles per week</option></select></label><label><span>Confidence threshold</span><select defaultValue="75"><option value="65">Exploratory · 65+</option><option value="75">Balanced · 75+</option><option value="85">Strict · 85+</option></select></label></div><button className={styles.primaryButton}>Save preferences</button></article>
        <article className={styles.panel}><div className={styles.panelHead}><div><span>ANALYSIS PROVIDERS</span><h3>Server-side integrations</h3></div></div><div className={styles.integrationList}><div><span className={styles.openaiLogo}>AI</span><div><strong>OpenAI Responses API</strong><small>Structured semantic enrichment and article briefs</small></div><em className={analysis.mode === "live" ? styles.connected : styles.notConnected}>{analysis.mode === "live" ? "Connected" : "Not connected"}</em></div><div><span className={styles.serpLogo}>S</span><div><strong>Serper</strong><small>Licensed Google SERP results and questions</small></div><em className={analysis.mode !== "demo" ? styles.connected : styles.notConnected}>{analysis.mode !== "demo" ? "Connected" : "Not connected"}</em></div><div><span className={styles.gscLogo}>G</span><div><strong>Google Search Console</strong><small>Performance and indexing data · Phase 2</small></div><em className={styles.comingSoon}>Coming soon</em></div></div><p className={styles.securityNote}><span>◆</span><b>Keys stay server-side.</b> Configure OPENAI_API_KEY, OPENAI_MODEL, and SERPER_API_KEY in the hosted environment. Never place them in browser forms or source code.</p></article>
      </section>
      <aside className={styles.settingsSide}><article className={styles.panel}><div className={styles.panelHead}><div><span>WORKSPACE STATUS</span><h3>Current mode</h3></div></div><ModePill mode={analysis.mode} /><p className={styles.logicCopy}>{analysis.mode === "demo" ? "The complete planning workflow is active with clearly labelled illustrative evidence." : "Live provider evidence is active for new analyses."}</p></article><article className={styles.panel}><div className={styles.panelHead}><div><span>PRODUCT SCOPE</span><h3>MVP capabilities</h3></div></div><ul className={styles.checkList}><li>SERP and intent analysis</li><li>Semantic article outline</li><li>Website architecture</li><li>Topic relationship graph</li><li>Six-month roadmap</li><li>Internal linking and health</li><li>CSV and JSON exports</li></ul></article><article className={`${styles.panel} ${styles.impactCard}`}><span>RESPONSIBLE SEO</span><h3>Evidence over promises</h3><p>Recommendations explain their basis and confidence. The product never guarantees Google or AI-search rankings.</p></article></aside>
    </div>
  );
}
