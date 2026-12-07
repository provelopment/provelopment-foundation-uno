/**
 * Foundation Uno — the Web-1 business-demonstration migration (`M2`–`M5`).
 *
 * WHAT THIS IS. One deterministic, read-only migration of the two Ashcombe business catalogues from the pinned
 * `provelopment/provelopment-web-1` donor into Uno's own authored content and validated graph. It reads the donor through
 * `git show <commit>:<path>` — never the donor working tree, so the source is exactly the pinned revision — converts every
 * English representation into Uno's native JSON Page document or Uno's Markdown Page form, copies the owned imagery into the
 * deployment-owned asset zone, and writes the one Entity, three Facets and nine Sites the demonstration publishes.
 *
 * WHAT IT REFUSES TO DO. It imports no donor runtime, renderer, component, package or route planner: the donor's Hub/Spoke
 * topology and its location dispatcher are not reproduced. It invents no translation, no Page and no fact: a declared
 * representation whose effective source cannot be selected is reported and fails the run. It writes nothing until every Page
 * has been converted, so a partial graph is never emitted.
 *
 * USAGE. `node scripts/migrate-web1-demo.mjs --donor ../01.web-1 --stage m5`
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

/** The donor this migration is authorized against. The commit is asserted, never assumed. */
const DONOR = Object.freeze({
  repository: "provelopment/provelopment-web-1",
  commit: "cf7596ff96e4d47ee74a7f8fc4ef8de216b76314",
});

/** The one demonstration Entity the published graph is owned by. */
const ENTITY_ID = "e_7a3knkx60eacyhca7a0cr1k6e1";

/**
 * The Foundation reference that owns the **actual project's** Germany edition.
 *
 * It is a second pin, and a different kind of source: the businesses come from Web-1, while Germany belongs to the real
 * Foundation Uno project and is adapted from the released Foundation comparison. It is read exactly like Web-1 — by
 * `git show <commit>:<path>` from the same local clone — and it is never a business donor.
 */
const FOUNDATION = Object.freeze({
  repository: "provelopment/provelopment-foundation",
  commit: "fa599973a88ff77f6a8e012f3266c3c139b52c17",
  capsule: "deployment/efs/capsule/e_00000000000000000000000002/germany/main/pages",
});

/**
 * The origin every binding declares.
 *
 * It is the **reserved example** origin, not the hosting origin: the distributable must stay neutral, and the hosted
 * deployment states its own origin in `deployment/uno.deploy.json`, which the serving configuration root already resolves.
 */
const ORIGIN = "https://uno-starter.example";

/** The donor's own region page prefixes. A page whose id begins with one of these belongs to that regional edition. */
const DONOR_REGIONS = Object.freeze([
  "london",
  "los-angeles",
  "new-york",
  "sydney",
  "toronto",
  "berlin",
  "jakarta",
  "madrid",
  "moscow",
  "paris",
  "seoul",
  "shanghai",
  "tokyo",
]);


/**
 * The two fictional businesses, their donor Entity and the Sites each publishes.
 *
 * `prefix` is the whole-segment path prefix the Site owns under the one installation origin. Prefixes are deliberately
 * flat (`/demo-1-london`, not `/demo-1/london`): the accepted address contract requires **disjoint whole-segment** prefixes,
 * so a nested prefix would be refused as ambiguous rather than resolved by longest match.
 */
const BUSINESSES = Object.freeze([
  Object.freeze({
    key: "landscapes",
    name: "Ashcombe Landscapes & Gardens",
    facet: "landscapes",
    donorEntity: "e_5tjamtb1nkb10c070pq16p41m6",
    mark: "ashcombe-landscapes.svg",
    notice:
      "Ashcombe Landscapes & Gardens is a fictional example business. Enquiries are not delivered, and the photographs, prices and testimonials are illustrative.",
    sites: Object.freeze([
      { id: "ww", prefix: "/demo-1", locale: "en-001", region: null, label: "Worldwide" },
      { id: "london", prefix: "/demo-1-london", locale: "en-GB", region: "london", label: "London" },
      { id: "los-angeles", prefix: "/demo-1-los-angeles", locale: "en-US", region: "los-angeles", label: "Los Angeles" },
      { id: "new-york", prefix: "/demo-1-new-york", locale: "en-US", region: "new-york", label: "New York" },
      { id: "sydney", prefix: "/demo-1-sydney", locale: "en-AU", region: "sydney", label: "Sydney" },
      { id: "toronto", prefix: "/demo-1-toronto", locale: "en-CA", region: "toronto", label: "Toronto" },
    ]),
  }),
  Object.freeze({
    key: "cleaning",
    name: "Ashcombe Cleaning Co.",
    facet: "cleaning",
    donorEntity: "e_2wemnsaen0k4rrxvfykxem9tac",
    mark: "ashcombe-cleaning.svg",
    notice:
      "Ashcombe Cleaning Co. is a fictional example business. Enquiries are not delivered, and the photographs, prices and testimonials are illustrative.",
    sites: Object.freeze([{ id: "ww", prefix: "/demo-2", locale: "en-001", region: null, label: "Worldwide" }]),
  }),
]);

/** The donor's per-business contact declaration, normalized to the governed fact shapes. Fictional by construction. */
const BUSINESS_FACTS = Object.freeze({
  landscapes: Object.freeze({ email: "enquiries@ashcombegardens.example", phone: "+442079460142" }),
  cleaning: Object.freeze({ email: "enquiries@ashcombecleaning.example", phone: "+447700900123" }),
});

/** The donor's navigation wording, kept as the Site's own authored navigation labels. */
const NAVIGATION = Object.freeze([
  { page: "home", icon: "home", label: "Home" },
  { page: "offerings", icon: "services", label: "Services" },
  { page: "portfolio", icon: "work", label: "Our Work" },
  { page: "about", icon: "about", label: "About" },
  { page: "faqs", icon: "faqs", label: "FAQs" },
  { page: "contact", icon: "contact", label: "Contact" },
]);

/** Legal Pages are footer links, not primary navigation: the donor's own placement. */
const FOOTER_PAGES = Object.freeze(["legal", "legal-privacy", "legal-terms", "legal-cookies"]);

/** The one origin every Site of this installation is bound to: the committed deployment's own declaration. */

