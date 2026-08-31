import Link from "next/link";
import styles from "./page.module.css";

const features = [
  {
    index: "01",
    title: "SERP Evidence Lab",
    copy: "Capture intent, ranking patterns, People Also Ask questions, competitor coverage, and content gaps for a selected market.",
    tone: "green",
  },
  {
    index: "02",
    title: "Semantic Outline",
    copy: "Generate a reasoned H1–H6 hierarchy with entities, questions, section goals, evidence, and an explanation for every recommendation.",
    tone: "blue",
  },
  {
    index: "03",
    title: "Topic Relationship Graph",
    copy: "See how the central topic, supporting clusters, entities, questions, intent, and conversion pages connect in one visual model.",
    tone: "coral",
  },
  {
    index: "04",
    title: "Six-Month Roadmap",
    copy: "Prioritize foundational, authority, commercial, and conversion content by dependency, effort, relevance, and business value.",
    tone: "lime",
  },
];

const questions = [
  ["Does Architopic guarantee rankings?", "No. It turns research into an explainable architecture and execution plan. Rankings still depend on content quality, competition, authority, technical health, and many other signals."],
  ["Can I use it without API keys?", "Yes. The planning demo generates a complete sample workflow. Add a licensed SERP key and OpenAI key to activate live evidence and semantic enrichment."],
  ["Who is the MVP designed for?", "SEO professionals, content strategists, consultants, and small agencies working on professional services, personal brands, and local businesses."],
];

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="Architopic Intelligence home">
          <span className={styles.brandMark} aria-hidden="true"><i /><i /><i /></span>
          <span>Architopic <strong>Intelligence</strong></span>
        </Link>
        <nav className={styles.nav} aria-label="Primary navigation">
          <a href="#platform">Platform</a>
          <a href="#workflow">Workflow</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className={styles.headerActions}>
          <Link className={styles.signIn} href="/dashboard">Sign in</Link>
          <Link className={styles.headerCta} href="/dashboard">Open workspace <span>↗</span></Link>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span /> Explainable semantic content intelligence</div>
          <h1>Turn search evidence into <em>topical authority.</em></h1>
          <p className={styles.heroLead}>
            Build the right pages, connect every topic, shape every article, and know exactly what to publish next.
          </p>
          <div className={styles.heroActions}>
            <Link className={styles.primaryCta} href="/dashboard">
              Build your first map <span>↗</span>
            </Link>
            <a className={styles.secondaryCta} href="#platform">
              Explore the platform <span>↓</span>
            </a>
          </div>
          <div className={styles.heroNote}>
            <span className={styles.avatarStack}><i>AI</i><i>SEO</i><i>↗</i></span>
            <p><strong>One topic in.</strong><br />A complete strategy out.</p>
          </div>
        </div>

        <div className={styles.productStage} aria-label="Architopic dashboard preview">
          <div className={styles.stageDots}><span /><span /><span /></div>
          <div className={styles.previewShell}>
            <aside className={styles.previewSide}>
              <span className={styles.previewLogo}>A</span>
              {[0, 1, 2, 3, 4, 5].map((item) => <i key={item} className={item === 2 ? styles.previewActive : ""} />)}
            </aside>
            <div className={styles.previewMain}>
              <div className={styles.previewTop}>
                <div><small>PROJECT / TOPIC GRAPH</small><strong>Pediatric Dental Marketing</strong></div>
                <span className={styles.livePill}>● Live map</span>
              </div>
              <div className={styles.previewBody}>
                <div className={styles.scoreCard}>
                  <small>Architecture health</small>
                  <strong>84<span>/100</span></strong>
                  <div><i style={{ width: "84%" }} /></div>
                  <p>Strong foundation <b>+8</b></p>
                </div>
                <div className={styles.graphCard}>
                  <span className={`${styles.graphNode} ${styles.coreNode}`}>Pediatric dental<br />marketing</span>
                  <span className={`${styles.graphNode} ${styles.nodeOne}`}>Parents</span>
                  <span className={`${styles.graphNode} ${styles.nodeTwo}`}>First visits</span>
                  <span className={`${styles.graphNode} ${styles.nodeThree}`}>Local SEO</span>
                  <span className={`${styles.graphNode} ${styles.nodeFour}`}>Anxiety care</span>
                  <i className={`${styles.graphLine} ${styles.lineOne}`} />
                  <i className={`${styles.graphLine} ${styles.lineTwo}`} />
                  <i className={`${styles.graphLine} ${styles.lineThree}`} />
                  <i className={`${styles.graphLine} ${styles.lineFour}`} />
                </div>
                <div className={styles.previewStats}>
                  <div><strong>42</strong><span>Mapped pages</span></div>
                  <div><strong>18</strong><span>Entity links</span></div>
                  <div><strong>24</strong><span>Week roadmap</span></div>
                </div>
              </div>
            </div>
          </div>
          <div className={styles.floatingCard}>
            <span>Next best page</span>
            <strong>Child&apos;s First Dental Visit</strong>
            <small><i /> 96 priority score</small>
          </div>
        </div>
      </section>

      <section className={styles.proofBar}>
        <span>ONE CONNECTED WORKSPACE FOR</span>
        <strong>SERP research</strong><i>◆</i><strong>Semantic outlines</strong><i>◆</i><strong>Topic graphs</strong><i>◆</i><strong>Content roadmaps</strong>
      </section>

      <section className={styles.platform} id="platform">
        <div className={styles.sectionIntro}>
          <p className={styles.kicker}>The platform</p>
          <h2>From a blank niche to a<br /><em>connected content system.</em></h2>
          <p>Every recommendation includes the reason, supporting signal, confidence, and next action.</p>
        </div>
        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article key={feature.index} className={`${styles.featureCard} ${styles[feature.tone]}`}>
              <span className={styles.featureIndex}>{feature.index}</span>
              <div className={styles.featureVisual} aria-hidden="true">
                {feature.index === "01" && <><i /><i /><i /><b>89</b></>}
                {feature.index === "02" && <><span>H1</span><i /><span>H2</span><i /><span>H3</span></>}
                {feature.index === "03" && <><b /><b /><b /><b /><i /><i /></>}
                {feature.index === "04" && <><span>M1</span><span>M2</span><span>M3</span><span>M4</span><span>M5</span><span>M6</span></>}
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.copy}</p>
              <Link href="/dashboard">Explore workspace <span>↗</span></Link>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.workflow} id="workflow">
        <div className={styles.workflowHeading}>
          <p className={styles.kicker}>A clearer workflow</p>
          <h2>Research once.<br /><em>Plan the whole territory.</em></h2>
        </div>
        <div className={styles.workflowGrid}>
          {[
            ["01", "Define", "Add the niche, market, audience, business model, capacity, goals, and known competitors."],
            ["02", "Discover", "Analyze search intent, ranking evidence, questions, entities, attributes, and coverage gaps."],
            ["03", "Architect", "Build the website hierarchy, article briefs, relationship graph, and contextual link map."],
            ["04", "Execute", "Follow a dependency-aware six-month calendar and improve the health score as you publish."],
          ].map(([number, title, copy]) => (
            <article key={number}>
              <span>{number}</span><h3>{title}</h3><p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.quoteSection}>
        <div className={styles.quoteMark}>“</div>
        <blockquote>
          We do not just tell you what to write. We show <em>what to create, why it matters, how it connects,</em> and what to publish next.
        </blockquote>
        <div className={styles.quoteTag}>THE ARCHITOPIC PROMISE</div>
      </section>

      <section className={styles.pricing} id="pricing">
        <div className={styles.pricingCopy}>
          <p className={styles.kicker}>MVP access</p>
          <h2>Start with the complete<br /><em>strategy workspace.</em></h2>
          <p>Explore the working planning engine now. Live SERP and AI enrichment activate when server-side provider keys are connected.</p>
          <ul>
            <li><span>✓</span> Complete semantic architecture</li>
            <li><span>✓</span> Article outline and entity graph</li>
            <li><span>✓</span> Six-month topical roadmap</li>
            <li><span>✓</span> Internal links, health, and exports</li>
          </ul>
        </div>
        <div className={styles.priceCard}>
          <span className={styles.recommended}>FOUNDING WORKSPACE</span>
          <small>Interactive MVP</small>
          <strong>Free <em>to test</em></strong>
          <p>Use the planning demo and review the full product flow.</p>
          <Link href="/dashboard">Open Architopic <span>↗</span></Link>
          <small className={styles.priceNote}>No ranking guarantees. API usage costs depend on your providers.</small>
        </div>
      </section>

      <section className={styles.faq} id="faq">
        <div><p className={styles.kicker}>Questions</p><h2>Built for clarity,<br /><em>not black-box claims.</em></h2></div>
        <div className={styles.faqList}>
          {questions.map(([question, answer], index) => (
            <details key={question} open={index === 0}>
              <summary>{question}<span>+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <div>
            <Link className={styles.brand} href="/"><span className={styles.brandMark}><i /><i /><i /></span><span>Architopic <strong>Intelligence</strong></span></Link>
            <p>Turn search intelligence into topical authority.</p>
          </div>
          <Link className={styles.footerCta} href="/dashboard">Build your first map <span>↗</span></Link>
        </div>
        <div className={styles.footerBottom}><span>© 2026 Architopic Intelligence</span><span>Privacy · Terms · Responsible AI</span></div>
      </footer>
    </main>
  );
}
