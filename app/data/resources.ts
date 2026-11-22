export type Environment = "staging" | "production";

export type Resource = {
  title: string;
  description: string;
  href: string;
  /** Extra search terms that don't appear in the title or description. */
  keywords?: string[];
  environment?: Environment;
};

export type CategoryId = "apps" | "github" | "other";

export type ResourceSection = {
  id: string;
  label: string;
  category: CategoryId;
  description: string;
  /** Search terms that apply to every resource in this section. */
  keywords: string[];
  resources: Resource[];
};

/**
 * Each Humor Project app runs in two environments. Defining an app once, with both URLs,
 * keeps the shared name, description and keywords in a single place.
 */
type AppDefinition = {
  title: string;
  description: string;
  keywords: string[];
  urls: Record<Environment, string>;
};

const apps: AppDefinition[] = [
  {
    title: "Admin",
    description: "Captions, Users, Administrivia",
    keywords: ["administrivia", "captions", "users"],
    urls: {
      staging: "https://admin.almostcrackd.ai",
      production: "https://admin.crackd.ai",
    },
  },
  {
    title: "Matrix",
    description: "Humor Flavors, Mix/Match Steps",
    keywords: ["flavors", "mix", "match"],
    urls: {
      staging: "https://matrix.almostcrackd.ai",
      production: "https://matrix.crackd.ai",
    },
  },
  {
    title: "Studies",
    description: "Released Studies",
    keywords: ["study", "research"],
    urls: {
      staging: "https://slightlyhumorous.org",
      production: "https://humorstudy.org",
    },
  },
  {
    title: "Stats",
    description: "Statistics for all Studies",
    keywords: ["statistics", "analytics", "metrics"],
    urls: {
      staging: "https://stats.slightlyhumorous.org",
      production: "https://stats.humorstudy.org",
    },
  },
  {
    title: "Student Brain",
    description: "Student Brain Hub",
    keywords: ["students"],
    urls: {
      staging: "https://brain.almostcrackd.ai",
      production: "https://brain.crackd.ai",
    },
  },
];

export const environments: Environment[] = ["staging", "production"];

export const environmentInfo: Record<
  Environment,
  { label: string; description: string; keywords: string[] }
> = {
  staging: {
    label: "Staging",
    description: "Pre-release, for testing changes",
    keywords: ["staging", "stage", "test", "testing", "pre-release"],
  },
  production: {
    label: "Production",
    description: "Live, used by real users",
    keywords: ["production", "prod", "live"],
  },
};

/** One resource per app per environment, ordered by app so each pair stays together. */
const applications: Resource[] = apps.flatMap((app) =>
  environments.map((environment) => ({
    title: app.title,
    description: app.description,
    href: app.urls[environment],
    keywords: [...app.keywords, ...environmentInfo[environment].keywords],
    environment,
  })),
);

const github: Resource[] = [
  {
    title: "Admin",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/chucklesome",
  },
  {
    title: "Matrix",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/toosoon",
  },
  {
    title: "Studies",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/funnystudy",
  },
  {
    title: "Stats",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/the-lol-report",
    keywords: ["statistics"],
  },
  {
    title: "cronjob",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/cronaldo",
    keywords: ["cron", "scheduler", "jobs"],
  },
  {
    title: "Frontend - Student Brain",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/puniversity",
    keywords: ["ui", "web"],
  },
  {
    title: "API - Image Pipeline",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/nonchalant",
    keywords: ["backend", "images"],
  },
  {
    title: "API - Student Brain",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/lolumbia",
    keywords: ["backend"],
  },
  {
    title: "The Humor Project",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project",
    keywords: ["organization", "org"],
  },
  {
    title: "Humor Hub",
    description: "The Humor Project",
    href: "https://github.com/The-Humor-Project/punhub",
    keywords: ["dashboard", "this site"],
  },
];

const otherLinks: Resource[] = [
  {
    title: "Linear",
    description: "Task Pickup and Tracking",
    href: "https://linear.app/the-humor-project/team/HP/all",
    keywords: ["tasks", "issues", "tickets", "project management"],
  },
  {
    title: "Akify",
    description: "Standups and Progress-Tracking",
    href: "https://platform.akify.ai/",
    keywords: ["standup", "progress"],
  },
  {
    title: "Slack",
    description: "Where all humor discussions originate",
    href: "https://the-humor-project.slack.com",
    keywords: ["chat", "messaging", "communication"],
  },
  {
    title: "jpegasus",
    description: "LLM image scoring through nonchalant pipeline",
    href: "https://imagescores.almostcrackd.ai/",
    keywords: ["images", "scores", "ai"],
  },
];

export const sections: ResourceSection[] = [
  {
    id: "apps",
    category: "apps",
    label: "Applications",
    description: "Each app in its Staging and Production environment",
    keywords: ["apps", "application", "environment"],
    resources: applications,
  },
  {
    id: "github",
    category: "github",
    label: "GitHub Repositories",
    description: "Source code for every Humor Project service",
    keywords: ["github", "repo", "repository", "code", "source"],
    resources: github,
  },
  {
    id: "other",
    category: "other",
    label: "Other Links",
    description: "Team tools and supporting services",
    keywords: ["tools", "other"],
    resources: otherLinks,
  },
];

export const categories: { id: CategoryId | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "apps", label: "Applications" },
  { id: "github", label: "GitHub Repositories" },
  { id: "other", label: "Other Links" },
];

export function displayUrl(href: string) {
  return href.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
