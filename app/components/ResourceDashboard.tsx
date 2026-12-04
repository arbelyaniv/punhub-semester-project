"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  categories,
  displayUrl,
  environmentInfo,
  environments,
  sections,
  type CategoryId,
  type Environment,
  type Resource,
  type ResourceSection,
} from "../data/resources";
import { useFavorites } from "./useFavorites";
import { useRecentlyVisited } from "./useRecentlyVisited";

type CategoryFilter = CategoryId | "all";
type EnvironmentFilter = Environment | "all";
type SortOrder = "default" | "az" | "za";

const sortOptions: { id: SortOrder; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "az", label: "A–Z" },
  { id: "za", label: "Z–A" },
];

/** Case-insensitive title comparison, so "cronjob" sorts among the capitalized names. */
function compareTitles(a: Resource, b: Resource) {
  return a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true });
}

/**
 * Sorts items by resource title. The sort is stable, so an app's Staging and Production links
 * (which share a title) stay paired in their original order.
 */
function sortByTitle<T>(items: T[], order: SortOrder, getResource: (item: T) => Resource) {
  if (order === "default") return items;
  const direction = order === "az" ? 1 : -1;
  return [...items].sort((a, b) => direction * compareTitles(getResource(a), getResource(b)));
}

/** Sorts resources within each section; the sections themselves keep their order. */
function sortSections(list: ResourceSection[], order: SortOrder) {
  if (order === "default") return list;
  return list.map((section) => ({
    ...section,
    resources: sortByTitle(section.resources, order, (r) => r),
  }));
}

/** Copies text to the clipboard, falling back to execCommand where the Clipboard API is unavailable. */
async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API missing (e.g. a non-HTTPS origin) or denied; try the legacy approach below.
  }

  const previousFocus = document.activeElement as HTMLElement | null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  textarea.remove();
  // Selecting the textarea moved focus; return it to the copy button for keyboard users.
  previousFocus?.focus();
  return copied;
}

/** Every resource by href, so stored hrefs (favorites, history) can be turned back into resources. */
const resourcesByHref = new Map(
  sections.flatMap((section) =>
    section.resources.map((resource) => [resource.href, { resource, sectionId: section.id }] as const),
  ),
);

/** Keeps resources from the chosen environment; resources without an environment are unaffected. */
function filterByEnvironment(list: ResourceSection[], environment: EnvironmentFilter) {
  if (environment === "all") return list;

  return list
    .map((section) => ({
      ...section,
      resources: section.resources.filter((r) => !r.environment || r.environment === environment),
    }))
    .filter((section) => section.resources.length > 0);
}

