import { buildClient } from "@datocms/cma-client-node";

// Fills the default alt text of every upload from its filename.
const client = buildClient({ apiToken: process.env.DATOCMS_CMA_TOKEN });

const filenameToText = (filename) =>
  filename.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();

let done = 0;
for await (const stub of client.uploads.listPagedIterator({ page: { limit: 500 } })) {
  const upload = await client.uploads.find(stub.id);
  if (upload.default_field_metadata?.en?.alt) continue;

  await client.uploads.update(upload.id, {
    default_field_metadata: {
      ...upload.default_field_metadata,
      en: { alt: filenameToText(upload.filename), title: null, custom_data: {} },
    },
  });
  done += 1;
}

console.log("Updated " + done + " uploads");