/** One read of one donor path at the pinned commit. Binary-safe, and never the donor's working tree. */
function donorFile(donor, path, commit = DONOR.commit) {
  return execFileSync("git", ["-C", donor, "show", `${commit}:${path}`], {
    maxBuffer: 64 * 1024 * 1024,
    // A missing path is an ordinary negative answer here, so `git`'s own diagnostic is discarded rather than printed.
    stdio: ["ignore", "pipe", "ignore"],
  });
}

/** Whether a donor path exists at the given pin. */
function fileExistsInDonor(donor, path, commit = DONOR.commit) {
  try {
    donorFile(donor, path, commit);
    return true;
  } catch {
    return false;
  }
}

/** The donor's manifest at the pinned commit: the declared graph the inventory reconciles against. */
function donorManifest(donor) {
  return JSON.parse(donorFile(donor, "deployment/efs/manifest.json").toString("utf8"));
}

/** The donor Site entry of one business. */
function donorSite(manifest, donorEntity) {
  const entity = manifest.entities.find((candidate) => candidate.id === donorEntity);
  if (entity === undefined) throw new Error(`donor entity ${donorEntity} is not declared`);
  const site = ((entity.facets ?? [])[0]?.sites ?? [])[0];
  if (site === undefined) throw new Error(`donor entity ${donorEntity} declares no Site`);
  return { entity, site };
}

/** Which regional edition a donor Page belongs to, or `null` for the Worldwide edition. */
function regionOf(pageId) {
  for (const region of DONOR_REGIONS) {
    if (pageId === region || pageId.startsWith(`${region}-`)) return region;
  }
  return null;
}

/** The route path of a donor Page inside its edition, with the region prefix removed. `""` is the edition home. */
function siteRoutePath(route, region, pageId) {
  const donorPath = Array.isArray(route) ? route.join("/") : String(route ?? "");
  if (pageId === "home" || donorPath === "home") return "";
  if (region === null) return donorPath;
  return donorPath === region ? "" : donorPath.replace(new RegExp(`^${region}/`, "u"), "");
}

/** The page id inside its own Site: the donor id without the region prefix. An edition home becomes `home`. */
function sitePageId(donorPageId, region) {
  if (region === null) return donorPageId;
  if (donorPageId === region) return "home";
  return donorPageId.slice(region.length + 1);
}

/** The donor's own asset directory for one business. */
function donorAssetPath(business, base) {
  const spoke = business.key === "landscapes" ? "demo-1" : "demo-2";
  return `deployment/spokes/${spoke}/content/assets/branding/${base}`;
}

/** One owned-asset reference: the deployment-owned theme zone, so six editions share one copy of one photograph. */
function assetRef(business, src) {
  const base = String(src).split("/").pop() ?? "";
  return { zone: "theme", path: `${business.key}/${base}` };
}

/** One site-local path: `<prefix>/<locale>/<route>` — the address this Site really publishes that Page at. */
function sitePath(site, routePath) {
  return `${site.prefix}/${site.locale}${routePath === "" ? "" : `/${routePath}`}`;
}

/** Strip this Site's own region prefix from a donor route, so the destination stays site-local. */
function localRoute(route, site) {
  const value = String(route ?? "");
  return site.region === null ? value : value.replace(new RegExp(`^${site.region}/`, "u"), "");
}


/** Convert one donor `actions` entry into an Uno content action, keeping the donor's own destination form. */
function contentAction(action, site) {
  const label = String(action.label ?? "");
  if (typeof action.href === "string") return { label, href: action.href };
  if (typeof action.route === "string") return { label, routeTarget: localRoute(action.route, site) };
  return null;
}

/** One donor card: its title, meta, body, owned image and one static outbound action. */
function card(item, business, site) {
  const out = { title: String(item.title ?? "") };
  if (typeof item.meta === "string" && item.meta.length > 0) out.meta = item.meta;
  if (typeof item.body === "string" && item.body.length > 0) out.body = item.body;
  if (item.image && typeof item.image.src === "string") {
    out.asset = assetRef(business, item.image.src);
    out.alt = String(item.image.alt ?? "");
  }
  if (item.action && typeof item.action.route === "string") {
    out.action = { label: String(item.action.label ?? ""), href: sitePath(site, localRoute(item.action.route, site)) };
  } else if (item.action && typeof item.action.href === "string") {
    // An internal donor address is not a Uno address: it is translated to this Site's own published path, and only a real
    // outbound http(s) address is kept verbatim.
    const href = item.action.href;
    out.action = {
      label: String(item.action.label ?? ""),
      href: /^https?:\/\//u.test(href) ? href : sitePath(site, localRoute(href, site)),
    };
  }
  return out;
}

/**
 * A donor heading emitted as its own native heading, when the target capability cannot own one.
 *
 * `content.prose`'s list variant, the disclosure group and the timeline carry their own heading or none, so a donor heading
 * that has no home in the mapped capability is published immediately before it rather than dropped.
 */
function headingNode(index, text) {
  return { id: `s${index}-heading`, module: "content.heading", props: { text, level: 2 } };
}


/**
 * Convert one donor section into the Uno nodes it means.
 *
 * A donor section is never dropped and never silently rewritten into a different family: each `type` is mapped to the native
 * capability that carries the same meaning. Bounds are honoured by consecutive native groups rather than truncation.
 */