function searchText(resource: Resource, section: ResourceSection) {
  return [
    resource.title,
    resource.description,
    displayUrl(resource.href),
    section.label,
    ...section.keywords,
    ...(resource.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase();
}

/** Every word in the query must appear somewhere in the resource's search text. */
function filterSections(query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);

  if (terms.length === 0) {
    return sections;
  }

  return sections
    .map((section) => ({
      ...section,
      resources: section.resources.filter((resource) => {
        const text = searchText(resource, section);
        return terms.every((term) => text.includes(term));
      }),
    }))
    .filter((section) => section.resources.length > 0);
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="searchIcon">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="githubIcon">
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.6-4-1.6-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.3 11.3 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="externalIcon">
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`starIcon${filled ? " filled" : ""}`}>
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="clockIcon">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="actionIcon">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="actionIcon">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Screen-reader-only note for links that open in a new tab. */
function NewTabNote() {
  return <span className="srOnly"> (opens in a new tab)</span>;
}

/**
 * Click handlers that record a visit. `onAuxClick` covers middle-click, which opens a new tab
 * without firing `onClick`.
 */
function visitHandlers(href: string, onVisit: (href: string) => void) {
  return {
    onClick: () => onVisit(href),
    onAuxClick: (event: MouseEvent) => {
      if (event.button === 1) onVisit(href);
    },
  };
}

/** Favorites, copy state and link handlers, passed down to everything that renders resource links. */
type LinkProps = {
  favorites: string[];
  onToggleFavorite: (href: string) => void;
  onVisit: (href: string) => void;
  /** The href most recently copied, while its confirmation is showing. */
  copiedHref: string | null;
  onCopy: (href: string) => void;
};

type CardProps = LinkProps & {
  resource: Resource;
  sectionId: string;
};

function ResourceCard({ resource, sectionId, onVisit, ...linkProps }: CardProps) {
  const isRepo = sectionId === "github";
  const name = isRepo ? `${resource.title} repository` : resourceName(resource);

  return (
    // The action buttons are siblings of the link, not children: buttons can't be nested inside <a>,
    // and keeping them outside means clicking one never opens the resource.
    <div className={`cardWrap${resource.environment ? ` env-${resource.environment}` : ""}`}>
      <a
        className="card"
        href={resource.href}
        rel="noreferrer"
        target="_blank"
        {...visitHandlers(resource.href, onVisit)}
      >
        <span className="cardHeader">
          {isRepo && <GitHubIcon />}
          <span className="cardTitle">{resource.title}</span>
          {resource.environment && (
            <span className={`badge ${resource.environment}`}>
              {environmentInfo[resource.environment].label}
            </span>
          )}
        </span>
        {!isRepo && <span className="cardDescription">{resource.description}</span>}
        <span className="cardUrl">
          {isRepo ? displayUrl(resource.href).replace(/^github\.com\//, "") : displayUrl(resource.href)}
        </span>
        <NewTabNote />
      </a>
      <LinkActions name={name} href={resource.href} {...linkProps} />
    </div>
  );
}

function resourceName(resource: Resource) {
  return resource.environment
    ? `${resource.title} (${environmentInfo[resource.environment].label})`
    : resource.title;
}

type StarButtonProps = {
  name: string;
  href: string;
  isFavorite: boolean;
  onToggle: (href: string) => void;
};

function StarButton({ name, href, isFavorite, onToggle }: StarButtonProps) {
  return (
    <button
      type="button"
      className={`iconButton starButton${isFavorite ? " active" : ""}`}
      onClick={() => onToggle(href)}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
    >
      <StarIcon filled={isFavorite} />
    </button>
  );
}

type CopyButtonProps = {
  name: string;
  href: string;
  copied: boolean;
  onCopy: (href: string) => void;
};

function CopyButton({ name, href, copied, onCopy }: CopyButtonProps) {
  return (
    <button
      type="button"
      className={`iconButton copyButton${copied ? " copied" : ""}`}
      onClick={(event) => {
        // Defensive: never let the click reach the resource link.
        event.preventDefault();
        event.stopPropagation();
        onCopy(href);
      }}
      aria-label={`Copy link to ${name}`}
      title={copied ? "Link copied" : "Copy link"}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
}

/** The copy-link and favorite buttons shown on every resource link. */
function LinkActions({
  name,
  href,
  favorites,
  onToggleFavorite,
  copiedHref,
  onCopy,
}: { name: string; href: string } & Omit<LinkProps, "onVisit">) {
  return (
    <div className="linkActions">
      <CopyButton name={name} href={href} copied={copiedHref === href} onCopy={onCopy} />
      <StarButton
        name={name}
        href={href}
        isFavorite={favorites.includes(href)}
        onToggle={onToggleFavorite}
      />
    </div>
  );
}

/** Groups an app's environment links (which share a title) into one row, keeping their order. */
function groupByApp(resources: Resource[]) {
  const groups = new Map<string, Resource[]>();
  for (const resource of resources) {
    groups.set(resource.title, [...(groups.get(resource.title) ?? []), resource]);
  }
  return [...groups.values()];
}

function AppRow({ links, onVisit, ...linkProps }: { links: Resource[] } & LinkProps) {
  const { title, description } = links[0];

  return (
    <li className="appRow">
      <div className="appInfo">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="envLinks">
        {links.map((resource) => {
          const environment = resource.environment ?? "production";
          const label = environmentInfo[environment].label;

          return (
            <div key={resource.href} className={`envLinkWrap env-${environment}`}>
              <a
                className="envLink"
                href={resource.href}
                rel="noreferrer"
                target="_blank"
                aria-label={`Open ${title} in ${label} (${displayUrl(resource.href)}, opens in a new tab)`}
                title={resource.href}
                {...visitHandlers(resource.href, onVisit)}
              >
                <span className={`badge ${environment}`}>{label}</span>
                <span className="envUrl">{displayUrl(resource.href)}</span>
                <ExternalIcon />
              </a>
              <LinkActions name={resourceName(resource)} href={resource.href} {...linkProps} />
            </div>
          );
        })}
      </div>
    </li>
  );
}

function EnvironmentLegend({ environment: selected }: { environment: EnvironmentFilter }) {
  const shown = selected === "all" ? environments : [selected];

  return (
    <ul className="envLegend" aria-label="Environments">
      {shown.map((environment) => (
        <li key={environment} className={`env-${environment}`}>
          <span className="envDot" aria-hidden="true" />
          <strong>{environmentInfo[environment].label}</strong>
          <span className="envLegendNote">{environmentInfo[environment].description}</span>
        </li>
      ))}
    </ul>
  );
}

type SectionProps = LinkProps & { section: ResourceSection; environment: EnvironmentFilter };

function Section({ section, environment, ...linkProps }: SectionProps) {
  const isApps = section.id === "apps";

  return (
    <section
      className={`section section-${section.id}`}
      aria-labelledby={`${section.id}-title`}
    >
      <div className="sectionHeader">
        <h2 id={`${section.id}-title`}>
          {section.label}
          <span className="sectionCount">{section.resources.length}</span>
        </h2>
        <p>{section.description}</p>
        {isApps && <EnvironmentLegend environment={environment} />}
      </div>
      {isApps ? (
        <ul className={`appList${environment === "all" ? "" : " singleEnv"}`}>
          {groupByApp(section.resources).map((links) => (
            <AppRow key={links[0].title} links={links} {...linkProps} />
          ))}
        </ul>
      ) : (
        <div className="cardGrid">
          {section.resources.map((resource) => (
            <ResourceCard key={resource.href} resource={resource} sectionId={section.id} {...linkProps} />
          ))}
        </div>
      )}
    </section>
  );
}

type QuickAccessProps = LinkProps & {
  /** Favorites that pass the current search and filters, in the order added (or the chosen sort). */
  visible: { resource: Resource; sectionId: string }[];
  onClearAll: () => void;
};

function QuickAccess({ visible, onClearAll, ...linkProps }: QuickAccessProps) {
  const { favorites } = linkProps;

  if (favorites.length === 0) {
    return (
      <div className="quickAccessHint">
        <StarIcon filled={false} />
        <span>
          <strong>Quick Access:</strong> select the star on any resource to pin it here. Favorites are
          saved in this browser.
        </span>
      </div>
    );
  }

  return (
    <section className="section quickAccess" aria-labelledby="quick-access-title">
      <div className="sectionHeader quickAccessHeader">
        <div>
          <h2 id="quick-access-title">
            <StarIcon filled />
            Quick Access
            <span className="sectionCount">{favorites.length}</span>
          </h2>
          <p>Your starred resources. Select a star again to remove it.</p>
        </div>
        <button
          type="button"
          className="clearButton"
          onClick={onClearAll}
          aria-label="Clear all favorites"
          title="Remove every resource from Quick Access"
        >
          Clear all
        </button>
      </div>
      {visible.length > 0 ? (
        <div className="cardGrid">
          {visible.map(({ resource, sectionId }) => (
            <ResourceCard key={resource.href} resource={resource} sectionId={sectionId} {...linkProps} />
          ))}
        </div>
      ) : (
        <p className="quickAccessEmpty">
          {favorites.length === 1 ? "Your favorite is" : `All ${favorites.length} favorites are`} hidden by
          the current search or filters.
        </p>
      )}
    </section>
  );
}

type RecentlyVisitedProps = {
  recent: string[];
  onVisit: (href: string) => void;
  onClear: () => void;
};

/** The last resources opened from this page, most recent first. Hidden until there is history. */
function RecentlyVisited({ recent, onVisit, onClear }: RecentlyVisitedProps) {
  // Skip hrefs that no longer match a resource (e.g. a link removed from the data file).
  const items = recent.flatMap((href) => resourcesByHref.get(href) ?? []);
  if (items.length === 0) return null;

  return (
    <section className="recent" aria-labelledby="recent-title">
      <div className="recentHeader">
        <h2 id="recent-title">
          <ClockIcon />
          Recently Visited
        </h2>
        <button
          type="button"
          className="textButton"
          onClick={onClear}
          aria-label="Clear recently visited history"
        >
          Clear history
        </button>
      </div>
      <ol className="recentList">
        {items.map(({ resource, sectionId }) => {
          const isRepo = sectionId === "github";

          return (
            <li key={resource.href}>
              <a
                className={`recentLink${resource.environment ? ` env-${resource.environment}` : ""}`}
                href={resource.href}
                rel="noreferrer"
                target="_blank"
                title={displayUrl(resource.href)}
                {...visitHandlers(resource.href, onVisit)}
              >
                {isRepo && <GitHubIcon />}
                <span className="recentTitle">{resource.title}</span>
                {resource.environment && (
                  <span className={`badge ${resource.environment}`}>
                    {environmentInfo[resource.environment].label}
                  </span>
                )}
                <NewTabNote />
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function ResourceDashboard() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [environment, setEnvironment] = useState<EnvironmentFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");
  const [copyStatus, setCopyStatus] = useState<{ href: string; ok: boolean } | null>(null);
  const { favorites, toggleFavorite, clearFavorites } = useFavorites();
  const { recent, recordVisit, clearRecent } = useRecentlyVisited();
  const inputRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const countResources = (list: ResourceSection[]) =>
    list.reduce((total, section) => total + section.resources.length, 0);

  // Search, then environment, then category, so each filter button can show how many of the
  // results before it fall into that option. Sorting comes last and only reorders.
  const searchResults = useMemo(() => filterSections(query), [query]);
  const envResults = useMemo(
    () => filterByEnvironment(searchResults, environment),
    [searchResults, environment],
  );
  const results = useMemo(
    () =>
      sortSections(
        category === "all" ? envResults : envResults.filter((s) => s.category === category),
        sortOrder,
      ),
    [envResults, category, sortOrder],
  );

  const matchCount = countResources(results);
  const envMatchCount = countResources(envResults);
  const isSearching = query.trim().length > 0;
  const categoryLabel = categories.find((c) => c.id === category)?.label ?? "All";
  const environmentLabel = environment === "all" ? "" : environmentInfo[environment].label;

  // Environment filtering only applies to applications, so offer it only when they're in view
  // (and keep it visible while it's set, so the user can always see and undo it).
  const searchedApps = searchResults.filter((s) => s.category === "apps");
  const appsInScope = category === "all" || category === "apps";
  const showEnvironmentFilter =
    appsInScope && (countResources(searchedApps) > 0 || environment !== "all");

  const hasActiveFilters = isSearching || category !== "all" || environment !== "all";

  const visibleFavorites = useMemo(() => {
    const byHref = new Map<string, { resource: Resource; sectionId: string }>();
    for (const section of results) {
      for (const resource of section.resources) {
        byHref.set(resource.href, { resource, sectionId: section.id });
      }
    }
    const visible = favorites.flatMap((href) => byHref.get(href) ?? []);
    return sortByTitle(visible, sortOrder, (item) => item.resource);
  }, [favorites, results, sortOrder]);

  // Press "/" anywhere to jump to the search box.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const isTyping =
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;

      if (event.key === "/" && !isTyping && !hasModifier) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const copyLink = useCallback(async (href: string) => {
    const ok = await copyToClipboard(href);
    setCopyStatus({ href, ok });
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(null), 2000);
  }, []);

  const clearAllFavorites = () => {
    if (window.confirm("Remove all resources from Quick Access?")) clearFavorites();
  };

  const clearSearch = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setEnvironment("all");
    inputRef.current?.focus();
  };

  const selectCategory = (id: CategoryFilter) => {
    setCategory(id);
    // Categories without applications have nothing to filter by environment, so drop that filter
    // rather than leave it active but hidden.
    if (id !== "all" && id !== "apps") setEnvironment("all");
  };

  // The empty-state buttons disappear once clicked, so move focus somewhere useful instead of
  // letting it fall back to the top of the page.
  const showAllCategories = () => {
    setCategory("all");
    inputRef.current?.focus();
  };

  const showAllEnvironments = () => {
    setEnvironment("all");
    inputRef.current?.focus();
  };

  const linkProps: LinkProps = {
    favorites,
    onToggleFavorite: toggleFavorite,
    onVisit: recordVisit,
    copiedHref: copyStatus?.ok ? copyStatus.href : null,
    onCopy: copyLink,
  };
  const sortLabel = sortOptions.find((option) => option.id === sortOrder)?.label;

  return (
    <>
      <RecentlyVisited recent={recent} onVisit={recordVisit} onClear={clearRecent} />

      <div className="searchBar" role="search">
        <SearchIcon />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") clearSearch();
          }}
          placeholder="Search apps, repos and tools…"
          aria-label="Search resources"
          autoComplete="off"
          spellCheck={false}
        />
        {isSearching ? (
          <button type="button" className="clearButton" onClick={clearSearch}>
            Clear
          </button>
        ) : (
          <kbd className="shortcutHint" aria-hidden="true">
            /
          </kbd>
        )}
      </div>

      <div className="categoryFilters" role="group" aria-label="Filter by category">
        {categories.map((option) => {
          const count =
            option.id === "all"
              ? envMatchCount
              : countResources(envResults.filter((s) => s.category === option.id));

          return (
            <button
              key={option.id}
              type="button"
              className={`categoryButton${category === option.id ? " active" : ""}`}
              aria-pressed={category === option.id}
              onClick={() => selectCategory(option.id)}
            >
              {option.label}
              <span className="categoryCount">{count}</span>
            </button>
          );
        })}
      </div>

      {showEnvironmentFilter && (
        <div className="envFilters" role="group" aria-label="Filter applications by environment">
          <span className="envFiltersLabel">Environment</span>
          {(["all", ...environments] as const).map((option) => {
            const count = countResources(
              option === "all" ? searchedApps : filterByEnvironment(searchedApps, option),
            );

            return (
              <button
                key={option}
                type="button"
                className={`envFilterButton${option === "all" ? "" : ` env-${option}`}${
                  environment === option ? " active" : ""
                }`}
                aria-pressed={environment === option}
                onClick={() => setEnvironment(option)}
              >
                {option === "all" ? "All Environments" : environmentInfo[option].label}
                <span className="categoryCount">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="resultBar">
        <p className="resultSummary" aria-live="polite">
          {`${matchCount} ${
            isSearching ? (matchCount === 1 ? "result" : "results") : matchCount === 1 ? "resource" : "resources"
          }`}
          {isSearching && ` for “${query.trim()}”`}
          {category !== "all" && ` in ${categoryLabel}`}
          {environment !== "all" && ` · ${environmentLabel} apps only`}
          {sortOrder !== "default" && ` · sorted ${sortLabel}`}
        </p>
        <div className="resultActions">
          {hasActiveFilters && (
            <button type="button" className="textButton" onClick={resetFilters}>
              Reset search &amp; filters
            </button>
          )}
          <label className="sortControl" title="Sort resources by name within each section">
            <span>Sort</span>
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
            >
              {sortOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <QuickAccess {...linkProps} visible={visibleFavorites} onClearAll={clearAllFavorites} />

      {matchCount === 0 ? (
        <div className="emptyState">
          <p className="emptyTitle">
            {isSearching ? `No resources match “${query.trim()}”` : "No resources here yet"}
            {category !== "all" && ` in ${categoryLabel}`}
            {environment !== "all" && ` (${environmentLabel})`}
          </p>
          <p>
            {category !== "all" && envMatchCount > 0
              ? `There ${envMatchCount === 1 ? "is 1 match" : `are ${envMatchCount} matches`} in other categories.`
              : "Try an app or repository name, or terms like “staging”, “prod” or “github”."}
          </p>
          <div className="emptyActions">
            {category !== "all" && (
              <button type="button" className="clearButton" onClick={showAllCategories}>
                Show all categories
              </button>
            )}
            {environment !== "all" && (
              <button type="button" className="clearButton" onClick={showAllEnvironments}>
                Show all environments
              </button>
            )}
            {isSearching && (
              <button type="button" className="clearButton" onClick={clearSearch}>
                Clear search
              </button>
            )}
          </div>
        </div>
      ) : (
        results.map((section) => (
          <Section key={section.id} section={section} environment={environment} {...linkProps} />
        ))
      )}

      {/* Always rendered, so screen readers pick up the message when it appears. */}
      <div className={`toast${copyStatus ? " visible" : ""}`} role="status" aria-live="polite">
        {copyStatus &&
          (copyStatus.ok
            ? `Link copied: ${displayUrl(copyStatus.href)}`
            : "Couldn’t copy the link. Your browser blocked clipboard access.")}
      </div>
    </>
  );
}
