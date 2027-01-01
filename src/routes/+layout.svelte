<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import "../app.css";

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<p class="fixed text-xs text-shadow-sm bottom-0 left-[50%] transform-[translate(-50%,-50%)]">Made with ❤️ by <a href="https://github.com/Toy085/What-is-Quiz" class="underline text-blue-500">Toy085</a></p>

<style>
	@reference "tailwindcss";
	:global(body) {
		background-color: lightblue;
	}
</style>
