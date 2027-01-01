<script lang="ts">
	import { persistedState } from '../src/lib/state.svelte.js';
	let { close }: { close: () => void } = $props();
	const state = persistedState('old', { key: 'text' });
	const nested = persistedState({ text: 'old' }, { key: 'object' });
	function finish(action: string) {
		state.value = 'new';
		nested.value.text = 'new';
		if (action === 'clear') {
			state.clear();
			nested.clear();
		}
		if (action === 'save') {
			state.save();
			nested.save();
		}
		close();
	}
</script>

{#each ['clear', 'save', 'edit'] as action}
	<button onclick={() => finish(action)}>{action}</button>
{/each}
