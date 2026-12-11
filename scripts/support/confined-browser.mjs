/**
 * Foundation Uno — shared exact-origin browser confinement.
 *
 * The resolver mapping (`--host-resolver-rules=MAP <authority> 127.0.0.1:<port>`) only decides where a socket goes. It does not stop a page from asking
 * for a foreign origin, and it says nothing about a service worker replaying a previously cached response. This module is the enforcement that the
 * mapping cannot provide: one construction path used by every browser context, service workers blocked outright, and a route handler that refuses and
 * records any request whose origin is not exactly the declared one.
 *
 * A request to the declared authority on another port, or over another scheme, is a *different origin* and is refused: the port and the scheme belong
 * to the transport, so a page may never choose them.
 */

/** The confinement for one declared origin. `attempts` holds every refused request; `arrived` holds every origin a page actually reached. */
export const createConfinement = (declaredOrigin) => {
  const attempts = [];
  const arrived = [];

  return {
    /** Every request refused, as `<origin><path>`. Empty is the only acceptable final value. */
    attempts,
    /** Every origin a page arrived on, recorded after navigation. */
    arrived,

    /**
     * A confined context. The construction is spelled `browser["newContext"]` so that a mechanical conversion of the call sites can never rewrite this
     * line into a call to itself — the defect that made the first draft recurse instead of confine.
     */
    async context(browser, options = {}) {
      const created = await browser["newContext"]({ ...options, serviceWorkers: "block" });
      await created.route("**/*", (route) => {
        const requested = route.request().url();
        let url = null;
        try {
          url = new URL(requested);
        } catch {
          attempts.push(`unparseable:${requested.slice(0, 64)}`);
          return route.abort("blockedbyclient").catch(() => {});
        }
        if (url.origin !== declaredOrigin) {
          attempts.push(`${url.origin}${url.pathname}`);
          return route.abort("blockedbyclient").catch(() => {});
        }
        return route.continue().catch(() => {});
      });
      return created;
    },

    /** Records where a page actually arrived, so confinement is proved by the address reached as well as by the requests refused. */
    observe(page) {
      const url = page.url();
      let origin = "";
      try {
        origin = new URL(url).origin;
      } catch {
        origin = `unparseable:${url.slice(0, 64)}`;
      }
      arrived.push(origin);
      return origin;
    },

    /** True when nothing outside the declared origin was requested and no page arrived elsewhere. */
    get confined() {
      return attempts.length === 0 && arrived.every((origin) => origin === declaredOrigin);
    },
  };
};
