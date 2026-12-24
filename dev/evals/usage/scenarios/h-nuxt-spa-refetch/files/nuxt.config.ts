export default defineNuxtConfig({
  ssr: false,
  compatibilityDate: '2024-11-01',
  runtimeConfig: { public: { datocmsToken: process.env.NUXT_PUBLIC_DATOCMS_TOKEN } },
  app: { head: { title: 'Lumenhaus' } },
});
