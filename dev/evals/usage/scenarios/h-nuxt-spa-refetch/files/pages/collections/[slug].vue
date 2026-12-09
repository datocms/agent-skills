<script setup lang="ts">
const route = useRoute();
const { data } = await useDato<{ collection: { title: string; products: { id: string; name: string }[] } }>(
  'collection-' + route.params.slug,
  'query ($slug: String) { collection(filter: { slug: { eq: $slug } }) { title products { id name } } }',
  { slug: route.params.slug },
);
</script>

<template>
  <main>
    <h1>{{ data?.collection.title }}</h1>
    <ul>
      <li v-for="p in data?.collection.products" :key="p.id">{{ p.name }}</li>
    </ul>
  </main>
</template>