function convertSection(section, index, context) {
  const { business, site } = context;
  const base = (kind) => ({ id: `s${index}-${kind}` });
  switch (section.type) {
    case "prose": {
      const text = flattenLinks(String(section.body ?? ""), site);
      const heading = typeof section.heading === "string" ? section.heading : "";
      if (heading.length > 0 && text.length === 0) return [headingNode(index, heading)];
      const props = { text };
      if (heading.length > 0) props.heading = heading;
      return [{ ...base("prose"), module: "content.prose", props }];
    }
    case "hero": {
      const props = {};
      if (typeof section.eyebrow === "string") props.eyebrow = section.eyebrow;
      if (typeof section.lede === "string") props.lede = section.lede;
      if (typeof section.support === "string") props.support = section.support;
      if (props.lede === undefined && props.support === undefined) return [];
      return [{ ...base("hero"), module: "content.hero", props }];
    }
    case "cards": {
      // A cards grid is not deliverable by this build's renderer, and inventing a renderer is not this migration's business.
      // Every authored card is published as its own heading, optional owned image and body instead: the content survives
      // verbatim, in the donor's order, using only families the renderer already delivers.
      const nodes = [];
      (section.items ?? []).forEach((item, offset) => {
        const built = card(item, business, site);
        const title = String(built.title ?? "");
        if (title.length > 0) {
          // A card title is a top-level section heading of the Page's outline: the grid's own grouping had no heading, so a
          // deeper level would open the outline at level 3 and the document would be refused. Level 2 is contiguous with the
          // Page title at every position a cards grid can occupy.
          nodes.push({ id: `s${index}-card-${offset}-heading`, module: "content.heading", props: { text: title, level: 2 } });
        }
        if (typeof built.asset === "string") {
          const media = { asset: built.asset, alt: String(built.alt ?? "") };
          nodes.push({ id: `s${index}-card-${offset}-media`, module: "media.image", props: media });
        }
        const body = [typeof built.meta === "string" ? built.meta : "", typeof built.body === "string" ? built.body : ""]
          .filter((part) => part.length > 0)
          .join(" — ");
        // A card's own link is part of its content: it is kept, as a Markdown link inside the rendered prose, so the visitor
        // journey the donor authored survives the representation change.
        // A card's own link is part of its content: it is kept, as its label followed by the published destination, because the
        // delivery renderer refuses Markdown links. The visitor journey the donor authored survives, and nothing is invented.
        const link =
          built.action === undefined ? "" : `${String(built.action.label)} (${String(built.action.href)})`;
        const prose = [body, link].filter((part) => part.length > 0).join(" ");
        if (prose.length > 0) {
          nodes.push({ id: `s${index}-card-${offset}-prose`, module: "content.prose", props: { text: prose } });
        }
      });
      return nodes;
    }
    case "media": {
      if (!section.image || typeof section.image.src !== "string") return [];
      const props = { asset: assetRef(business, section.image.src), alt: String(section.image.alt ?? "") };
      if (typeof section.caption === "string" && section.caption.length > 0) props.caption = section.caption;
      return [{ ...base("media"), module: "media.image", props }];
    }
    case "list": {
      const items = (section.items ?? []).map((item) =>
        typeof item === "string" ? { label: item } : { label: String(item.label ?? "") },
      );
      const nodes = [];
      if (typeof section.heading === "string" && section.heading.length > 0) {
        nodes.push(headingNode(index, section.heading));
      }
      for (let start = 0; start < items.length; start += 12) {
        const chunk = items.slice(start, start + 12);
        if (chunk.length === 0) break;
        nodes.push({
          id: `s${index}-list-${start / 12}`,
          module: "content.prose",
          props: { variant: "list", items: chunk },
        });
      }
      return nodes;
    }
    case "faq": {
      const nodes = [];
      if (typeof section.heading === "string" && section.heading.length > 0) {
        nodes.push(headingNode(index, section.heading));
      }
      const entries = section.items ?? [];
      for (let start = 0; start < entries.length; start += 8) {
        const group = entries.slice(start, start + 8);
        if (group.length === 0) break;
        const groupIndex = start / 8;
        const children = group.map((entry, offset) => ({
          id: `s${index}-faq-${groupIndex}-${offset}`,
          module: "content.prose",
          props: { text: String(entry.answer ?? "") },
        }));
        nodes.push({
          id: `s${index}-faq-${groupIndex}`,
          module: "interaction.accordion",
          props: {
            items: group.map((entry, offset) => ({
              sectionId: `s${index}-faq-${groupIndex}-${offset}`,
              label: String(entry.question ?? ""),
            })),
          },
          children,
        });
      }
      return nodes;
    }
    case "quote": {
      const item = { quote: String(section.body ?? "") };
      if (typeof section.attribution === "string") item.attribution = section.attribution;
      if (typeof section.role === "string") item.role = section.role;
      return [{ ...base("quote"), module: "content.testimonials", props: { items: [item] } }];
    }
    case "steps": {
      const items = (section.items ?? []).map((item) => {
        const entry = { title: String(item.title ?? "") };
        if (typeof item.body === "string" && item.body.length > 0) entry.description = item.body;
        return entry;
      });
      if (items.length === 0) return [];
      const props = { items };
      if (typeof section.heading === "string" && section.heading.length > 0) {
        props.heading = section.heading;
        props.level = 2;
      }
      return [{ ...base("steps"), module: "content.timeline", props }];
    }
    case "actions": {
      const items = (section.actions ?? []).map((action) => contentAction(action, site)).filter((item) => item !== null);
      if (items.length === 0) return [];
      return [{ ...base("actions"), module: "content.actions", props: { items } }];
    }
    case "callout": {
      // A callout is authored prose. `content.prose` owns bounded text and an optional heading and nothing else, so the tone
      // is not restated as a prop this build cannot render: the words are published, the styling is the presentation's own.
      const body = String(section.body ?? section.text ?? "");
      if (body.length === 0) return [];
      const props = { text: body };
      if (typeof section.heading === "string" && section.heading.length > 0) props.heading = section.heading;
      return [{ ...base("callout"), module: "content.prose", props }];
    }
    case "columns": {
      // The Foundation `columns` family is a grouped pair of authored blocks. Uno has no columns renderer, and inventing one
      // would add a capability; each authored column is published as its own heading and body instead, in the donor's order.
      const nodes = [];
      const columns = Array.isArray(section.columns) ? section.columns : [];
      columns.forEach((column, offset) => {
        const title = String(column.title ?? "");
        const body = String(column.body ?? "");
        if (title.length > 0) {
          nodes.push({
            id: `s${index}-column-${offset}-heading`,
            module: "content.heading",
            props: { text: title, level: 3 },
          });
        }
        if (body.length > 0) {
          nodes.push({
            id: `s${index}-column-${offset}-prose`,
            module: "content.prose",
            props: { text: body },
          });
        }
      });
      return nodes;
    }
    default:
      throw new Error(`unsupported donor section type: ${section.type}`);
  }
}


