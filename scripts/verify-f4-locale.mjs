/**
 * Foundation Uno — the localization proof (`F4`).
 *
 * WHAT THIS IS. One deterministic gate that drives a real production build over real HTTP and checks the three things a dictionary architecture must
 * get right: that the interface copy of a Page is the copy of *its* locale, that a Site can reword its own copy without becoming a second authority,
 * and that a missing, malformed or unlisted representation is answered honestly rather than by borrowing another language.
 *
 * THE FIXTURES ARE THE PRODUCT'S OWN SHAPES. The German locale is added exactly as an adopter would add one — a declaration, a representation, a
 * dictionary — and every fixture is removed again in an unconditional `finally` with a digest per file. Nothing is fetched: only the local server is
 * contacted.
 *
 * WHY IT ALSO READS THE RESOLVER DIRECTLY. A page cannot show *which* of the three answers it received. The reader is therefore called in-process as
 * well, so a fallback is asserted as a fact (`source: "default"`, `source: "reference"`) and a malformed file is asserted as a bounded diagnostic that
 * names the file.
 */
import { registerHooks } from "node:module";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";

import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const ROOT = resolve(import.meta.dirname, "..");
const HOST = "127.0.0.1";
const CANONICAL_HOST = "uno-starter.example";
const READY_TIMEOUT_MS = 90_000;
const REQUEST_TIMEOUT_MS = 30_000;

const CONTENT = join(ROOT, "deployment", "efs", "content");
const MANIFEST = join(ROOT, "deployment", "efs", "manifest.json");
const SELECTION = join(ROOT, "deployment", "uno.config.json");
const SITE_CONFIG = join(ROOT, "deployment", "site.config.json");
const DICTIONARY_DIRECTORY = join(ROOT, "deployment", "i18n");
const OVERRIDE_DIRECTORY = join(DICTIONARY_DIRECTORY, "sites", "foundation", "main");
const GERMAN_DICTIONARY = join(DICTIONARY_DIRECTORY, "de-ch.json");
const GERMAN_HOME = join(CONTENT, "home.de-ch.json");
const GERMAN_ABOUT = join(CONTENT, "about.de-ch.md");

const report = { passed: 0, failed: 0, lines: [] };
function check(label, condition, detail = "") {
  if (condition) {
    report.passed += 1;
    report.lines.push(`  ok   ${label}`);
    return;
  }
  report.failed += 1;
  report.lines.push(`  FAIL ${label}${detail === "" ? "" : ` — ${detail}`}`);
}

const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** Write one fixture and remember how to undo it, whatever happens next. */
function install(path, bytes) {
  const existed = existsSync(path) ? readFileSync(path) : null;
  writeFileSync(path, bytes);
  return () => {
    if (existed === null) {
      rmSync(path, { force: true });
      return;
    }
    writeFileSync(path, existed);
  };
}

/** Write one fixture into a directory that may not exist yet, and remove the file afterwards. */
function installInDirectory(directory, path, bytes) {
  mkdirSync(directory, { recursive: true });
  const existed = existsSync(path) ? readFileSync(path) : null;
  writeFileSync(path, bytes);
  return () => {
    if (existed === null) {
      rmSync(path, { force: true });
      return;
    }
    writeFileSync(path, existed);
  };
}

function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once("error", fail);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => done(port));
    });
  });
}

