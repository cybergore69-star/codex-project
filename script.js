if (!window.INSIGHTS || !Array.isArray(window.INSIGHTS)) {
  console.error("INSIGHTS missing");
}
const INSIGHTS = window.INSIGHTS || [];
const featuredTags = document.getElementById("featured-tags");
const featuredTitle = document.getElementById("featured-title");
const featuredExcerpt = document.getElementById("featured-excerpt");
const featuredDate = document.getElementById("featured-date");
const featuredBody = document.getElementById("featured-body");
const featuredImage = document.getElementById("featured-image");
const featuredCta = document.getElementById("featured-cta");
const featuredShare = document.getElementById("featured-share");
const cusdisThread = document.getElementById("cusdis_thread");
const commentsWrap = document.getElementById("comments-wrap");
const insightList = document.getElementById("insight-list");
const categoryFilters = document.getElementById("category-filters");
const filterStatus = document.getElementById("filter-status");
const nextSection = document.getElementById("reading-next");
const nextList = document.getElementById("reading-next-list");
const bodyInsightId = document.body.dataset.insightId || null;
const pageAssetPrefix = bodyInsightId ? "../" : "";
let currentInsightId = null;
let currentInsight = null;
const toPageAssetPath = (assetPath) => {
  if (!assetPath) return "";
  if (assetPath.startsWith("http://") || assetPath.startsWith("https://") || assetPath.startsWith("/")) {
    return assetPath;
  }
  return `${pageAssetPrefix}${assetPath}`;
};
const toAbsoluteAssetUrl = (assetPath) => {
  const relativePath = assetPath || "assets/default.jpg";
  const normalized = relativePath.replace(/^\.\//, "").replace(/^\//, "");
  return `${window.location.origin}/${normalized}`;
};
const formatPublishedDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ms-MY", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
};

const parseMarkdown = (text) => {
  if (!text) return "";
  if (text.startsWith('<blockquote class="pull-quote">')) return text;
  if (text.startsWith("### ")) {
    return `<h3>${text.slice(4)}</h3>`;
  }
  if (text.startsWith("## ")) {
    return `<h2>${text.slice(3)}</h2>`;
  }
  const strongText = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return `<p>${strongText}</p>`;
};

const slugify = (text) => {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

const safeText = (text) => (text ? text.toString().trim() : "");

const setMeta = (attr, key, value) => {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
};

const updateSEO = (insight) => {
  const site = window.SITE || {};
  const siteName = site.name || "Rebel Insight";
  const siteUrl = site.url || window.location.origin;
  const defaultDescription = site.defaultDescription || "";
  const title = insight && insight.title ? `${insight.title} — ${siteName}` : siteName;
  const description = insight && insight.excerpt ? safeText(insight.excerpt) : defaultDescription;
  const canonical = insight && insight.id ? `${siteUrl}/p/${encodeURIComponent(insight.id)}.html` : `${siteUrl}/`;
  const imageUrl = new URL(insight?.image || "assets/default.jpg", `${siteUrl}/`).href;

  document.title = title;

  // standard
  let desc = document.querySelector('meta[name="description"]');
  if (!desc) {
    desc = document.createElement("meta");
    desc.setAttribute("name", "description");
    document.head.appendChild(desc);
  }
  desc.setAttribute("content", description);

  let canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement("link");
    canonicalEl.setAttribute("rel", "canonical");
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute("href", canonical);

  // OpenGraph
  setMeta("property", "og:type", "article");
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:image", imageUrl);
  setMeta("property", "og:url", canonical);
  setMeta("property", "og:site_name", siteName);
  setMeta("property", "og:locale", "ms_MY");
  if (insight?.publishedAt) setMeta("property", "article:published_time", insight.publishedAt);
  if (insight?.imageAlt) setMeta("property", "og:image:alt", insight.imageAlt);

  // Twitter
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);
  setMeta("name", "twitter:image", imageUrl);

  // JSON-LD
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: insight && insight.title ? insight.title : siteName,
    description,
    image: insight && insight.image ? [imageUrl] : undefined,
    inLanguage: "ms",
    datePublished: insight?.publishedAt || undefined,
    author: insight?.author
      ? { "@type": "Organization", name: insight.author }
      : insight?.id === "dua-dunia-satu-meja"
      ? { "@type": "Organization", name: "Rebel Insights Editorial" }
      : site.author ? { "@type": "Person", name: site.author.name, url: site.author.url } : undefined,
    publisher: { "@type": "Organization", name: siteName },
    mainEntityOfPage: canonical,
    url: canonical
  };

  const jsonLd = document.getElementById("ld-json") || document.createElement("script");
  jsonLd.id = "ld-json";
  jsonLd.type = "application/ld+json";
  jsonLd.textContent = JSON.stringify(ld, (k, v) => (v === undefined ? undefined : v));
  if (!jsonLd.parentNode) {
    document.head.appendChild(jsonLd);
  }
};

