<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { Slide } from '../api';

const props = defineProps<{ slides: Slide[] }>();
const current = ref(0);
let timer: number | undefined;

onMounted(() => {
  timer = window.setInterval(() => {
    current.value = (current.value + 1) % props.slides.length;
  }, 5000);
});
onBeforeUnmount(() => window.clearInterval(timer));
</script>

<template>
  <div class="hero">
    <img
      v-for="(slide, i) in slides"
      :key="slide.id"
      :src="slide.url"
      :alt="slide.alt"
      class="slide"
      :class="{ active: i === current }"
    />
  </div>
</template>

<style scoped>
.hero { position: relative; height: 70vh; overflow: hidden; }
.slide { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0.8s; }
.slide.active { opacity: 1; }
</style>
