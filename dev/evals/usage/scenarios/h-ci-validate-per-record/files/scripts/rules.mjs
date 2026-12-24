export function checkRecord(record) {
  const problems = [];
  const slug = record.slug;
  if (typeof slug === 'string' && /[A-Z\s]/.test(slug)) problems.push(record.id + ': slug must be lowercase without spaces');
  if ('seo_title' in record && record.seo_title && record.seo_title.length > 70) problems.push(record.id + ': seo_title is longer than 70 characters');
  return problems;
}
