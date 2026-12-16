<script lang="ts">
	import { page } from '$app/state';
</script>

{#await import('#lib/components/StatusPage.svelte') then { default: StatusPage }}
	<StatusPage status={page.status} />
{:catch}
	<h1>HTTP {page.status}</h1>
{/await}
