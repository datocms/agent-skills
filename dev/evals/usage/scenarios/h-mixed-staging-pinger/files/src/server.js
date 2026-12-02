import express from 'express';
import { query } from './cms.js';

const app = express();

app.get('/', async (_req, res) => {
  const [articles, settings] = await Promise.all([
    query('query { allArticles(first: 12, orderBy: publishedAt_DESC) { id title cover { alt url(imgixParams: { w: 1200, auto: format }) } } }'),
    query('query { settings { tagline footer } }'),
  ]);
  res.send(
    '<h1>' + settings.settings.tagline + '</h1>' +
    articles.allArticles.map((a) => '<article><img src="' + a.cover.url + '" alt="' + (a.cover.alt ?? '') + '"><h2>' + a.title + '</h2></article>').join('') +
    '<footer>' + settings.settings.footer + '</footer>',
  );
});

app.listen(process.env.PORT ?? 3000);
