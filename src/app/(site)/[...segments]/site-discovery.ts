/**
 * Foundation Uno — the request's one discovery plan (`UNO-LIVE-01`).
 *
 * WHY THIS IS A MODULE. A published Page's metadata and its shell both need the authority-scoped discovery plan: the metadata for
 * this Page's `hreflang` alternates, the shell for the language control built from those same alternates. Each asked for the plan
 * on its own, so one page view built the same whole-authority plan twice — 150 authored Pages read, confined and validated, then
 * thrown away, then read again. The plan is a pure function of the declarations, the request authority and the bytes on disk, and
 * both consumers run inside **one** request, so one evaluation answers both.
 *
 * WHY `cache`. React's `cache` is request-scoped, not process-wide: two visitors' requests each get their own evaluation, so a plan
 * can never be shared across requests, authorities or moments. It only removes the duplicate *within* the request that already
 * resolved the same host — exactly the shape `./layout` uses for the serving decision, and for the same reason.
 *
 * WHAT IT DOES NOT DO. It caches no visitor fact, sets no header and changes no answer: a plan computed once here is the identical
 * plan the second caller would have computed itself.
 */
import { cache } from 'react';

import { planUnoServingDiscovery } from '../../../config/uno-serving';

/** One discovery plan per request authority. */
export const readSiteDiscovery = cache(async (host: string) => planUnoServingDiscovery(host));
