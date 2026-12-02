export function useDato<T>(key: string, query: string, variables: Record<string, unknown> = {}) {
  const { public: { datocmsToken } } = useRuntimeConfig();
  const route = useRoute();
  return useAsyncData<T>(
    key,
    async () => {
      const res = await $fetch<{ data: T }>('https://graphql.datocms.com/', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + datocmsToken },
        body: { query, variables },
      });
      return res.data;
    },
    { watch: [() => route.fullPath], getCachedData: () => undefined },
  );
}
