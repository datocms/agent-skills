<script lang="ts">
  let { data, children } = $props();
</script>

<header>
  <a href="/">{data.siteName}</a>
  <nav>
    {#each data.sections as s}
      <a href={'/' + s.slug} class:active={data.activeSection === s.slug}>{s.title}</a>
    {/each}
  </nav>
</header>
{@render children()}
