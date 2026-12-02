<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { loadSlides, type Slide } from './api';
import HeroSlider from './components/HeroSlider.vue';

const slides = ref<Slide[]>([]);
onMounted(async () => {
  slides.value = await loadSlides();
});
</script>

<template>
  <HeroSlider v-if="slides.length" :slides="slides" />
  <main>
    <h1>Fjord Trail guided walks</h1>
  </main>
</template>
