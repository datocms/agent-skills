<script setup lang="ts">
const { data } = await useDato<{ allProducts: { id: string; name: string; slug: string; price: number }[] }>(
  'featured',
  'query { allProducts(first: 8, filter: { featured: { eq: true } }) { id name slug price } }',
);
</script>

<template>
  <main>
    <h1>New in</h1>
    <ul>
      <li v-for="p in data?.allProducts" :key="p.id">{{ p.name }} - {{ p.price }}</li>
    </ul>
  </main>
</template>