const hideComments = () => {
  if (!commentsWrap) return;
  commentsWrap.classList.add("is-hidden");
  commentsWrap.classList.remove("comments-visible");
};

const showComments = (insight) => {
  if (!commentsWrap) return;
  const activeInsight = insight || currentInsight;
  if (!activeInsight) return;
  commentsWrap.classList.remove("is-hidden");
  commentsWrap.classList.add("comments-visible");
  if (cusdisThread) {
    const pageUrl = `${location.origin}/p/${activeInsight.id}.html`;
    cusdisThread.dataset.pageId = activeInsight.id;
    cusdisThread.dataset.pageUrl = pageUrl;
    cusdisThread.dataset.pageTitle = activeInsight.title;
  }

};

const renderFeatured = (insight) => {
  currentInsightId = insight.id;
  currentInsight = insight;
  featuredTags.textContent = insight.tags.join(" · ");
  featuredTitle.textContent = insight.title;
  featuredExcerpt.textContent = insight.excerpt;
  if (featuredDate) {
    const published = formatPublishedDate(insight.publishedAt);
    if (published) {
      featuredDate.textContent = `Diterbitkan: ${published}`;
      featuredDate.classList.remove("is-hidden");
    } else {
      featuredDate.textContent = "";
      featuredDate.classList.add("is-hidden");
    }
  }
  if (bodyInsightId) updateSEO(insight);
  hideComments();

  if (cusdisThread) {
    const pageUrl = `${location.origin}/p/${insight.id}.html`;
    cusdisThread.dataset.pageId = insight.id;
    cusdisThread.dataset.pageUrl = pageUrl;
    cusdisThread.dataset.pageTitle = insight.title;
  }

  if (insight.image && (!bodyInsightId || !insight.imageInBody)) {
    featuredImage.src = toPageAssetPath(insight.image);
    featuredImage.alt = insight.id === "john-lennon-imagine-keberanian-membayangkan-damai"
      ? "Afdzal bersama patung The Beatles di Liverpool"
      : insight.imageAlt || insight.title;
    featuredImage.classList.remove("is-hidden");
  } else {
    featuredImage.removeAttribute("src");
    featuredImage.classList.add("is-hidden");
  }
  featuredBody.innerHTML = insight.body.map((paragraph) => parseMarkdown(paragraph)).join("");
  featuredCta.dataset.state = "collapsed";
  featuredBody.classList.add("is-hidden");
};


const articleHref = (insight) => `/p/${encodeURIComponent(insight.id)}.html`;
const topicGroups = [
  { label: "Semua" },
  { label: "AI & Teknologi", tags: ["ai", "teknologi", "pendidikan", "technology", "future of work"] },
  { label: "Masyarakat", tags: ["masyarakat", "society", "migrasi", "hak asasi manusia", "integrasi", "labour", "work culture"] },
  { label: "Budaya", tags: ["budaya", "muzik", "books", "buku", "sastera", "culture"] },
  { label: "Geopolitik", tags: ["geopolitik", "geopolitics", "politik", "keselamatan", "politics"] },
];
const normalizedTags = (insight) => insight.tags.map((tag) => tag.trim().toLowerCase());
const inTopic = (insight, topic) => !topic.tags || normalizedTags(insight).some((tag) => topic.tags.includes(tag));

