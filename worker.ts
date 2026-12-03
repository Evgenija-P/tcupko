/**
 * Worker entry: the OpenNext app (all pages and actions) plus an hourly scheduled job.
 * `.open-next/worker.js` is produced by `opennextjs-cloudflare build`.
 */
// @ts-ignore: generated at build time
import handler from "./.open-next/worker.js";
import { expireUnpaidOrders } from "./src/lib/expire-orders";

export default {
  fetch: handler.fetch,
  async scheduled(_controller: ScheduledController, env: CloudflareEnv, ctx: ExecutionContext) {
    ctx.waitUntil(expireUnpaidOrders(env));
  },
} satisfies ExportedHandler<CloudflareEnv>;
