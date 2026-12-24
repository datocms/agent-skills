import { buildClient } from "@datocms/cma-client-node";

const client = buildClient({ apiToken: process.env.DATOCMS_CMA_TOKEN });

// Warehouse feed: { "<sku>": <units in stock> }
const feed = await fetch(process.env.WAREHOUSE_FEED_URL).then((response) => response.json());

const products = await client.items.list({ filter: { type: "product" }, page: { limit: 500 } });

let updated = 0;
for (const listed of products) {
  const product = await client.items.find(listed.id);
  const units = feed[product.sku];
  if (units === undefined || units === product.stock) continue;
  await client.items.update(product.id, { stock: units });
  updated += 1;
}

console.log("Checked " + products.length + " products, updated " + updated);