const readableTitles = {
  "dari-radio-ke-ai-setiap-teknologi-baru-pernah-dianggap-akan-merosakkan-pendidikan": "Dari Radio ke AI: Setiap Teknologi Baru Pernah Dianggap Akan Merosakkan Pendidikan",
  "25-tahun-selepas-9-11-drone-ai-keganasan": "25 Tahun Selepas 9/11: Bila Drone dan AI Mengubah Wajah Keganasan",
  "lord-of-the-flies-bila-fear-mengalahkan-reason": "Lord of the Flies: Bila Fear Mengalahkan Reason",
};

const renderList = (target, insights) => {
  target.replaceChildren(...insights.map((insight) => {
    const link = document.createElement("a");
    link.className = "insight-item";
    link.href = articleHref(insight);
    const title = document.createElement("span");
    title.className = "insight-title";
    title.textContent = readableTitles[insight.id] || insight.title;
    const tags = document.createElement("span");
    tags.className = "insight-tags";
    tags.textContent = insight.tags.join(" · ");
    link.append(title, tags);
    return link;
  }));
};

const renderFilters = () => {
  let selected = 0;
  const buttons = topicGroups.map((topic, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-filter";
    button.textContent = topic.label;
    button.setAttribute("aria-pressed", String(index === selected));
    button.addEventListener("click", () => {
      buttons[selected].setAttribute("aria-pressed", "false");
      selected = index;
      button.setAttribute("aria-pressed", "true");
      const results = INSIGHTS.filter((insight) => inTopic(insight, topic));
      renderList(insightList, results);
      filterStatus.textContent = `${results.length} artikel dalam ${topic.label}.`;
      if (!results.length) {
        const empty = document.createElement("p");
        empty.className = "empty-results";
        empty.textContent = "Belum ada artikel dalam topik ini.";
        insightList.append(empty);
      }
    });
    return button;
  });
  categoryFilters.replaceChildren(...buttons);
};

const renderRelated = (insight) => {
  const tags = normalizedTags(insight);
  const score = (other) =>
    normalizedTags(other).filter((tag) => tags.includes(tag)).length * 2 +
    topicGroups.slice(1).filter((topic) => inTopic(insight, topic) && inTopic(other, topic)).length;
  const related = INSIGHTS.filter((other) => other.id !== insight.id)
    .sort((a, b) => score(b) - score(a)).slice(0, 3);
  if (related.length) {
    renderList(nextList, related);
    nextSection.hidden = false;
  }
};

featuredCta.addEventListener("click", () => {
  if (currentInsight) window.location.assign(articleHref(currentInsight));
});

const initialId = bodyInsightId || new URLSearchParams(window.location.search).get("insight");
const initialInsight = initialId && INSIGHTS.find((item) => item.id === initialId);
if (INSIGHTS.length) {
  renderFeatured(initialInsight || INSIGHTS[0]);
  if (bodyInsightId) {
    featuredBody.classList.remove("is-hidden");
    featuredCta.classList.add("is-hidden");
    renderRelated(currentInsight);
    showComments(currentInsight);
  } else {
    renderFilters();
    renderList(insightList, INSIGHTS);
  }
}
if (featuredShare) {
  featuredShare.addEventListener("click", async () => {
    const shareId = currentInsightId || (INSIGHTS[0] ? INSIGHTS[0].id : "");
    if (!shareId) return;
    const url = `${window.location.origin}/p/${shareId}.html`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: featuredTitle.textContent || document.title,
          text: featuredExcerpt.textContent || "",
          url,
        });
      } else {
        window.prompt("Copy this link", url);
      }
    } catch (error) {
      console.error(error);
    }
  });
}
