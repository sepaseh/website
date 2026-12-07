import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { marked } from "marked";

const contentRoot = path.resolve(process.cwd(), "src", "content", "career");

export type CareerEntry = {
  slug: string;
  title: string;
  description: string;
  html: string;
  role?: string;
  employmentType?: string;
  duration?: string;
  stack: string[];
};

const experienceOrder = [
  "bitwatt",
  "veerasense",
  "hoomaan",
  "sp-soft",
  "profile-digital",
  "commercial-trade-promotion",
  "kaspid"
];

const projectOrder = [
  "digital-bank-mellat",
  "enterprise-resource-planning",
  "multi-signature-crypto-wallet-ecosystem",
  "digital-pathology-education-and-interactive-examination-platform",
  "multi-vendor-tour-travel-reservation-platform",
  "location-based-supermarket-retail-platform",
  "professional-digital-identity-and-networking-platform",
  "hospitality-guest-experience-and-iptv-platform",
  "esports-community-and-commerce-platform",
  "custom-furniture-product-discovery-platform",
  "mashhad-city-identity-visitor-information-platform",
  "kids-family-coupon-marketplace-and-ticket-validation-platform",
  "exhibition-services-marketplace-operations-platform"
];

const featuredProjectSlugs = [
  "enterprise-resource-planning",
  "digital-bank-mellat",
  "digital-pathology-education-and-interactive-examination-platform",
  "hospitality-guest-experience-and-iptv-platform"
];

export type Locale = "en" | "fa";

export function displayNumber(value: string | number, locale: Locale = "en") {
  const text = String(value);
  return locale === "fa" ? text.replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]) : text;
}

function readMarkdown(relativePath: string, locale: Locale = "en") {
  return readFileSync(path.join(contentRoot, locale === "fa" ? "fa" : "", relativePath), "utf8");
}

function rewriteLinks(markdown: string, locale: Locale) {
  const prefix = locale === "fa" ? "/fa" : "";
  return markdown
    .replace(/\]\(fa\/skills\.md\)/g, "](/fa/skills)")
    .replace(/\]\(linkedin\.md\)/g, `](https://github.com/sepaseh/career/blob/main/${locale === "fa" ? "fa/" : ""}linkedin.md)`)
    .replace(/\]\(experience\/([^)]+)\.md\)/g, `](${prefix}/experience/$1)`)
    .replace(/\]\(projects\/([^)]+)\.md\)/g, `](${prefix}/projects/$1)`)
    .replace(/\]\(\.\.\/experience\/([^)]+)\.md\)/g, `](${prefix}/experience/$1)`)
    .replace(/\]\(\.\.\/projects\/([^)]+)\.md\)/g, `](${prefix}/projects/$1)`)
    .replace(/\]\(about\.md\)/g, `](${prefix}/about)`)
    .replace(/\]\(resume(?:-software-engineer)?\.md\)/g, `](${prefix}/resume)`)
    .replace(/\]\((?:\.\.\/)?skills\.md\)/g, `](${prefix}/skills)`)
    .replace(/\]\((?:\.\.\/)?education\.md\)/g, `](${prefix}/education)`)
    .replace(/\]\((?:\.\.\/)?output\/pdf\/([^)]*)\)/g, "](/downloads/$1)");
}

function render(markdown: string, locale: Locale) {
  return marked.parse(rewriteLinks(markdown, locale), {
    gfm: true,
    breaks: false,
    walkTokens(token) {
      if (locale === "fa" && token.type === "text" && !/https?:\/\/|@/.test(token.text)) {
        token.text = token.text.replace(/(?<![A-Za-z0-9])\d+(?![A-Za-z0-9])/g, number => displayNumber(number, locale));
      }
    }
  }) as string;
}

function titleFrom(markdown: string) {
  return markdown.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? "Untitled";
}

function fieldFrom(markdown: string, label: string) {
  return markdown
    .match(new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`, "i"))?.[1]
    ?.trim();
}

function sectionFrom(markdown: string, heading: string) {
  const match = markdown.match(
    new RegExp(
      `^##\\s+(?:${heading})\\s*$([\\s\\S]*?)(?=^##\\s+|(?![\\s\\S]))`,
      "im"
    )
  );
  return match?.[1]?.trim() ?? "";
}

function plainText(markdown: string) {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/(^|\n)\s*-\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function firstParagraph(markdown: string) {
  const overview = sectionFrom(markdown, "Overview|معرفی");
  const source = overview || sectionFrom(markdown, "Work Context|زمینه فعالیت") || markdown;
  return (
    source
      .split(/\n\s*\n/)
      .map(plainText)
      .find((paragraph) => paragraph.length > 45) ?? ""
  );
}

function stackFrom(markdown: string) {
  const section = sectionFrom(markdown, "Technology Stack|فناوری‌های استفاده‌شده|پشته فناوری");
  return section
    .split("\n")
    .map((line) => line.replace(/^\s*-\s*/, "").trim())
    .filter(Boolean);
}

function toEntry(directory: "experience" | "projects", slug: string, locale: Locale): CareerEntry {
  const markdown = readMarkdown(`${directory}/${slug}.md`, locale);
  return {
    slug,
    title: titleFrom(markdown),
    description: firstParagraph(markdown),
    html: render(markdown, locale),
    role: fieldFrom(markdown, locale === "fa" ? "سمت" : "Role"),
    employmentType: fieldFrom(markdown, locale === "fa" ? "نوع همکاری" : "Employment Type"),
    duration: displayNumber(fieldFrom(markdown, locale === "fa" ? "بازه زمانی" : "Duration") ?? "", locale),
    stack: stackFrom(markdown)
  };
}

function existingSlugs(directory: "experience" | "projects", locale: Locale) {
  return new Set(
    readdirSync(path.join(contentRoot, locale === "fa" ? "fa" : "", directory))
      .filter((file) => file.endsWith(".md"))
      .map((file) => file.replace(/\.md$/, ""))
  );
}

export function getExperiences(locale: Locale = "en") {
  const available = existingSlugs("experience", locale);
  return [...experienceOrder, ...[...available].filter(slug => !experienceOrder.includes(slug)).sort()]
    .filter((slug) => available.has(slug))
    .map((slug) => toEntry("experience", slug, locale));
}

export function getProjects(locale: Locale = "en") {
  const available = existingSlugs("projects", locale);
  return [...projectOrder, ...[...available].filter(slug => !projectOrder.includes(slug)).sort()]
    .filter((slug) => available.has(slug))
    .map((slug) => toEntry("projects", slug, locale));
}

export function getFeaturedProjects(locale: Locale = "en") {
  const projects = getProjects(locale);
  return featuredProjectSlugs
    .map((slug) => projects.find((project) => project.slug === slug))
    .filter((project): project is CareerEntry => Boolean(project));
}

export function getDocument(name: "about" | "resume-software-engineer" | "skills" | "education", locale: Locale = "en") {
  const markdown = readMarkdown(`${name}.md`, locale);
  return {
    title: titleFrom(markdown),
    html: render(markdown, locale)
  };
}
