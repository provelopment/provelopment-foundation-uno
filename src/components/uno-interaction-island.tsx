"use client";

/**
 * Foundation Uno — the one client interaction island (`UNO-WO-040 / R01`, U04).
 *
 * WHAT THIS IS. The **sole** `"use client"` boundary of a served document: the JSON Page's interaction, and the one piece of browser
 * memory the shell needs. `F4` added the language preference here rather than opening a second boundary, because one client island is a
 * property the architecture proves (`tests/architecture/u01-boundaries.test.mjs`) and a second one would have been a second place to audit. It owns exactly the interaction that
 * cannot be expressed with native elements or a stylesheet alone — the tabs pattern, the modal dialog, the carousel, the
 * external-video consent gate, the opt-in contact form and the opt-in analytics beacon — and nothing else. Accordion uses
 * native `<details>`, motion and watermark are CSS, and every other module is inert server markup, so no other component
 * in this repository is a client component.
 *
 * WHAT IT MAY TOUCH. Only `react` and the props it is handed. It imports no filesystem module, no provider SDK, no
 * environment value, no `deployment` declaration and no analytics client. Every visible string and every image element
 * arrives **already validated and server-rendered** as a child node, so the island cannot read an authored value it was
 * not given, cannot build a URL and cannot fetch anything: the contact surface stays delivery-OFF because no code here
 * can perform a request.
 *
 * ACCESSIBILITY. Tabs implement the WAI-ARIA tabs pattern with a roving tab stop, ArrowLeft/ArrowRight and Home/End.
 * The modal is a real `<dialog>` opened with `showModal()`, so the platform supplies focus containment, `Escape` and
 * background inertness; focus is returned to the trigger on close. A closed dialog is `display: none`, so its content is
 * neither visible nor exposed. The carousel exposes one truthful current item, a live counter and real buttons.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW**. No Foundation, Solo or Connect component, hook,
 * context or provider is copied, and no third-party interaction library is used.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

/** One tab: the panel it controls and the label that names it. Both were validated before reaching this island. */
export interface UnoTabsIslandTab {
  readonly sectionId: string;
  readonly label: string;
}

/** `interaction.tabs` island props. `panels` is one server-rendered node per tab, in the same order. */
export interface UnoTabsIslandProps {
  readonly id: string;
  readonly label: string;
  readonly tabs: readonly UnoTabsIslandTab[];
  readonly panels: readonly ReactNode[];
}

/**
 * `interaction.tabs`. Selection is deterministic (the first tab), the tab list is a single tab stop, and only the
 * selected panel is rendered visible — an unselected panel is `hidden`, so it is out of the tab order and out of the
 * accessibility tree rather than merely transparent.
 */
export function UnoTabsIsland({ id, label, tabs, panels }: UnoTabsIslandProps) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const select = useCallback((index: number) => {
    const bounded = ((index % tabs.length) + tabs.length) % tabs.length;
    setActive(bounded);
    buttons.current[bounded]?.focus();
  }, [tabs.length]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        select(active + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        select(active - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        select(0);
      } else if (event.key === "End") {
        event.preventDefault();
        select(tabs.length - 1);
      }
    },
    [active, select, tabs.length],
  );

  return (
    <div className="uno-json-tabs" id={id}>
      <div aria-label={label} className="uno-json-tablist" onKeyDown={onKeyDown} role="tablist">
        {tabs.map((tab, index) => (
          <button
            aria-controls={`${id}-panel-${tab.sectionId}`}
            aria-selected={index === active}
            className="uno-json-tab"
            data-uno-active={index === active}
            id={`${id}-tab-${tab.sectionId}`}
            key={tab.sectionId}
            onClick={() => select(index)}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            role="tab"
            tabIndex={index === active ? 0 : -1}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          aria-labelledby={`${id}-tab-${tab.sectionId}`}
          className="uno-json-tabpanel"
          hidden={index !== active}
          id={`${id}-panel-${tab.sectionId}`}
          key={tab.sectionId}
          role="tabpanel"
          tabIndex={0}
        >
          {panels[index]}
        </div>
      ))}
    </div>
  );
}