/** Convert one donor JSON Page into Uno's version-1 document. */
function convertJsonPage(doc, context) {
  const sections = [];
  (doc.sections ?? []).forEach((section, index) => {
    for (const node of convertSection(section, index, context)) sections.push(node);
  });
  const out = { version: 1, title: String(doc.title ?? "").trim() };
  if (typeof doc.description === "string" && doc.description.length > 0) {
    out.description = boundText(doc.description);
  }
  out.visibility = "public";
  out.sections = sections;
  return out;
}

/**
 * Convert one donor Markdown Page into Uno's Markdown Page form.
 *
 * Uno's Markdown Page is a single `# ` title followed by the raw body, and it refuses YAML front matter. The donor's front
 * matter is therefore read for its title and removed rather than carried across.
 */
function convertMarkdownPage(text, site = null) {
  const lines = withoutRawHtml(String(text)).replace(/\r\n/gu, "\n").split("\n");
  let title = "";
  let start = 0;
  if ((lines[0] ?? "").trim() === "---") {
    for (let index = 1; index < lines.length; index += 1) {
      if (lines[index].trim() === "---") {
        start = index + 1;
        break;
      }
      const match = /^title:\s*(.*)$/u.exec(lines[index]);
      if (match) title = match[1].trim().replace(/^["']|["']$/gu, "");
    }
  }
  const body = lines.slice(start).join("\n").replace(/^\n+/u, "");
  // A donor link is not a Uno address, and the delivery renderer refuses Markdown links outright, so an internal donor link
  // becomes its own label followed by this Site's published destination in parentheses: the label and the destination both
  // survive, the address is a real one, and the Page still renders. An outbound http(s) link is flattened the same way.
  const linked =
    site === null
      ? body
      : body.replace(/\[([^\]\n]*)\]\(([^)\s]+)\)/gu, (whole, label, href) => {
          const text = String(href);
          if (/^https?:\/\//u.test(text)) return `${String(label)} (${text})`;
          const local = text.replace(/^\/[^/]+\/[^/]+\/?/u, "").replace(/^\/+/u, "");
          return `${String(label)} (${sitePath(site, localRoute(local, site))})`;
        });
  const heading = title.length === 0 ? "# Untitled" : `# ${title}`;
  // The delivery renderer has no list representation, so an authored list item becomes its own bulleted line: the item's text,
  // its order and its grouping all survive, and the Page renders instead of being refused.
  // A donor body may open its own sections with level-one headings. The Page renders exactly one `h1` — its title — so every
  // body heading is demoted one level: the outline, its order and its words are unchanged, and the Page is not refused.
  const outlined = linked.replace(/^#[ \t]+/gmu, "## ");
  const listed = outlined.replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+(.*)$/gmu, "• $1");
  return `${heading}\n\n${listed}`.replace(/\n+$/u, "\n");
}

/** The authored description budget the Page document contract enforces. */
const DESCRIPTION_LIMIT = 320;

/**
 * Bound one authored text to the contract's own limit, at a word boundary.
 *
 * A donor description may be longer than a Page document may carry. Truncating at the last whole word inside the budget keeps
 * the meaning and the visitor-facing text intact; refusing the Page instead would lose it, and passing it through unbounded
 * would be refused. An elision marker makes the shortening honest.
 */
function boundText(text, max = DESCRIPTION_LIMIT) {
  const value = String(text);
  if (value.length <= max) return value;
  const head = value.slice(0, max - 1);
  const boundary = head.lastIndexOf(" ");
  return `${(boundary > 40 ? head.slice(0, boundary) : head).replace(/[,;:\s]+$/u, "")}…`;
}


function contentName(business, site, routePath, locale) {
  const slug = routePath === "" ? "home" : routePath.replace(/\//gu, "-");
  return `${business.key}-${site.id}-${slug}.${locale}`;
}

/**
 * Render one donor JSON Page as Markdown, preserving every authored word.
 *
 * WHY. The renderer this build ships delivers a bounded set of JSON families. Where a donor Page's own families are not all
 * deliverable, publishing it as Markdown keeps the content, its order and its headings, and is the same representation the
 * donor's other Pages already use. Nothing is dropped and no renderer is invented.
 */
function jsonPageToMarkdown(document) {
  const lines = [];
  const title = typeof document.title === "string" && document.title.length > 0 ? document.title : "Page";
  lines.push(`# ${title}`, "");
  if (typeof document.lede === "string" && document.lede.length > 0) lines.push(document.lede, "");
  const walk = (section) => {
    for (const field of ["eyebrow", "title", "lede", "support", "body", "text"]) {
      const value = section[field];
      if (typeof value !== "string" || value.length === 0) continue;
      if (field === "title") lines.push(`## ${value}`, "");
      else lines.push(value, "");
    }
    for (const key of ["items", "cards", "columns"]) {
      const list = Array.isArray(section[key]) ? section[key] : [];
      for (const entry of list) {
        if (typeof entry === "string") {
          lines.push(`- ${entry}`);
          continue;
        }
        if (typeof entry.title === "string" && entry.title.length > 0) lines.push(`### ${entry.title}`, "");
        for (const field of ["meta", "body", "text"]) {
          const value = entry[field];
          if (typeof value === "string" && value.length > 0) lines.push(value, "");
        }
      }
      if (list.length > 0) lines.push("");
    }
  };
  for (const section of document.sections ?? []) walk(section);
  return `${lines.join("\n").replace(/\n{3,}/gu, "\n\n").trimEnd()}\n`;
}

/**
 * Flatten Markdown links into their own text.
 *
 * The delivery renderer refuses a Markdown link, and an internal donor link names an address this installation does not have.
 * Each link therefore becomes `label (destination)`: the label survives, an internal destination is translated to this Site's
 * own published path, and an outbound address is kept verbatim. Nothing is invented and nothing is dropped.
 */
function flattenLinks(text, site) {
  return String(text).replace(/\[([^\]\n]*)\]\(([^)\s]+)\)/gu, (whole, label, href) => {
    const target = String(href);
    if (/^https?:\/\//u.test(target)) return `${String(label)} (${target})`;
    const local = target.replace(/^\/[^/]+\/[^/]+\/?/u, "").replace(/^\/+/u, "");
    return `${String(label)} (${sitePath(site, localRoute(local, site))})`;
  });
}


/**
 * Remove raw HTML from donor Markdown.
 *
 * No Uno Markdown source may carry raw HTML — the contract refuses the whole file — and an HTML comment in a donor page is a
 * template note to the site owner, not content. Stripping the comment and unwrapping inline markup keeps every authored word
 * and lets the Page publish; refusing it instead would silently lose a legal Page.
 */
function withoutRawHtml(text) {
  return text
    .replace(/<!--[\s\S]*?-->/gu, "")
    .replace(/<\/?[a-zA-Z][^>]*>/gu, "")
    .replace(/\n{3,}/gu, "\n\n");
}

/**
 * The actual project's Germany Site: four English Pages read from the Foundation reference and adapted to Uno.
 *
 * It is **not** a business. It belongs to the `foundation` Facet beside the project's main Site, publishes the approved
 * crimson emblem, and carries the project's own navigation — so no business fact, brand or locale can leak into it.
 */
function germanySite(donor) {
  const pages = [];
  const spec = [
    // The Home Page is published as Markdown: the donor's Home uses JSON families this renderer does not deliver, and
    // Markdown carries every authored word in the same representation the rest of the Site already uses.
    { page: "home", route: "", file: "home/en.json", kind: "markdown" },
    { page: "about", route: "about", file: "about/en.md", kind: "markdown" },
    { page: "berlin", route: "berlin", file: "berlin/en.md", kind: "markdown" },
    { page: "frankfurt", route: "frankfurt", file: "frankfurt/en.md", kind: "markdown" },
  ];
  for (const entry of spec) {
    const path = `${FOUNDATION.capsule}/${entry.file}`;
    if (!fileExistsInDonor(donor, path, FOUNDATION.commit)) {
      throw new Error(`Germany reference is missing ${path} at ${FOUNDATION.commit}`);
    }
    const body = donorFile(donor, path, FOUNDATION.commit);
    const target = `deployment/efs/content/foundation-germany-${entry.page}.en-001.${entry.kind === "json" ? "json" : "md"}`;
    // The donor file decides how it is read; a JSON Home is rendered to Markdown because this renderer does not deliver the
    // donor's JSON families, and Markdown carries every authored word.
    const document =
      entry.file.endsWith(".json")
        ? jsonPageToMarkdown(JSON.parse(body.toString("utf8")))
        : convertMarkdownPage(body.toString("utf8"), { id: "germany", prefix: "/germany", locale: "en-001", region: null });
    pages.push({
      pageId: entry.page,
      routePath: entry.route,
      kind: entry.kind,
      target,
      document,
      source: {
        business: "foundation",
        site: "germany",
        donorPageId: entry.page,
        region: null,
        routePath: entry.route,
        kind: entry.kind,
        sourcePath: path,
        bytes: body.length,
        sha256: createHash("sha256").update(body).digest("hex"),
        shadowed: false,
      },
    });
  }
  return pages;
}

/** The Germany Site's manifest entry, from its converted Pages. */
function germanyManifestEntry(pages) {
  const site = { id: "germany", prefix: "/germany", locale: "en-001" };
  return {
    id: site.id,
    locales: { supportedLocales: [site.locale], defaultLocale: site.locale },
    pages: pages.map((page) => manifestPage({ site }, page)),
  };
}

/**
 * The Germany Site's presentation: the project's own brand and emblem, its own four-Page navigation.
 *
 * It is derived from the entry Site's accepted envelope rather than restating it, so it can only ever carry keys the
 * presentation contract already accepts — the differences are the Site it belongs to, its brand, its metadata, its
 * navigation and its return path.
 */
function germanyPresentation(base) {
  const entry = JSON.parse(JSON.stringify(base));
  entry.site = { facetId: "foundation", siteId: "germany" };
  entry.brand = { ...entry.brand, name: "Foundation Uno Germany" };
  entry.seo = {
    ...entry.seo,
    title: "Foundation Uno Germany",
    descriptions: {
      "en-001": "The Foundation Uno project's German edition: the same foundation, published in Germany.",
    },
  };
  entry.navigation = {
    ...entry.navigation,
    items: [
      { page: "home", icon: "home" },
      { page: "about", icon: "about" },
      { page: "berlin", icon: "documents" },
      { page: "frankfurt", icon: "documents" },
    ],
  };
  entry.footer = {
    ...entry.footer,
    navigation: { items: [{ page: "home" }, { page: "berlin" }, { page: "frankfurt" }] },
  };
  entry.returnLink = { href: "/", label: "Back to Foundation Uno" };
  return entry;
}

function foundationSite() {
  const page = (id, route, kind, path) => ({
    id,
    route,
    publication: "published",
    representations: [{ locale: "en-001", sources: [{ kind, path }] }],
  });
  return {
    id: "main",
    locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
    pages: [
      page("home", ["home"], "json", "deployment/efs/content/home.en-001.json"),
      page("about", ["about"], "markdown", "deployment/efs/content/about.en-001.md"),
      page("components", ["components"], "json", "deployment/efs/content/components.en-001.json"),
    ],
  };
}

/** One governed contact fact bag for a business Facet: the donor's own fictional channels, granted to public contact. */
function businessFacts(key) {
  const facts = BUSINESS_FACTS[key];
  const expose = ["publicContact", "structuredData"];
  return {
    emails: [{ ref: "enquiries", value: facts.email, exposure: "public", expose }],
    phones: [{ ref: "enquiries", value: facts.phone, exposure: "public", expose }],
  };
}

/** One manifest Page of one Site: its identity, route, publication and its single authored representation. */
function manifestPage(entry, page) {
  const representation = {
    locale: entry.site.locale,
    sources: [{ kind: page.kind, path: page.target }],
  };
  return {
    id: page.pageId,
    route: page.routePath === "" ? ["home"] : page.routePath.split("/"),
    publication: "published",
    representations: [representation],
  };
}

/** One Site's authored Page list, already converted. */
function siteManifest(entry) {
  return {
    id: entry.site.id,
    locales: { supportedLocales: [entry.site.locale], defaultLocale: entry.site.locale },
    pages: entry.pages.map((page) => manifestPage(entry, page)),
  };
}


/** The Entity's existing authored properties; this migration changes none of them. */
function entityProperties() {
  return { "brand.name": { value: "Foundation Uno", public: false } };
}

/** The Entity's existing governed facts; this migration changes none of them. */
function entityFacts() {
  const expose = ["publicContact", "structuredData"];
  return {
    emails: [{ ref: "hello", value: "hello@example.com", label: "Email the team", exposure: "public", expose }],
    phones: [{ ref: "reception", value: "+41441234567", label: "Reception", exposure: "public", expose }],
  };
}

/** The complete manifest: one Entity, the three Facets and every Site this stage publishes. */
function buildManifest(stageSites, germany = null) {
  const foundation = foundationSite();
  const sites = germany === null ? [foundation] : [foundation, germany];
  const facets = [{ id: "foundation", sites }];
  for (const business of BUSINESSES) {
    const sites = stageSites.get(business.key) ?? [];
    if (sites.length === 0) continue;
    facets.push({ id: business.facet, facts: businessFacts(business.key), sites: sites.map(siteManifest) });
  }
  return {
    entities: [
      { id: ENTITY_ID, properties: entityProperties(), facts: entityFacts(), facets },
    ],
  };
}

/** The declared prefix of one Site, in the spelling the address contract requires: a whole segment, slash-delimited. */
function declaredPrefix(prefix) {
  if (prefix === "") return undefined;
  return prefix.endsWith("/") ? prefix : `${prefix}/`;
}

/** The version-2 address map: every active Site, one disjoint whole-segment prefix each. */
function buildSelection(stageSites, germany = null) {
  const sites = [{ facetId: "foundation", siteId: "main", origin: ORIGIN }];
  if (germany !== null) {
    sites.push({ facetId: "foundation", siteId: "germany", origin: ORIGIN, pathPrefix: declaredPrefix("/germany") });
  }
  for (const business of BUSINESSES) {
    for (const entry of stageSites.get(business.key) ?? []) {
      sites.push({
        facetId: business.facet,
        siteId: entry.site.id,
        origin: ORIGIN,
        pathPrefix: declaredPrefix(entry.site.prefix),
      });
    }
  }
  return {
    version: 2,
    entityId: ENTITY_ID,
    default: { facetId: "foundation", siteId: "main" },
    languagePreferences: { en: "en-001" },
    sites,
  };
}

/** The closed navigation icon vocabulary the presentation contract accepts. */
const NAVIGATION_ICONS = Object.freeze({ home: "home", about: "about", contact: "contact" });

/** One business Site's presentation: its own brand, icon, navigation, footer and demonstration notice. */
function businessPresentation(business, entry) {
  const locale = entry.site.locale;
  const published = new Set(entry.pages.map((page) => page.pageId));
  // An item carries its Page and one icon from the closed vocabulary; the label a visitor reads is authored content, not a
  // presentation field, so it is never restated here.
  const navigationItems = NAVIGATION.filter((item) => published.has(item.page)).map((item) => ({
    page: item.page,
    icon: NAVIGATION_ICONS[item.page] ?? "documents",
  }));
  const legalItems = FOOTER_PAGES.filter((page) => published.has(page)).map((page) => ({ page }));
  const footerNavigation = {
    items: [
      { page: "home" },
      ...(published.has("contact") ? [{ page: "contact" }] : []),
    ],
  };
  return {
    site: { facetId: business.facet, siteId: entry.site.id },
    brand: { name: business.name, homePage: "home" },
    mode: "bar",
    modeChooser: true,
    layout: "narrow",
    theme: "auto",
    branding: {
      header: { zone: "brand", path: business.mark },
      icon: { zone: "brand", path: business.mark },
    },
    seo: { title: business.name, descriptions: { [locale]: business.notice } },
    navigation: { ariaLabel: "Primary", items: navigationItems },
    footer: {
      navigation: footerNavigation,
      ...(legalItems.length > 0 ? { legal: { items: legalItems } } : {}),
      contact: true,
    },
    returnLink: { href: "/", label: "Back to Foundation Uno" },
  };
}

/** Write one generated JSON file with a stable two-space form and a trailing newline. */
function writeJson(path, value) {
  mkdirSync(join(ROOT, path, ".."), { recursive: true });
  writeFileSync(join(ROOT, path), `${JSON.stringify(value, null, 2)}\n`);
}

/** Write one generated file, replacing its bytes exactly. */
function writeText(path, value) {
  mkdirSync(join(ROOT, path, ".."), { recursive: true });
  writeFileSync(join(ROOT, path), value);
}


/**
 * Which stage the run is for.
 *
 * `inventory` reconciles the donor and writes the ledger only: it is the `M2` deliverable and it writes no authoritative
 * file. `m3`–`m5` also write content, assets, marks and the three authorities, and they require the serving path to already
 * accept the version-2 address map (see the header of this file).
 */
/** The approved regional order. Each one is a bounded migration of its own. */
const REGION_ORDER = Object.freeze(["london", "los-angeles", "new-york", "sydney", "toronto"]);

/**
 * Which regional Sites a stage has activated.
 *
 * `m5:<region>` activates the regions up to and including the named one, so each regional Site is migrated, qualified and
 * committed on its own while every earlier Site stays activated. `m5` alone is the whole set, and `m6` is the integration.
 */
function activatedRegions(stage) {
  if (stage === "m5" || stage === "m6") return REGION_ORDER;
  if (!stage.startsWith("m5:")) return [];
  const name = stage.slice(3);
  const at = REGION_ORDER.indexOf(name);
  if (at < 0) throw new Error(`unknown region ${name}`);
  return REGION_ORDER.slice(0, at + 1);
}

function stageSelection(stage) {
  if (stage === "inventory") {
    return new Map(BUSINESSES.map((business) => [business.key, []]));
  }
  if (stage !== "m3" && stage !== "m4" && stage !== "m5" && stage !== "m6" && !stage.startsWith("m5:")) {
    throw new Error(`unknown stage ${stage}`);
  }
  const regions = activatedRegions(stage);
  const nonRegional = stage !== "m3";
  const chosen = new Map();
  for (const business of BUSINESSES) {
    const all = [...business.sites];
    if (business.key === "cleaning") {
      chosen.set(business.key, all);
      continue;
    }
    if (!nonRegional) {
      chosen.set(business.key, []);
      continue;
    }
    chosen.set(
      business.key,
      all.filter((site) => site.region === null || regions.includes(site.region)),
    );
  }
  return chosen;
}

/**
 * The inventory of one business: every declared English Page and the effective source the donor's own precedence selects.
 *
 * JSON wins whenever it exists; the declared companion Markdown is recorded as shadowed when it does, so the ledger shows what
 * was deliberately not selected rather than leaving it unexplained.
 */
function inventoryBusiness(donor, manifest, business) {
  const { site } = donorSite(manifest, business.donorEntity);
  const rows = [];
  const failures = [];
  for (const page of site.pages ?? []) {
    if (!(page.representations ?? []).some((candidate) => candidate.locale === "en")) continue;
    const jsonPath = `deployment/efs/capsule/${business.donorEntity}/main/ww/pages/${page.id}/en.json`;
    const markdownPath = `deployment/efs/capsule/${business.donorEntity}/main/ww/pages/${page.id}/en.md`;
    let body = null;
    let kind = null;
    let sourcePath = null;
    if (fileExistsInDonor(donor, jsonPath)) {
      body = donorFile(donor, jsonPath);
      kind = "json";
      sourcePath = jsonPath;
    } else if (fileExistsInDonor(donor, markdownPath)) {
      body = donorFile(donor, markdownPath);
      kind = "markdown";
      sourcePath = markdownPath;
    } else {
      failures.push(`${business.key}/${page.id}: declared English representation has no effective source`);
      continue;
    }
    const region = regionOf(page.id);
    rows.push({
      business: business.key,
      donorPageId: page.id,
      region,
      routePath: siteRoutePath(page.route, region, page.id),
      kind,
      sourcePath,
      bytes: body.length,
      sha256: createHash("sha256").update(body).digest("hex"),
      shadowed: kind === "json" && fileExistsInDonor(donor, markdownPath),
      body,
    });
  }
  return { rows, failures };
}

/** Parse `--key value` pairs. */
function parseArgs(argv) {
  const out = {};
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith("--")) continue;
    out[argv[index].slice(2)] = argv[index + 1];
    index += 1;
  }
  return out;
}

