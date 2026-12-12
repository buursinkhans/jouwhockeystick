import { config } from 'zod';

/**
 * Zod without its JIT (decision log 2026-12-12). By default Zod probes
 * `new Function('')` and compiles fast parsers with it. The site's
 * Content-Security-Policy allows no eval, so in the browser that probe is a
 * policy violation on every page. Without the JIT Zod parses the same way,
 * a bit slower, which is irrelevant for the few small schemas on the site.
 *
 * Import this module first in every module that defines a Zod schema and can
 * reach the browser, so the setting is there before the first parse.
 */
config({ jitless: true });
