<script lang="ts">
	import '../app.css';
	let { children } = $props();
</script>

<main class="p-16">{@render children()}</main>