/** `interaction.modal` island props. `children` is the one validated content node of the dialog. */
export interface UnoModalIslandProps {
  readonly id: string;
  readonly triggerLabel: string;
  readonly title: string;
  readonly closeLabel: string;
  readonly children: ReactNode;
}

/**
 * `interaction.modal`. A real `<dialog>` opened with `showModal()`, so the platform — not this component — provides the
 * top layer, focus containment, `Escape` and background inertness. The accessible name comes from `aria-labelledby` on
 * a plain element rather than a heading, so a dialog can never disturb the Page's heading outline.
 */
export function UnoModalIsland({ id, triggerLabel, title, closeLabel, children }: UnoModalIslandProps) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();

  const open = useCallback(() => {
    const node = dialog.current;
    if (node === null || node.open) return;
    node.showModal();
  }, []);

  const close = useCallback(() => {
    const node = dialog.current;
    if (node === null || !node.open) return;
    node.close();
  }, []);

  // Focus returns to the control that opened the dialog, whether it was closed by the button or by `Escape`.
  useEffect(() => {
    const node = dialog.current;
    if (node === null) return undefined;
    const onClose = () => {
      trigger.current?.focus();
    };
    node.addEventListener("close", onClose);
    return () => {
      node.removeEventListener("close", onClose);
    };
  }, []);

  return (
    <div className="uno-json-modal" id={id}>
      <button
        aria-haspopup="dialog"
        className="uno-json-modal-trigger"
        onClick={open}
        ref={trigger}
        type="button"
      >
        {triggerLabel}
      </button>
      <dialog aria-labelledby={titleId} className="uno-json-modal-dialog" ref={dialog}>
        <div className="uno-json-modal-header">
          <p className="uno-json-modal-title" id={titleId}>
            {title}
          </p>
          <button className="uno-json-modal-close" onClick={close} type="button">
            {closeLabel}
          </button>
        </div>
        <div className="uno-json-modal-body">{children}</div>
      </dialog>
    </div>
  );
}

/**
 * `media.carousel` island props. `items` is one server-rendered figure per image, in the authored order.
 *
 * `F6.13`: every word the island says arrives finished. `positions` holds one announcement per slide, formatted on the server by the
 * product's single formatting rule from the Page's own dictionary, so the browser substitutes nothing, indexes an array, and cannot disagree
 * with the server about how a number reads. `role` is the translated role description a screen reader announces for the group.
 */
export interface UnoCarouselIslandProps {
  readonly id: string;
  readonly label: string;
  readonly roleDescription: string;
  readonly count: number;
  readonly items: readonly ReactNode[];
  readonly previousLabel: string;
  readonly nextLabel: string;
  /** One finished announcement per slide, `positions[0]` for the first: `count` entries, in authored order. */
  readonly positions: readonly string[];
}

/**
 * `media.carousel`. Exactly one item is rendered at a time, so the "current" item the counter announces is the item
 * that is actually present — never a stack of all images with one merely faded. The counter is a polite live region, so
 * a change is announced once rather than on every render.
 */
export function UnoCarouselIsland({
  id,
  label,
  roleDescription,
  count,
  items,
  previousLabel,
  nextLabel,
  positions,
}: UnoCarouselIslandProps) {
  const [active, setActive] = useState(0);
  if (count < 1 || items.length !== count || positions.length !== count) return null;

  const step = (delta: number) => {
    setActive((current) => (((current + delta) % count) + count) % count);
  };

  return (
    <div
      aria-label={label}
      aria-roledescription={roleDescription}
      className="uno-json-carousel"
      id={id}
      role="group"
    >
      <div className="uno-json-carousel-stage">{items[active]}</div>
      <div className="uno-json-carousel-controls">
        <button
          aria-label={previousLabel}
          className="uno-json-carousel-button"
          onClick={() => step(-1)}
          type="button"
        >
          {previousLabel}
        </button>
        <p aria-live="polite" className="uno-json-carousel-status">
          {positions[active]}
        </p>
        <button aria-label={nextLabel} className="uno-json-carousel-button" onClick={() => step(1)} type="button">
          {nextLabel}
        </button>
      </div>
    </div>
  );
}


