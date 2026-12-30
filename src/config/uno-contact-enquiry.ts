/**
 * Foundation Uno — the composed contact enquiry (`C1`).
 *
 * WHAT THIS IS. The composition root for one enquiry: it satisfies the use case's three ports with the installation's real
 * authority and adapters and exposes a single function the HTTP driving adapter calls. Everything the use case must not
 * know — the manifest, the planner, the environment, the mail adapters — is known only here.
 *
 * WHY CONFIG AND NOT COMPOSITION. The `composition` layer may import only `core`, `connect` and itself, by the boundary
 * gate. `src/config/uno-serving.ts` is already the composition root that binds the committed authority to the application
 * planners, so the enquiry's wiring belongs beside it rather than in a layer that is forbidden from seeing the application.
 *
 * WHAT THE SUBMISSION PATH DOES NOT READ. Public contact facts. The publication port re-establishes the Page and reads only
 * its declared form reference; the enablement port reads the operator's own configuration. Publishing an address therefore
 * cannot enable a form, and enabling a form cannot publish an address.
 */
import { randomUUID } from "node:crypto";
import { submitUnoContactEnquiry, type UnoEnquiryResult } from "../application/submit-uno-contact-enquiry";
import type {
  UnoEnquiryAttemptIdentityPort,
  UnoEnquiryDeliveryPort,
  UnoEnquiryEnablement,
  UnoEnquiryEnablementPort,
  UnoEnquiryPorts,
  UnoEnquiryPublicationPort,
} from "../core/ports/uno-enquiry-ports";
import { readUnoContactFormEnablement, readUnoContactPolicy } from "../adapters/mail/uno-contact-delivery-environment";
import { bindUnoSelectedTransport, selectUnoMailTransport } from "../adapters/mail/uno-mail-transport-selection";
import { planUnoServingPage, readUnoContactFormDeclaration } from "./uno-serving";
import { unoPreferenceReturnPath } from "./uno-preference-href";

/** The published-Page authority, as the submission path needs it. */
const publicationPort: UnoEnquiryPublicationPort = {
  async resolve(input) {
    const planned = await planUnoServingPage({ host: input.host, pathname: input.pathname });
    if (planned.status !== "served") return { status: "refused" };
    const page = planned.page;
    const sections = page.document.kind === "json" ? page.document.pageDocument?.sections : undefined;
    return {
      status: "served",
      page: Object.freeze({
        entityId: page.identity.entityId,
        facetId: page.identity.facetId,
        siteId: page.identity.siteId,
        pageId: page.identity.pageId,
        localeTag: page.identity.localeTag,
        // The Page's own **served** address. The form posts the path it was rendered at, so this is the value a
        // submission's page claim must equal: the same string the renderer holds, proved by the planner.
        // `OWNER-LIVE-07`: both sides read the canonical URL's path, because a prefixed Site's `identity.pathname` is spelled
        // inside its Site and would make every submission from `/demo-1/en-001/contact` claim a Page of another Site.
        routePath: unoPreferenceReturnPath(page.delivery.canonicalUrl) ?? page.identity.pathname,
        canonicalUrl: page.delivery.canonicalUrl,
        public: page.delivery.public,
        ...readUnoContactFormDeclaration(sections),
      }),
    };
  },
};

/**
 * The operator's declaration, policy and transport, read once per enquiry.
 *
 * The selection is kept as a closed availability: an operator who configured a provider badly is told which reason applies
 * rather than being answered as if nothing were configured.
 */
const enablementPort: UnoEnquiryEnablementPort = {
  read(): UnoEnquiryEnablement {
    const selection = selectUnoMailTransport();
    const transport: UnoEnquiryEnablement["transport"] =
      selection.status === "selected"
        ? Object.freeze({
            kind: "selected" as const,
            transport: selection.transmits ? ("provider" as const) : ("offline" as const),
            adapter: selection.adapter,
          })
        : selection.status === "invalid"
          ? Object.freeze({ kind: "invalid" as const, reason: selection.reason })
          : Object.freeze({ kind: "absent" as const });
    return Object.freeze({
      policy: readUnoContactPolicy(),
      form: readUnoContactFormEnablement(),
      transport,
    });
  },
};

/**
 * The delivery adapter: one send, through the transport the authorization named.
 *
 * The selection is re-read here rather than trusted from the caller, and a mismatch is refused instead of sent: an enquiry
 * authorised for the offline demonstration can never be delivered by a provider because the environment changed between
 * the two reads.
 */
const deliveryPort: UnoEnquiryDeliveryPort = {
  async send(input) {
    // One binding rule, shared with the verification gate: the attempt names the adapter, and a selection that changed since the
    // authorization read is refused rather than delivering through the other one.
    const bound = bindUnoSelectedTransport(input.adapter);
    if (!bound.ok) return bound.outcome;
    return bound.transport.send(input.message);
  },
};

/**
 * The attempt-identity adapter: the platform's own cryptographic generator (`C3`).
 *
 * A version-4 UUID is unpredictable, carries 122 bits of entropy, names nothing about the visitor and is safe in a header. It
 * is minted per authorised attempt and never persisted, deduplicated or compared with another attempt: the identifier is not
 * an exactly-once mechanism and this process makes no such claim.
 */
const attemptIdentityPort: UnoEnquiryAttemptIdentityPort = Object.freeze({
  next(): string {
    return randomUUID();
  },
});

/** The ports this build satisfies, frozen so a caller cannot replace one at runtime. */
const PORTS: UnoEnquiryPorts = Object.freeze({
  publication: publicationPort,
  enablement: enablementPort,
  delivery: deliveryPort,
  attemptIdentity: attemptIdentityPort,
});

/**
 * Submit one enquiry against this installation.
 *
 * The single entry point a driving adapter uses: it supplies the verified host and the parsed payload, and receives the
 * use case's closed outcome. It performs no HTTP work and answers nothing about a request.
 */
export function submitUnoServingContactEnquiry(input: {
  readonly host: string;
  readonly payload: unknown;
}): Promise<UnoEnquiryResult> {
  return submitUnoContactEnquiry({ host: input.host, payload: input.payload }, PORTS);
}
