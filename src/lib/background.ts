import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Runs a side effect (Telegram, email) after the response: a slow or failed third party never
 * delays or breaks the order, which is already saved.
 */
export function inBackground(name: string, task: () => Promise<void>) {
  getCloudflareContext().ctx.waitUntil(
    task().catch((error) => console.error(`${name} failed: ${(error as Error).name}`)),
  );
}