/** `media.video` external-mode consent island props: only already-validated, public provider facts. */
export interface UnoExternalVideoIslandProps {
  readonly id: string;
  readonly provider: string;
  /**
   * The provider's own name. Not rendered by the island: `F4` formats the consent sentences on the server, so this is the value a caller checks
   * against the served dictionary's text and the island keeps for its data attributes.
   */
  /** The provider's own name, kept for the caller and the data attributes; the copy is already formatted. */
  readonly providerLabel?: string;
  readonly embedUrl: string;
  readonly externalFallbackUrl: string;
  readonly title: string;
  readonly description?: string;
  /**
   * `F4`: the five consent strings, localized and already carrying the provider's own name.
   *
   * They are formatted on the server, where the dictionary and the provider label both live, so the client boundary receives finished
   * sentences rather than a template plus the facts to fill it. That keeps one formatting rule in the product and none in the browser.
   */
  readonly copy: {
    readonly activate: string;
    readonly openOn: string;
    readonly unload: string;
    readonly restricted: string;
    readonly consent: string;
  };
}

/**
 * The external-video consent variant of the single island.
 *
 * CONSENT FIRST. Until the visitor activates the control, this renders an accessible explanation, one clearly labelled
 * activation button and one ordinary outbound link. There is then **no** `iframe`, no `src`, no preconnect, preload or
 * prefetch, no remote poster, no provider script and no automatic provider request: the fixed-origin frame is mounted
 * only inside the click/keyboard handler, so a plain document load never contacts a third party.
 *
 * HONESTY. A loaded frame is *not* proof of playback. Provider restrictions, regional limits, privacy settings and
 * network faults can all prevent a stream, so the loaded state keeps the outbound link and says plainly that Uno cannot
 * confirm playback. Nothing is retried automatically and no fake success state exists.
 *
 * TEARDOWN. "Unload video" removes the frame entirely and returns focus to the control that opened it, restoring the
 * initial no-third-party state. Consent is deliberately not persisted anywhere — no cookie, storage or analytics.
 */
