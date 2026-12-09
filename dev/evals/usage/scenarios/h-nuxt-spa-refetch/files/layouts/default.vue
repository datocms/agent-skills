<script setup lang="ts">
const { data } = await useDato<{ allCollections: { id: string; slug: string; title: string }[] }>(
  'menu',
  'query { allCollections(orderBy: position_ASC) { id slug title } }',
);
</script>

<template>
  <div>
    <header>
      <NuxtLink to="/">Lumenhaus</NuxtLink>
      <nav>
        <NuxtLink v-for="c in data?.allCollections" :key="c.id" :to="'/collections/' + c.slug">{{ c.title }}</NuxtLink>
      </nav>
    </header>
    <slot />
  </div>
</template>