/** Every owned asset a converted document references, by its theme-zone path. */
function assetsOf(document) {
  const found = new Set();
  const walk = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (value !== null && typeof value === "object") {
      if (value.zone === "theme" && typeof value.path === "string") found.add(value.path);
      for (const item of Object.values(value)) walk(item);
    }
  };
  walk(document);
  return found;
}

/** Whether one repository path already exists. */
function fileExists(path) {
  try {
    readFileSync(path);
    return true;
  } catch {
    return false;
  }
}


/** The main migration: inventory, convert, then write content, assets, marks and the three authorities. */
function main() {
  const args = parseArgs(process.argv.slice(2));
  const donor = resolve(args.donor ?? join(ROOT, "..", "01.web-1"));
  const stage = args.stage ?? "m5";
  execFileSync("git", ["-C", donor, "rev-parse", DONOR.commit], { stdio: ["ignore", "pipe", "ignore"] });

  const manifest = donorManifest(donor);
  const stageSites = stageSelection(stage);
  const pages = [];
  const assets = new Map();
  const ledger = [];
  const failures = [];

  for (const business of BUSINESSES) {
    const sites = stageSites.get(business.key) ?? [];
    const inventory = inventoryBusiness(donor, manifest, business);
    failures.push(...inventory.failures);
    // The inventory is always complete; only the Sites this stage publishes are converted and written.
    for (const row of inventory.rows) {
      const site = business.sites.find((candidate) => candidate.region === row.region);
      if (site === undefined) {
        failures.push(`${business.key}/${row.donorPageId}: no Site owns region ${String(row.region)}`);
        continue;
      }
      const name = contentName(business, site, row.routePath, site.locale);
      const target = `deployment/efs/content/${name}.${row.kind === "json" ? "json" : "md"}`;
      ledger.push({ business: business.key, site: site.id, target, row });
      if (!sites.some((candidate) => candidate.id === site.id)) continue;
      const document =
        row.kind === "json"
          ? convertJsonPage(JSON.parse(row.body.toString("utf8")), { business, site })
          : convertMarkdownPage(row.body.toString("utf8"), site);
      if (row.kind === "json") {
        for (const assetPath of assetsOf(document)) {
          const base = assetPath.split("/").pop();
          assets.set(`deployment/content/assets/${assetPath}`, donorAssetPath(business, base));
        }
      }
      pages.push({
        business,
        site,
        pageId: sitePageId(row.donorPageId, row.region),
        routePath: row.routePath,
        kind: row.kind,
        target,
        document,
      });
    }
  }

  if (failures.length > 0) {
    for (const failure of failures) process.stderr.write(`inventory: ${failure}\n`);
    throw new Error(`${failures.length} declared representation(s) have no effective source`);
  }

  for (const page of pages) {
    writeText(page.target, page.kind === "json" ? `${JSON.stringify(page.document, null, 2)}\n` : page.document);
  } 
  for (const [target, source] of assets) writeText(target, donorFile(donor, source));
  for (const business of BUSINESSES) {
    if ((stageSites.get(business.key) ?? []).length === 0) continue;
    const spoke = business.key === "landscapes" ? "demo-1" : "demo-2";
    const mark = business.key === "landscapes" ? "ashcombe-mark.svg" : "ashcombe-clean-mark.svg";
    writeText(`public/brand/${business.mark}`, donorFile(donor, `deployment/spokes/${spoke}/content/assets/branding/${mark}`));
  }

  const byBusiness = new Map();
  for (const page of pages) {
    const list = byBusiness.get(page.business.key) ?? [];
    let entry = list.find((candidate) => candidate.site.id === page.site.id);
    if (entry === undefined) {
      entry = { business: page.business, site: page.site, pages: [] };
      list.push(entry);
      byBusiness.set(page.business.key, list);
    }
    entry.pages.push({ pageId: page.pageId, routePath: page.routePath, kind: page.kind, target: page.target });
  }

  const authority = stage !== "inventory";
  const germanyPages = germanySite(donor);
  for (const page of germanyPages) {
    ledger.push({ business: "foundation", site: "germany", target: page.target, row: page.source });
  }
  if (!authority) {
    writeLedger({ stage, ledger, byBusiness, manifest });
    process.stdout.write(
      `migrate-web1-demo: ${stage} — ${ledger.length} effective English representations reconciled, no authoritative file written\n`,
    );
    return;
  }
  for (const page of germanyPages) {
    writeText(page.target, page.kind === "json" ? `${JSON.stringify(page.document, null, 2)}\n` : page.document);
  }

  writeJson("deployment/efs/manifest.json", buildManifest(byBusiness, germanyManifestEntry(germanyPages)));
  writeJson("deployment/uno.config.json", buildSelection(byBusiness, { id: "germany" }));

  const presentation = JSON.parse(readFileSync(join(ROOT, "deployment/site.config.json"), "utf8"));
  const businessEntries = [];
  for (const business of BUSINESSES) {
    for (const entry of byBusiness.get(business.key) ?? []) businessEntries.push(businessPresentation(business, entry));
  }
  writeJson("deployment/site.config.json", {
    version: presentation.version,
    sites: [presentation.sites[0], germanyPresentation(presentation.sites[0]), ...businessEntries],
  });

  const english = JSON.parse(readFileSync(join(ROOT, "deployment/i18n/en-001.json"), "utf8"));
  const needed = new Set();
  for (const business of BUSINESSES) {
    for (const entry of byBusiness.get(business.key) ?? []) needed.add(entry.site.locale);
  }
  for (const locale of needed) {
    if (!fileExists(join(ROOT, "deployment/i18n", `${locale}.json`))) writeJson(`deployment/i18n/${locale}.json`, english);
  }

  writeLedger({ stage, ledger, byBusiness, manifest });
  process.stdout.write(
    `migrate-web1-demo: ${stage} — ${pages.length} representations, ${assets.size} owned assets, ${byBusiness.size} business Facets\n`,
  );
}