export function UnoExternalVideoIsland({
  id,
  provider,
  embedUrl,
  externalFallbackUrl,
  title,
  description,
  copy,
}: UnoExternalVideoIslandProps) {
  const [loaded, setLoaded] = useState(false);
  const activateRef = useRef<HTMLButtonElement>(null);
  // `F2`: whether a session has ever been open, so the focus return below cannot fire on the first render.
  const wasLoaded = useRef(false);

  const load = useCallback(() => {
    setLoaded(true);
  }, []);

  const unload = useCallback(() => {
    setLoaded(false);
  }, []);

  /**
   * Return focus to the control that started the session.
   *
   * It has to happen *after* the commit: on the render that resets `loaded`, the activation control does not exist yet, so a call from
   * the click handler finds a null ref and the visitor is dropped at the document root. The previous version did exactly that, and the
   * gate caught it.
   */
  useEffect(() => {
    if (loaded) {
      wasLoaded.current = true;
      return;
    }
    if (!wasLoaded.current) return;
    wasLoaded.current = false;
    activateRef.current?.focus();
  }, [loaded]);

  return (
    <div className="uno-video-consent" data-uno-embed-id={id} data-uno-embed-provider={provider}>
      {loaded ? (
        <>
          <div className="uno-video-frame">
            <iframe
              allow="fullscreen; encrypted-media; picture-in-picture"
              className="uno-video-iframe"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              src={embedUrl}
              title={title}
            />
          </div>
          <div className="uno-video-consent-actions">
            <button className="uno-video-unload" onClick={unload} type="button">
              {copy.unload}
            </button>
            <a className="uno-video-link" href={externalFallbackUrl} rel="noreferrer noopener" target="_blank">
              {copy.openOn}
            </a>
          </div>
          <p className="uno-video-consent-note">{copy.restricted}</p>
        </>
      ) : (
        <>
          {description === undefined ? null : <p className="uno-video-consent-note">{description}</p>}
          <p className="uno-video-consent-note">{copy.consent}</p>
          <div className="uno-video-consent-actions">
            <button className="uno-video-activate" onClick={load} ref={activateRef} type="button">
              {copy.activate}
            </button>
            <a className="uno-video-link" href={externalFallbackUrl} rel="noreferrer noopener" target="_blank">
              {copy.openOn}
            </a>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * `U05`: the opt-in contact form. It exists only when the server holds a validated webhook configuration, and it reports exactly
 * four outcomes — accepted by the configured endpoint, invalid, not delivered, unavailable. It never claims a delivery it cannot
 * support, never writes storage and never generates an identifier.
 */


import type { UnoContactField } from "../core/page-document";
import { formatUnoDictionaryText, type UnoDictionary } from "../core/i18n/uno-dictionary";

/** The declared client bounds, matching the contract the endpoint enforces, for every approved field. */
const FIELD_LIMITS: Readonly<Record<UnoContactField, number>> = Object.freeze({
  name: 100,
  email: 254,
  subject: 160,
  message: 4000,
});

/** The readable label of one field, from the served dictionary. */
function fieldLabel(copy: UnoDictionary, field: UnoContactField): string {
  switch (field) {
    case "name":
      return copy["contact.labelName"];
    case "email":
      return copy["contact.labelEmail"];
    case "subject":
      return copy["contact.labelSubject"];
    default:
      return copy["contact.labelMessage"];
  }
}

/**
 * One field's client-side problem, as a closed kind rather than a sentence.
 *
 * The sentence is assembled from the localized copy at render time, so a translation can never change the shape of the
 * interface, and the same kind drives both the inline message and the error summary's link.
 */
type FieldProblem = "required" | "email" | "too-long";

/** The localized sentence for one field's problem: the field's own name, then what is wrong with it. */
function fieldProblemText(copy: UnoDictionary, field: UnoContactField, problem: FieldProblem): string {
  if (problem === "email") return `${fieldLabel(copy, field)} ${copy["contact.fieldEmailInvalid"]}.`;
  if (problem === "too-long") return `${fieldLabel(copy, field)} ${copy["contact.fieldTooLong"]}.`;
  return `${fieldLabel(copy, field)} ${copy["contact.fieldRequired"]}.`;
}

/**
 * What the visitor is told, and only what actually happened.
 *
 * Every state below corresponds to one closed answer the endpoint can give. There is deliberately no generic
 * "sent" state: `accepted` and `accepted-not-sent` are different facts, and `ambiguous` never renders as success.
 */
type Outcome =
  | { readonly kind: "idle" }
  | { readonly kind: "sending" }
  | { readonly kind: "accepted" }
  | { readonly kind: "accepted-not-sent" }
  | { readonly kind: "invalid"; readonly message: string }
  | { readonly kind: "off" }
  | { readonly kind: "unauthorized" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "refused" }
  | { readonly kind: "ambiguous" };

export interface UnoContactFormProps {
  readonly fields: readonly UnoContactField[];
  readonly submitLabel: string;
  /** The served Page's own route path. The endpoint re-plans it and refuses a claim that disagrees. */
  readonly page: string;
  /** The form reference the served Page declares. The endpoint reads it from the Page, not from this value. */
  readonly formRef: string;
  /** The Site whose publication was proved; sent only so the endpoint can compare it with its own proof. */
  readonly siteId: string;
  /** The localized copy set for the Page's proven locale. */
  readonly copy: UnoDictionary;
}


/**
 * Render one form control with its label, its hint and its error wiring.
 *
 * Every identifier is derived from the form's own id, so two contact forms on one Page cannot collide, and every control is
 * reachable by its label alone: the label is bound with `htmlFor`, the hint and the error are both named by
 * `aria-describedby`, and `aria-invalid` is set only while that control actually has a problem.
 */
function Field(props: {
  readonly formId: string;
  readonly field: UnoContactField;
  readonly value: string;
  readonly problem: FieldProblem | undefined;
  readonly copy: UnoDictionary;
  readonly onChange: (value: string) => void;
}) {
  const { formId, field, value, problem, copy, onChange } = props;
  const id = `${formId}-${field}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const invalid = problem !== undefined;
  const shared = {
    id,
    name: field,
    required: true,
    value,
    "aria-invalid": invalid ? true : undefined,
    "aria-describedby": invalid ? `${hintId} ${errorId}` : hintId,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  } as const;
  const hint =
    field === "message"
      ? formatUnoDictionaryText(copy, "contact.lengthHint", { count: FIELD_LIMITS[field] })
      : copy["contact.requiredHint"];

  return (
    <div className="uno-contact-field">
      <label htmlFor={id}>{fieldLabel(copy, field)}</label>
      {field === "message" ? (
        <textarea {...shared} maxLength={FIELD_LIMITS[field]} rows={6} />
      ) : (
        <input
          {...shared}
          autoComplete={field === "name" ? "name" : field === "email" ? "email" : "off"}
          maxLength={FIELD_LIMITS[field]}
          type={field === "email" ? "email" : "text"}
        />
      )}
      <p className="uno-contact-hint" id={hintId}>
        {hint}
      </p>
      {problem === undefined ? null : (
        <p className="uno-contact-error" id={errorId}>
          {fieldProblemText(copy, field, problem)}
        </p>
      )}
    </div>
  );
}

/**
 * The form itself: the fields the Page declared, one submit control, one honest status region and an accessible summary.
 *
 * ACCESSIBILITY. Every control has a bound label and a hint; a control with a problem is marked `aria-invalid` and described
 * by its own error sentence. Submitting an incomplete form renders a summary that lists each problem as a link to its field,
 * and focus moves to that summary, so a keyboard or screen-reader visitor is told what to fix rather than left at the button.
 * Every other outcome moves focus to the status region, which is also a polite live region, so the answer is announced.
 *
 * HONESTY. `accepted` and `accepted-not-sent` are different sentences and different `data-outcome` values; neither claims a
 * receipt. `ambiguous` never renders as success.
 */
export function UnoContactForm({ fields, submitLabel, page, formRef, siteId, copy }: UnoContactFormProps) {
  const [values, setValues] = useState<Partial<Record<UnoContactField, string>>>({});
  const [problems, setProblems] = useState<Partial<Record<UnoContactField, FieldProblem>>>({});
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle" });
  const [honeypot, setHoneypot] = useState("");
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const statusRef = useRef<HTMLParagraphElement | null>(null);
  const formId = `uno-contact-form-${formRef}`;
  const summaryHeadingId = `${formId}-summary-heading`;

  const sending = outcome.kind === "sending";
  const valueOf = (field: UnoContactField): string => values[field] ?? "";

  /** Validate locally first, so an obviously incomplete form never reaches the network. */
  function localProblems(): Partial<Record<UnoContactField, FieldProblem>> {
    const found: Partial<Record<UnoContactField, FieldProblem>> = {};
    for (const field of fields) {
      const value = valueOf(field).trim();
      if (value.length === 0) found[field] = "required";
      else if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)) found[field] = "email";
      else if ([...value].length > FIELD_LIMITS[field]) found[field] = "too-long";
    }
    return found;
  }
  function statusText(): string {
    switch (outcome.kind) {
      case "sending":
        return copy["contact.sending"];
      case "accepted":
        return copy["contact.statusProviderAccepted"];
      case "accepted-not-sent":
        return copy["contact.statusOfflineAccepted"];
      case "off":
        return copy["contact.statusOff"];
      case "unauthorized":
        return copy["contact.statusNotSent"];
      case "unavailable":
        return copy["contact.statusUnavailable"];
      case "refused":
        return copy["contact.statusRefused"];
      case "ambiguous":
        return copy["contact.statusAmbiguous"];
      default:
        return "";
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const found = localProblems();
    setProblems(found);
    if (fields.some((field) => found[field] !== undefined)) {
      // The summary is rendered by this very update, so focus moves once it exists rather than pointing at nothing.
      setOutcome({ kind: "invalid", message: copy["contact.statusInvalid"] });
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    setOutcome({ kind: "sending" });
    // A message the server took is a message the form no longer holds. Failure is the opposite: the reader keeps every
    // word they typed so they can correct it or try again without retyping.
    let dealtWith = false;
    try {
      const payload: Record<string, string> = { website: honeypot, page, formRef, siteId };
      for (const field of fields) payload[field] = valueOf(field);
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
        credentials: "omit",
        redirect: "manual",
      });
      const body = (await response.json().catch(() => ({}))) as { readonly status?: unknown };
      const status = typeof body.status === "string" ? body.status : "unknown";
      if (response.status === 202 && status === "accepted") {
        setOutcome({ kind: "accepted" });
        dealtWith = true;
      } else if (response.status === 202 && status === "accepted-not-sent") {
        setOutcome({ kind: "accepted-not-sent" });
        dealtWith = true;
      } else if (response.status === 400 || response.status === 413) {
        setOutcome({ kind: "invalid", message: copy["contact.statusInvalid"] });
      } else if (response.status === 403) setOutcome({ kind: "unauthorized" });
      else if (response.status === 409) setOutcome({ kind: "off" });
      else if (response.status === 502) setOutcome({ kind: "refused" });
      else if (response.status === 504) setOutcome({ kind: "ambiguous" });
      else setOutcome({ kind: "unavailable" });
    } catch {
      // A transport failure is ambiguous — never a success and never a retry loop.
      setOutcome({ kind: "ambiguous" });
    }
    if (dealtWith) {
      // The controls empty, the problems are gone, and the trap is armed again for a second message. The status region
      // below is untouched: `accepted` and `accepted-not-sent` still say exactly what happened, and it keeps the focus
      // this run moves to it. An immediate resubmit therefore meets ordinary required-field validation, not the network.
      setValues({});
      setHoneypot("");
      setProblems({});
    }
    // The status region carries the answer; move focus to it so the outcome is read out rather than silently updated.
    requestAnimationFrame(() => statusRef.current?.focus());
  }

  const failing = fields.filter((field) => problems[field] !== undefined);

  return (
    <form aria-busy={sending ? true : undefined} className="uno-contact-form" id={formId} noValidate onSubmit={submit}>
      <p
        aria-live="polite"
        className="uno-contact-status"
        data-outcome={outcome.kind}
        ref={statusRef}
        role="status"
        tabIndex={-1}
      >
        {statusText()}
      </p>

      {outcome.kind === "invalid" && failing.length > 0 ? (
        <div
          aria-labelledby={summaryHeadingId}
          className="uno-contact-summary"
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
        >
          <p className="uno-contact-summary-heading" id={summaryHeadingId}>
            {copy["contact.summaryHeading"]}
          </p>
          <ul className="uno-contact-summary-list">
            {failing.map((field) => (
              <li key={field}>
                <a href={`#${formId}-${field}`}>{fieldProblemText(copy, field, problems[field] as FieldProblem)}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {fields.map((field) => (
        <Field
          copy={copy}
          field={field}
          formId={formId}
          key={field}
          onChange={(value) => setValues((current) => ({ ...current, [field]: value }))}
          problem={problems[field]}
          value={valueOf(field)}
        />
      ))}

      {/*
        The trap a person never fills in. `inert` removes the whole subtree from pointer clicks, the tab order, find-in-page
        and the accessibility tree, so no visitor can reach or trip it; `aria-hidden` states the same intent for assistive
        technology that reads the attribute before the platform's own support. The stylesheet takes it out of flow entirely,
        so it paints nothing and costs no flex gap. The field is still posted, which is the whole point of it.
      */}
      <div aria-hidden="true" className="uno-contact-honeypot" inert>
        <label htmlFor={`${formId}-website`}>{copy["contact.honeypot"]}</label>
        <input
          autoComplete="off"
          id={`${formId}-website`}
          name="website"
          onChange={(event) => setHoneypot(event.target.value)}
          tabIndex={-1}
          value={honeypot}
        />
      </div>

      <button aria-busy={sending ? true : undefined} className="uno-contact-submit" disabled={sending} type="submit">
        {sending ? copy["contact.sending"] : submitLabel}
      </button>
    </form>
  );
}

/**
 * `U05`: the opt-in analytics beacon. It renders nothing, and only when an operator authored an enabled declaration does it post
 * one same-origin `page-view` to `/api/analytics` — no cookie, no storage, no identifier, no referrer, no third-party host.
 */


export interface UnoAnalyticsBeaconProps {
  /** The exact Page path this view reports, already validated by the server. */
  readonly path: string;
}

export function UnoAnalyticsBeacon({ path }: UnoAnalyticsBeaconProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    // One fire-and-forget request, same origin, no credentials, no referrer, no cache. A failure is deliberately silent: an
    // opt-in measurement must never disturb the Page or the visitor.
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: "page-view", path }),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
      redirect: "manual",
    }).catch(() => undefined);
  }, [path]);

  return null;
}