async function startServer(port) {
  const child = spawn(
    process.execPath,
    [join(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", HOST, "-p", String(port)],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NODE_ENV: "production" }, windowsHide: true },
  );
  let output = "";
  child.stdout.on("data", (chunk) => (output += String(chunk)));
  child.stderr.on("data", (chunk) => (output += String(chunk)));
  const started = Date.now();
  for (;;) {
    if (Date.now() - started > READY_TIMEOUT_MS) throw new Error(`server did not start: ${output.slice(-2000)}`);
    try {
      const response = await fetch(`http://${HOST}:${port}/`, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (response.status < 500) {
        await response.text();
        return { base: `http://${HOST}:${port}`, stop: () => child.kill() };
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
}

/** One request as the canonical authority sees it, with the headers a visitor may carry. */
async function get(base, path, headers = {}) {
  return fetch(`${base}${path}`, {
    headers: { host: CANONICAL_HOST, ...headers },
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}


/** The complete German dictionary the fixture installs. Authored text, one key per catalogue entry, placeholders preserved. */
const GERMAN = {
  "a11y.skipToContent": "Zum Hauptinhalt springen",
  "nav.primary": "Hauptnavigation",
  "language.label": "Sprache",
  "language.name": "Deutsch",
  "language.current": "Aktuelle Sprache",
  "language.preferred": "Ihre frühere Auswahl",
  "carousel.label": "Bildergalerie",
  "carousel.previous": "Vorheriges Bild",
  "carousel.next": "Nächstes Bild",
  "carousel.position": "Bild {index} von {count}",
  "video.activate": "Video von {provider} laden",
  "video.openOn": "Auf {provider} öffnen",
  "video.unload": "Video entladen",
  "video.restricted":
    "Falls der Player nicht startet, kann {provider} die Wiedergabe eingeschränkt haben, eine Anmeldung verlangen oder das Netzwerk nicht erreichbar sein. Uno kann nicht bestätigen, ob das Video tatsächlich abgespielt wurde.",
  "video.consent":
    "Dieses Video wird von {provider} bereitgestellt. Beim Laden verbindet sich Ihr Browser mit {provider}; dabei können Ihre Adresse und Geräteinformationen übermittelt werden.",
  "contact.formHeading": "Nachricht senden",
  "contact.labelName": "Name",
  "contact.labelEmail": "E-Mail",
  "contact.labelSubject": "Betreff",
  "contact.labelMessage": "Nachricht",
  "contact.requiredHint": "Erforderlich.",
  "contact.lengthHint": "Bis zu {count} Zeichen.",
  "contact.submit": "Nachricht senden",
  "contact.sending": "Die Nachricht wird jetzt gesendet.",
  "contact.statusInvalid": "Einige Felder brauchen Aufmerksamkeit, bevor gesendet werden kann.",
  "contact.summaryHeading": "Diese Felder prüfen",
  "contact.statusOff": "Der Versand ist ausgeschaltet. Nichts von dem hier Eingetragenen wird gesendet oder gespeichert.",
  "contact.statusUnavailable": "Nachrichten sind derzeit nicht verfügbar. Es wurde nichts gesendet.",
  "contact.statusNotSent": "Diese Nachricht wurde nicht gesendet. Es wurde nichts gespeichert.",
  "contact.statusOfflineAccepted": "Diese Demonstration hat das Formular angenommen, aber keine Nachricht gesendet.",
  "contact.statusProviderAccepted": "Die Nachricht wurde an den Maildienst übergeben. Der Empfang ist nicht bestätigt.",
  "contact.statusRefused": "Der Maildienst hat diese Nachricht abgelehnt. Es wurde nichts gesendet.",
  "contact.statusAmbiguous": "Das Ergebnis ist unbekannt. Die Nachricht wurde möglicherweise nicht gesendet; bitte später erneut versuchen.",
  "contact.fieldRequired": "braucht einen Wert",
  "contact.fieldEmailInvalid": "braucht eine Adresse der Form name@beispiel.ch",
  "contact.fieldTooLong": "ist zu lang",
  "contact.honeypot": "Webseite",
  "contact.labelPhone": "Telefon",
  "notFound.title": "Seite nicht gefunden",
  "notFound.body": "Diese Adresse gehört nicht zur veröffentlichten Website. An ihr ist nichts verfasst, ausgewählt oder ausgeliefert.",
  "notFound.home": "Zur Startseite",
  "error.title": "Diese Seite konnte nicht angezeigt werden",
  "error.body": "Beim Aufbereiten dieser Seite ist etwas fehlgeschlagen. Es wurde nichts verändert.",
  "error.retry": "Erneut versuchen",

  "footer.nav": "Fusszeile",
  "footer.legal": "Rechtliches",
  "footer.contact": "Kontakt",
  "theme.label": "Farbschema",
  "theme.light": "Hell",
  "theme.dark": "Dunkel",
  "theme.auto": "System",
  "business.heading": "Geschäftsangaben",
  "business.hours": "Öffnungszeiten",
  "business.timeZone": "Zeitzone",
  "business.exceptional": "Sonderöffnungszeiten",
  "business.social": "Anderswo",
  "business.closed": "Geschlossen",
  "layout.label": "Lesebreite",
  "business.locations": "Standorte",
  "business.directions": "Wegbeschreibung",
  "layout.narrow": "Schmal",
  "layout.wide": "Breit",  "error.home": "Zur Startseite",
};

/** The German About representation the fixture installs. */
const GERMAN_ABOUT_MARKDOWN = [
  "# Über diesen Starter",
  "",
  "Foundation Uno ist ein neutrales, eigenständig betreibbares Fundament für Websites. Diese Beispielinstallation ist ein Platzhalter und keine reale Organisation.",
  "",
  "## Was dieses Beispiel zeigt",
  "",
  "- Eine Entität besitzt eine ausgewählte öffentliche Site.",
  "- Seiten erklären ihre Sprachfassungen selbst, statt eine Annahme zu erben.",
  "",
].join("\n");

/** The German Home representation: a page whose chrome, media controls and contact notice must all speak German. */
const GERMAN_HOME_DOCUMENT = {
  version: 1,
  title: "Startseite",
  description: "Eine deutsche Startseite mit Galerie, externem Video und dem ausgeschalteten Kontaktformular.",
  sections: [
    {
      id: "intro",
      module: "content.prose",
      props: {
        text: "Diese Seite existiert, damit die Sprache der Benutzeroberfläche an echten Bedienelementen geprüft werden kann.",
      },
    },
    {
      id: "gallery",
      module: "media.carousel",
      props: {
        label: "Zwei Beispielbilder",
        items: [
          { asset: { zone: "page", path: "wo078-family-plate.png" }, alt: "Erstes Beispielbild" },
          { asset: { zone: "page", path: "wo078-family-plate.png" }, alt: "Zweites Beispielbild" },
        ],
      },
    },
    {
      id: "talk",
      module: "media.video",
      props: { source: "external", provider: "youtube", videoId: "dQw4w9WgXcQ", title: "Ein externes Beispielvideo" },
    },
    {
      id: "enquiry",
      module: "interaction.contact",
      props: { fields: ["name", "email", "message"] },
    },
  ],
};

/** The manifest fixture: the committed declaration with one German representation of Home and About added. */
function germanManifest(manifest) {
  const derived = JSON.parse(JSON.stringify(manifest));
  for (const entity of derived.entities) {
    for (const facet of entity.facets) {
      for (const site of facet.sites) {
        if (!site.locales.supportedLocales.includes("de-CH")) site.locales.supportedLocales.push("de-CH");
        for (const page of site.pages) {
          if (page.id !== "home" && page.id !== "about") continue;
          page.representations.push({
            locale: "de-CH",
            sources: [
              page.id === "home"
                ? { kind: "json", path: "deployment/efs/content/home.de-ch.json" }
                : { kind: "markdown", path: "deployment/efs/content/about.de-ch.md" },
            ],
          });
        }
      }
    }
  }
  return derived;
}

/** The HTML text of one attribute's value, decoded, or `null`. */
function attr(html, pattern) {
  const match = pattern.exec(html);
  if (match === null) return null;
  const raw = match[1] ?? "";
  return raw
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

/**
 * Every offered language representation in one document, with the attributes that make it truthful.
 *
 * `F5`: a language choice is a **submission**, not a link — a preference is state, and a link a prefetcher or a crawler could follow must not set one. So
 * the destination is the submitting form's `action`, the label is its button's text, and the language is the button's own `lang`. The assertions are
 * unchanged in substance: one entry per other representation, naming the same Page in its own language.
 */
function languageLinks(html) {
  const links = [];
  for (const [whole] of html.matchAll(/<form[^>]*>[\s\S]*?<\/form>/gu)) {
    // The control must be inside *this* form: a lazy span across two forms would pair one form's destination with another form's button.
    if (!whole.includes("data-uno-language-choice=")) continue;
    const form = whole.slice(0, whole.indexOf(">") + 1);
    const button = /<button[^>]*>/u.exec(whole)?.[0] ?? "";
    links.push({
      tag: whole,
      form,
      href: attr(form, /action="([^"]*)"/u),
      hreflang: attr(button, /hreflang="([^"]*)"/iu),
      lang: attr(button, /lang="([^"]*)"/u),
      preferred: /data-uno-preferred="true"/u.test(button),
      label: (whole.match(/<button[^>]*>[\s\S]*?<\/button>/u)?.[0] ?? "").replace(/^<button[^>]*>|<\/button>$/gu, "").trim(),
      submit: /method="post"/iu.test(form),
    });
  }
  return links;
}

/** The one JSON-LD graph of a document, parsed the way a crawler parses it. */
function graphOf(html) {
  const payload = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/u)?.[1];
  return payload === undefined ? null : JSON.parse(payload);
}


async function main() {
  const root = ROOT;
  const port = await freePort();
  const restores = [];
  const restore = (undo) => restores.push(undo);
  const digests = {
    manifest: digest(MANIFEST),
    selection: digest(SELECTION),
    home: digest(join(CONTENT, "home.en-001.json")),
    about: digest(join(CONTENT, "about.en-001.md")),
    presentation: digest(SITE_CONFIG),
  };

  const dictionaries = await import("../src/config/uno-dictionaries.ts");
  const ask = (localeTag, defaultLocale) =>
    dictionaries.readUnoServingDictionary({ facetId: "foundation", siteId: "main", localeTag, defaultLocale, root });

  try {
    // ---- 1. The committed installation: one authored locale, no override, no diagnostic.
    dictionaries.resetUnoDictionaryCache();
    const committed = ask("en-001", "en-001");
    check("F4_READER the committed installation authors a dictionary for its one locale", committed.source === "exact", committed.source);
    check("F4_READER the authored dictionary is the one that answers", committed.localeTag === "en-001");
    check("F4_READER no Site override exists in the committed installation", committed.siteOverride === false);
    check(
      "F4_READER the committed dictionaries load without a diagnostic",
      dictionaries.readUnoDictionaryDiagnostics().length === 0,
      JSON.stringify(dictionaries.readUnoDictionaryDiagnostics()),
    );
    check(
      "F4_READER the authored locales are listed",
      JSON.stringify(dictionaries.listUnoDictionaryLocales(root)) === '["en-001"]',
      JSON.stringify(dictionaries.listUnoDictionaryLocales(root)),
    );

    // `F6.8`: an unauthored locale is **not** answered by a default written in another language. English chrome on a German Page is
    // indistinguishable from an authored translation, so the answer is `unavailable` and the Page is refused instead.
    const missing = ask("de-CH", "en-001");
    check("F4_READER an unauthored locale in another language is not answered by the declared default", missing.ok === false, JSON.stringify(missing));
    check(
      "F4_READER the refusal names the requested locale and the declared default",
      missing.ok === false && missing.requestedLocaleTag === "de-ch" && missing.defaultLocale === "en-001",
      JSON.stringify(missing),
    );
    check("F4_READER a near-miss language never borrows a dictionary from another language", ask("de", "en-001").ok === false);

    // ---- 2. A malformed dictionary is a bounded diagnostic, and the Page is refused rather than served in another language.
    const malformed = { ...GERMAN };
    delete malformed["carousel.next"];
    restore(install(GERMAN_DICTIONARY, `${JSON.stringify(malformed, null, 2)}\n`));
    dictionaries.resetUnoDictionaryCache();
    check("F4_MALFORMED a dictionary missing a key is refused", ask("de-CH", "en-001").ok === false);
    const diagnostic = dictionaries.readUnoDictionaryDiagnostics().find((entry) => entry.file === "deployment/i18n/de-ch.json");
    check("F4_MALFORMED the diagnostic names the file", diagnostic !== undefined, JSON.stringify(dictionaries.readUnoDictionaryDiagnostics()));
    check(
      "F4_MALFORMED the diagnostic names the missing key",
      diagnostic?.reason === "i18n:missing-key" && diagnostic?.key === "carousel.next",
      JSON.stringify(diagnostic),
    );
    // A refusal is a refusal: the malformed file contributes nothing, not even the keys it did supply.
    const partial = ask("de-CH", "en-001");
    check(
      "F4_MALFORMED a refused dictionary publishes no partial copy",
      partial.ok === false && !("dictionary" in partial),
      JSON.stringify(partial),
    );

    // ---- 3. A complete dictionary plus one Site override.
    restore(install(GERMAN_DICTIONARY, `${JSON.stringify(GERMAN, null, 2)}\n`));
    restore(
      installInDirectory(
        OVERRIDE_DIRECTORY,
        join(OVERRIDE_DIRECTORY, "de-ch.json"),
        `${JSON.stringify({ "carousel.next": "Weiterblättern" }, null, 2)}\n`,
      ),
    );
    dictionaries.resetUnoDictionaryCache();
    const overridden = ask("de-CH", "en-001");
    check("F4_OVERRIDE the German dictionary answers exactly", overridden.source === "exact", overridden.source);
    check("F4_OVERRIDE the Site override is reported", overridden.siteOverride === true);
    check("F4_OVERRIDE the overridden key is the Site's own wording", overridden.dictionary["carousel.next"] === "Weiterblättern");
    check(
      "F4_OVERRIDE every other key is the shared German dictionary",
      overridden.dictionary["carousel.previous"] === GERMAN["carousel.previous"] &&
        overridden.dictionary["notFound.title"] === GERMAN["notFound.title"],
    );

    // `F6.8`: the substitution that remains legitimate — a declared default **in the Page's own language** answers an unauthored
    // regional locale, and says which locale actually answered. Nothing is inferred from the language name itself: `de-AT` gets
    // `de-ch`'s words only because the Site declared `de-CH` as its default, and `it-IT` gets nothing at all.
    const regional = ask("de-AT", "de-CH");
    check("F4_FALLBACK a same-language default answers an unauthored regional locale", regional.ok === true && regional.source === "default", JSON.stringify(regional).slice(0, 120));
    check("F4_FALLBACK the answer names the locale it is written in", regional.ok === true && regional.localeTag === "de-ch");
    check("F4_FALLBACK a third language is still refused rather than guessed", ask("it-IT", "de-CH").ok === false);
    check("F4_FALLBACK an exact locale is never reported as a substitution", ask("de-CH", "de-CH").source === "exact");

    // ---- 3b. `F6.8`: the migration path for an older dictionary. The audit names, per file, the exact keys an operator must add — and
    // it is the same catalogue the runtime validates against, so it cannot disagree with the refusal an operator is looking at.
    const catalogue = await import("../src/core/i18n/uno-dictionary.ts");
    const audit = (await import("./uno-i18n-migration.mjs")).auditUnoDictionaries;
    const keys = Object.keys(catalogue.UNO_DICTIONARY_CATALOGUE);
    const current = audit({ root, keys });
    check(
      "F4_MIGRATION the catalogue the audit measures against is the runtime catalogue",
      current.catalogueSize === keys.length && keys.includes("contact.labelPhone"),
      `${current.catalogueSize}`,
    );
    check(
      "F4_MIGRATION every authored dictionary and override in this installation is complete",
      current.complete === true,
      JSON.stringify(current.files.filter((file) => !file.complete)),
    );
    check(
      "F4_MIGRATION the committed starter dictionary is audited by its own relative path",
      current.files.some((file) => file.file === "deployment/i18n/en-001.json" && file.complete),
      JSON.stringify(current.files.map((file) => file.file)),
    );
    // The stale dictionary an upgrade produces: the audit reports exactly the key that was added since it was written, so the operator
    // is told what to supply instead of being left with a refused Page and no diagnostic.
    const stale = { ...GERMAN };
    delete stale["contact.labelPhone"];
    restore(install(GERMAN_DICTIONARY, `${JSON.stringify(stale, null, 2)}\n`));
    const staleAudit = audit({ root, keys });
    const germanAudit = staleAudit.files.find((file) => file.file === "deployment/i18n/de-ch.json");
    check(
      "F4_MIGRATION an older dictionary is reported incomplete, naming the one key it lacks",
      staleAudit.complete === false &&
        germanAudit?.complete === false &&
        JSON.stringify(germanAudit?.missing) === '["contact.labelPhone"]',
      JSON.stringify(germanAudit),
    );
    check("F4_MIGRATION no invented word is offered for a missing key", JSON.stringify(germanAudit ?? {}).includes("missing"));
    // Restore the complete German dictionary for the phases that follow.
    restore(install(GERMAN_DICTIONARY, `${JSON.stringify(GERMAN, null, 2)}\n`));
    dictionaries.resetUnoDictionaryCache();

    // ---- 4. The product, over HTTP: first in the committed, one-locale installation.
    let server = await startServer(port);
    try {
      const english = await get(server.base, "/en-001");
      const englishHtml = await english.text();
      check("F4_HTTP the committed Page serves", english.status === 200, String(english.status));
      check("F4_HTTP the skip affordance is the authored English dictionary string", englishHtml.includes(">Skip to main content<"));
      check("F4_HTTP one published locale means no language control at all", !englishHtml.includes('class="uno-language"'));
      check("F4_HTTP an authored navigation label stays authoritative", englishHtml.includes('aria-label="Primary"'));
      const englishGraph = graphOf(englishHtml);
      const organization = englishGraph?.["@graph"]?.find((node) => node["@type"] === "Organization");
      check(
        "F4_HTTP the graph identity is the Site root under this authority",
        englishGraph?.["@graph"]?.[0]?.["@id"] === "https://uno-starter.example/#website",
        String(englishGraph?.["@graph"]?.[0]?.["@id"]),
      );
      check("F4_HTTP a telephone without an extension states none", organization?.telephone === "+41441234567", String(organization?.telephone));

    } finally {
      server.stop();
    }

    // The two-locale declaration: German representations of Home and About, a declared short-locale mapping, and a German default.
    {
      const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
      const german = germanManifest(manifest);
      for (const entity of german.entities) {
        for (const facet of entity.facets) {
          for (const site of facet.sites) site.locales.defaultLocale = "de-CH";
        }
      }
      restore(install(MANIFEST, `${JSON.stringify(german, null, 2)}\n`));
      restore(install(GERMAN_HOME, `${JSON.stringify(GERMAN_HOME_DOCUMENT, null, 2)}\n`));
      restore(install(GERMAN_ABOUT, GERMAN_ABOUT_MARKDOWN));
      const selection = JSON.parse(readFileSync(SELECTION, "utf8"));
      restore(
        install(
          SELECTION,
          `${JSON.stringify({ ...selection, languagePreferences: { ...selection.languagePreferences, de: "de-CH" } }, null, 2)}\n`,
        ),
      );
      // The committed presentation authors `ariaLabel: "Primary"`. Removing it for the two-locale phase proves the fallback: with no authored
      // label, the served locale's dictionary names the landmark. An authored label stays authoritative, which the English phase already proved.
      const presentation = JSON.parse(readFileSync(SITE_CONFIG, "utf8"));
      restore(
        install(
          SITE_CONFIG,
          `${JSON.stringify(
            {
              ...presentation,
              sites: presentation.sites.map((entry) => {
                if (entry.navigation === undefined) return entry;
                // Drop only the authored label; the items stay exactly as committed.
                const navigation = Object.fromEntries(
                  Object.entries(entry.navigation).filter(([key]) => key !== "ariaLabel"),
                );
                return { ...entry, navigation };
              }),
            },
            null,
            2,
          )}\n`,
        ),
      );
    }

    // ---- 4a. The product, over HTTP, in two published locales.
    // `F6.8`: the fixture's German dictionary must be readable *before* the server starts, because a production process reads the
    // authored dictionaries once and keeps them. A dictionary the reader refuses here would leave the German Pages with no copy in
    // their own language, which is now a refusal rather than an English substitution.
    dictionaries.resetUnoDictionaryCache();
    const germanReady = ask("de-CH", "de-CH");
    check(
      "F4_LOCALES the fixture dictionary answers its own locale before the server starts",
      germanReady.ok === true && germanReady.source === "exact",
      JSON.stringify(germanReady).slice(0, 160),
    );
    server = await startServer(port);
    try {

      // ---- 4a. Two published locales: each Page offers the other, and names it in that language.
      const englishAbout = await get(server.base, "/en-001/about");
      const englishAboutHtml = await englishAbout.text();
      check("F4_LOCALES the English About Page serves", englishAbout.status === 200, String(englishAbout.status));
      const englishLinks = languageLinks(englishAboutHtml);
      check("F4_LOCALES the English About Page offers exactly one other language", englishLinks.length === 1, String(englishLinks.length));
      check(
        "F4_LOCALES the offered language is the German representation of the same Page",
        // `F5`: the link records the choice first, naming this Page's route path and the target locale key — the same representation, reached through
        // the one first-party address that may store a preference.
        englishLinks[0]?.href === "/uno-language/de-ch/about",
        String(englishLinks[0]?.href),
      );
      check(
        "F4_LOCALES the offered control states its destination language",
        englishLinks[0]?.lang === "de-CH" && englishLinks[0]?.hreflang === null,
        JSON.stringify({ lang: englishLinks[0]?.lang, hreflang: englishLinks[0]?.hreflang }),
      );
      check(
        "F4_LOCALES the offered control is a submission, not a link a prefetcher could follow",
        englishLinks[0]?.submit === true,
        String(englishLinks[0]?.submit),
      );
      check("F4_LOCALES the offered link is labelled in its own language", englishLinks[0]?.label === "Deutsch", String(englishLinks[0]?.label));
      check(
        "F4_LOCALES the served language is marked as current",
        /<a[^>]*aria-current="true"[^>]*>English<\/a>/u.test(englishAboutHtml),
      );

      const germanAbout = await get(server.base, "/de-ch/about");
      const germanAboutHtml = await germanAbout.text();
      check("F4_LOCALES the German About Page serves", germanAbout.status === 200, String(germanAbout.status));
      check("F4_LOCALES the document states the served locale", /<html lang="de-CH">/u.test(germanAboutHtml));
      check("F4_LOCALES the skip affordance is German", germanAboutHtml.includes(">Zum Hauptinhalt springen<"));
      check(
        "F4_LOCALES with no authored label the dictionary names the landmark in German",
        germanAboutHtml.includes('aria-label="Hauptnavigation"'),
      );
      check("F4_LOCALES the card states the served locale", /og:locale" content="de_CH"/u.test(germanAboutHtml));
      check(
        "F4_LOCALES the German Page offers the English representation",
        languageLinks(germanAboutHtml)[0]?.href === "/uno-language/en-001/about",
        String(languageLinks(germanAboutHtml)[0]?.href),
      );

      const germanHome = await get(server.base, "/de-ch");
      const germanHomeHtml = await germanHome.text();
      check("F4_LOCALES the German Home Page serves", germanHome.status === 200, String(germanHome.status));
      check("F4_LOCALES the carousel controls are German", germanHomeHtml.includes(">Vorheriges Bild<"));
      // …and the one key this Site reworded is the Site's own word, on a real Page.
      check("F4_LOCALES the Site's own word replaces the shared one", germanHomeHtml.includes(">Weiterblättern<"));
      check("F4_LOCALES the shared word is gone from this Site's Page", !germanHomeHtml.includes("Nächstes Bild"));
      check("F4_LOCALES the carousel position announcement is German and formatted", germanHomeHtml.includes("Bild 1 von 2"));
      check(
        "F4_LOCALES the carousel's accessible name stays the author's own words",
        germanHomeHtml.includes('aria-label="Zwei Beispielbilder"'),
      );
      check("F4_LOCALES the video consent is German and names the provider", germanHomeHtml.includes("Video von YouTube laden"));
      check("F4_LOCALES the video's honest note is German", germanHomeHtml.includes("Uno kann nicht bestätigen"));
      check("F4_LOCALES the contact notice is German", germanHomeHtml.includes("Der Versand ist ausgeschaltet"));
      check(
        "F4_LOCALES the contact field labels are German",
        germanHomeHtml.includes(">E-Mail<") && germanHomeHtml.includes(">Nachricht<"),
      );

      // ---- 4b. Preference: the request's own language header marks a destination through the *declared* key, and nothing else does.
      const mapped = await get(server.base, "/en-001/about", { "accept-language": "de" });
      check("F4_PREFERENCE a bare language maps through the declared short-locale key", languageLinks(await mapped.text())[0]?.preferred === true);
      // No header match falls back to the **declared default**, so on the default locale's own Page there is nothing left to mark.
      const unmapped = await get(server.base, "/de-ch/about", { "accept-language": "fr-CH,fr;q=0.9" });
      check("F4_PREFERENCE an unmapped header falls back to the declared default, marking nothing there", languageLinks(await unmapped.text())[0]?.preferred === false);
      // The product stores no preference at all, so a cookie the visitor's browser happens to hold changes nothing that is served or marked.
      const withCookie = await get(server.base, "/de-ch/about", { cookie: "uno-language=en-001" });
      const withCookieHtml = await withCookie.text();
      check("F4_PREFERENCE a saved cookie changes nothing served", withCookieHtml === (await (await get(server.base, "/de-ch/about")).text()));
      check("F4_PREFERENCE a saved cookie marks nothing", languageLinks(withCookieHtml)[0]?.preferred === false);
      check("F4_PREFERENCE the Page sets no cookie of its own", withCookie.headers.get("set-cookie") === null);

      // ---- 4c. Discovery stays whole, a refusal stays neutral, and the refusal boundary would speak the declared default.
      const sitemap = await (await get(server.base, "/sitemap.xml")).text();
      check(
        "F4_DISCOVERY the sitemap lists both locales of the same Page",
        sitemap.includes("<loc>https://uno-starter.example/en-001/about</loc>") &&
          sitemap.includes("<loc>https://uno-starter.example/de-ch/about</loc>"),
      );
      check(
        "F4_DISCOVERY the sitemap advertises both alternates of that Page",
        sitemap.includes('hreflang="de-CH"') && sitemap.includes('hreflang="en-001"'),
      );
      const refused = await get(server.base, "/de-ch/nowhere");
      const refusedHtml = await refused.text();
      check("F4_REFUSAL an unpublished address is still a 404", refused.status === 404, String(refused.status));
      // The responder answers before a Site is known, so its document is the neutral approved one and speaks for nobody.
      check("F4_REFUSAL the responder's document is the neutral approved one", refusedHtml.includes("Page not found"));
      const boundary = await import("../src/config/uno-not-found-copy.ts");
      const boundaryRefusal = await boundary.readUnoNotFoundPresentation(CANONICAL_HOST);
      const boundaryCopy = boundaryRefusal.copy;
      check(
        "F4_REFUSAL the refusal boundary speaks the Site's declared default language",
        boundaryCopy["notFound.title"] === "Seite nicht gefunden",
        boundaryCopy["notFound.title"],
      );

      // ---- 4d. An unlisted Page is served, unindexed, and offers no language — in its document and in the plan.
      const unlistedComponents = JSON.parse(readFileSync(join(CONTENT, "components.en-001.json"), "utf8"));
      restore(install(join(CONTENT, "components.en-001.json"), `${JSON.stringify({ ...unlistedComponents, visibility: "unlisted" }, null, 2)}\n`));
      const unlisted = await get(server.base, "/en-001/components");
      const unlistedHtml = await unlisted.text();
      check("F4_UNLISTED the unlisted Page still serves", unlisted.status === 200, String(unlisted.status));
      check("F4_UNLISTED the unlisted Page is not indexed", /content="noindex/iu.test(unlistedHtml));
      check("F4_UNLISTED the unlisted Page offers no language control", languageLinks(unlistedHtml).length === 0);
      check("F4_UNLISTED the unlisted Page advertises no alternate", !/<link[^>]*rel="alternate"/iu.test(unlistedHtml));
      const discovery = await (await import("../src/config/uno-serving.ts")).planUnoServingDiscovery(CANONICAL_HOST);
      const entryFor = (suffix) =>
        discovery.status === "planned"
          ? discovery.plan.entries.find((entry) => entry.canonicalUrl.endsWith(suffix))
          : undefined;
      check(
        "F4_UNLISTED the plan omits the unlisted Page entirely",
        entryFor("/en-001/components") === undefined,
        JSON.stringify(discovery.status === "planned" ? discovery.plan.entries.map((entry) => entry.canonicalUrl) : discovery),
      );
      check(
        "F4_UNLISTED the plan still gives the published Page its alternate",
        (entryFor("/en-001/about")?.alternates.length ?? 0) === 1,
        JSON.stringify(entryFor("/en-001/about")?.alternates ?? null),
      );
    } finally {
      server.stop();
    }
  } finally {
    for (const undo of [...restores].reverse()) undo();
  }

  // ---- 5. Every fixture is back, byte for byte.
  check("F4_RESTORE the manifest is byte-identical", digest(MANIFEST) === digests.manifest);
  check("F4_RESTORE the selection is byte-identical", digest(SELECTION) === digests.selection);
  check("F4_RESTORE the presentation is byte-identical", digest(SITE_CONFIG) === digests.presentation);
  check("F4_RESTORE the English Home representation is byte-identical", digest(join(CONTENT, "home.en-001.json")) === digests.home);
  check("F4_RESTORE the English About representation is byte-identical", digest(join(CONTENT, "about.en-001.md")) === digests.about);
  check("F4_RESTORE no fixture dictionary survives", !existsSync(GERMAN_DICTIONARY));
  check("F4_RESTORE no fixture representation survives", !existsSync(GERMAN_HOME) && !existsSync(GERMAN_ABOUT));

  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f4-locale: ${report.passed} passed, ${report.failed} failed\n`);
  return report.failed === 0 ? 0 : 1;
}

process.exitCode = await main();
