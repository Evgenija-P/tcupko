/**
 * Stock of the live shop, from the terminal (the catalog JSON is only a seed: stock changes
 * with every order, so it is read from and written to the database itself).
 *
 *   npm run stock                      list every product with its stock
 *   npm run stock -- 9462201 5         set stock of the product with this code to 5
 *   npm run stock -- 9462201 -1        take 1 off (an offline sale); +2 adds 2
 *   npm run stock -- 4510 3 XL         for a product with sizes, name the size
 *   add --local to work on the local database instead of the live one
 */
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const local = args.includes("--local");
const [sku, amount, size = ""] = args.filter((a) => a !== "--local");
const target = local ? "--local" : "--remote";

type Row = { sku: string; name: string; size: string; stock: number; active: number };

function sql(command: string): Row[] {
  // one line, wrapped for the shell (the SQL itself only uses single quotes)
  const oneLine = `"${command.replace(/\s+/g, " ").trim()}"`;
  const run = spawnSync(
    "npx",
    ["wrangler", "d1", "execute", "tcupko", target, "--json", "--command", oneLine],
    {
      encoding: "utf8",
      shell: true,
    },
  );
  if (run.status !== 0) throw new Error(run.stderr || run.stdout);
  const out = run.stdout;
  return JSON.parse(out.slice(out.indexOf("[")))[0].results as Row[];
}
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const select = `SELECT p.sku, p.name, v.size, v.stock, p.is_active AS active
  FROM product_variants v JOIN products p ON p.id = v.product_id`;
const show = (rows: Row[]) =>
  rows.forEach((r) =>
    console.log(
      `${r.sku.padEnd(14)} ${String(r.stock).padStart(4)} шт  ${r.name}${r.size ? ` [${r.size}]` : ""}${r.active ? "" : "  (прихований)"}`,
    ),
  );

console.log(local ? "База: локальна" : "База: ЖИВИЙ САЙТ");

if (!sku) {
  show(sql(`${select} ORDER BY p.id, v.sort`));
  process.exit(0);
}

if (!/^[\p{L}\p{N}._-]+$/u.test(sku) || !/^[+-]?\d+$/.test(amount ?? "")) {
  console.error(
    "Потрібно: код товару і кількість, наприклад:  npm run stock -- 9462201 5   або  -1",
  );
  process.exit(1);
}

const rows = sql(`${select} WHERE p.sku = ${q(sku)} ORDER BY v.sort`);
if (!rows.length) {
  console.error(`Товару з кодом ${sku} немає.`);
  process.exit(1);
}
const sized = rows.filter((r) => r.size);
if (sized.length > 1 && !size) {
  console.error(`У товару кілька розмірів, додайте розмір: ${sized.map((r) => r.size).join(", ")}`);
  process.exit(1);
}
const row = rows.find((r) => r.size === size);
if (!row) {
  console.error(`Немає розміру «${size}».`);
  process.exit(1);
}

const next = /^[+-]/.test(amount) ? row.stock + Number(amount) : Number(amount);
if (next < 0) {
  console.error(`Було ${row.stock} шт, менше нуля бути не може.`);
  process.exit(1);
}
sql(`UPDATE product_variants SET stock = ${next}
  WHERE size = ${q(size)} AND product_id = (SELECT id FROM products WHERE sku = ${q(sku)})`);
console.log(`${row.name}${size ? ` [${size}]` : ""}: було ${row.stock}, стало ${next}.`);
if (next === 0) console.log("Залишок 0: товар зник із каталогу.");
