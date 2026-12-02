import { buildClient } from '@datocms/cma-client-node';
import { checkRecord } from './rules.mjs';

const client = buildClient({ apiToken: process.env.DATOCMS_API_TOKEN });
const site = await client.site.find();
console.log('Checking ' + site.name);

const ids = [];
for await (const item of client.items.listPagedIterator({ page: { limit: 500 } })) {
  ids.push(item.id);
}

const problems = [];
for (const id of ids) {
  const record = await client.items.find(id);
  problems.push(...checkRecord(record));
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Checked ' + ids.length + ' records, no problems');