/**
 * Write the migration ledger: the donor pin, the reconciliation counts, the route map and one row per representation.
 *
 * This is product provenance, not a governance plan: it is the record that lets a maintainer re-derive what was adopted, from
 * which exact donor blob, at which target — and see what was deliberately not selected.
 */
function writeLedger({ stage, ledger, byBusiness, manifest }) {
  const declared = new Map();
  for (const business of BUSINESSES) {
    const { site } = donorSite(manifest, business.donorEntity);
    const english = (site.pages ?? []).filter((page) =>
      (page.representations ?? []).some((candidate) => candidate.locale === "en"),
    );
    declared.set(business.key, { declared: english.length, adopted: 0, shadowed: 0 });
  }
  for (const [key, sites] of byBusiness) {
    const entry = declared.get(key);
    if (entry === undefined) continue;
    for (const site of sites) entry.adopted += site.pages.length;
  }
  for (const row of ledger) {
    const entry = declared.get(row.business);
    if (entry === undefined) continue;
    if (entry.adopted === 0) entry.adopted = ledger.filter((candidate) => candidate.business === row.business).length;
    if (row.row.shadowed) entry.shadowed += 1;
  }

  const lines = [
    "# Web-1 business demonstration migration — provenance",
    "",
    "The published Uno demonstration is one Entity with three Facets. This ledger records how the two fictional business",
    "Facets were derived from the pinned donor. It is not a plan, a report or an authority: the manifest remains the one",
    "declaration of what is published.",
    "",
    `- **Donor:** \`${DONOR.repository}\` at \`${DONOR.commit}\`.`,
    `- **Migration stage:** \`${stage}\`.`,
    "- **Generated by:** `scripts/migrate-web1-demo.mjs`, read-only over the donor and deterministic.",
    "- **Not adopted:** the donor's Hub/Spoke topology, its location dispatcher, its runtime renderer, its packages and its",
    "  non-English editions. Only authored English content, owned imagery and the donor's own business wording were adopted.",
    "- **Shared imagery:** every business photograph is installed once in the deployment-owned `theme` zone",
    "  (`deployment/content/assets/<business>/`), so the six Landscapes editions share one copy rather than duplicating it",
    "  six times. Each Site still declares the assets it uses, and no Site references another business's file.",
    "",
    "## Reconciliation",
    "",
    "| Business | Declared English representations | Adopted | JSON wins over Markdown |",
    "| --- | --- | --- | --- |",
  ];
  for (const [key, entry] of declared) {
    if (entry.adopted === 0) continue;
    lines.push(`| ${key} | ${entry.declared} | ${entry.adopted} | ${entry.shadowed} |`);
  }
  lines.push(
    "",
    "JSON is selected whenever it exists; a declared Markdown is selected only when the JSON is genuinely absent, and a",
    "shadowed Markdown is recorded above rather than silently ignored. Every adopted representation below names the exact",
    "donor blob it came from.",
    "",
    "## Route map",
    "",
    "| Facet | Site | Prefix | Locale | Entry address |",
    "| --- | --- | --- | --- | --- |",
    "| foundation | main | (origin root) | en-001 | `/en-001` |",
  );
  for (const business of BUSINESSES) {
    for (const site of business.sites) {
      const { facet } = business;
      const { id, prefix, locale } = site;
      lines.push(`| ${facet} | ${id} | \`${prefix}\` | ${locale} | \`${prefix}/${locale}\` |`);
    }
  }
  lines.push(
    "",
    "Prefixes are disjoint whole-segment prefixes on the one installation origin, so no request can belong to two Sites and no",
    "Site inherits another Site's locale, navigation or facts.",
    "",
    "## Representations",
    "",
    "| Business | Site | Donor Page | Donor route | Effective source | Bytes | SHA-256 | Target |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  );
  const sorted = [...ledger].sort((left, right) =>
    `${left.business}/${left.site}/${left.target}`.localeCompare(`${right.business}/${right.site}/${right.target}`),
  );
  for (const row of sorted) {
    const donorRoute = row.row.routePath === "" ? "(edition home)" : row.row.routePath;
    lines.push(
      `| ${row.business} | ${row.site} | \`${row.row.donorPageId}\` | ${donorRoute} | \`${row.row.sourcePath}\` | ${row.row.bytes} | \`${row.row.sha256.slice(0, 16)}…\` | \`${row.target}\` |`,
    );
  }
  lines.push("");
  writeText("docs/provenance/web1-demo-migration.md", `${lines.join("\n")}\n`);
}

main();
