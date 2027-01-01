<script lang="ts">
	import ClosingChild from './ClosingChild.svelte';
	let open = $state(true);
	const a = createDraft({ key: 'radio' });
	const b = createDraft({ key: 'radio' });
	import { persistedState } from '../src/lib/state.svelte.js';
	import { createDraft } from '../src/lib/index.js';
	import { writable } from 'svelte/store';
	const choice = persistedState<string | null>(null, { key: 'choice' });
	const store = writable({ qty: 5, plan: 'removed' });
	const controller = createDraft({ store });
	const regular = createDraft({ key: 'regular' });
	const opted = createDraft({ key: 'opted', includeHidden: true, exclude: ['secret'] });
</script>

<button
	onclick={() => {
		choice.value = 'selected';
	}}
>
	Choose
</button>
<output>{choice.value ?? 'none'}</output>
<form {@attach controller.attach}>
	<input type="number" name="qty" />
	<input type="radio" name="plan" value="default" checked />
	<input type="radio" name="plan" value="other" />
	<input type="submit" name="intent" value="Save draft" />
	<input type="submit" name="intent" value="Publish" />
	<button type="button" onclick={controller.save}>Snapshot</button>
	<button type="button" onclick={controller.restore}>Read</button>
</form>
<pre>{JSON.stringify($store)}</pre>

<input type="radio" name="solo" value="a" {@attach a.attach} />
<input type="radio" name="solo" value="b" {@attach b.attach} />
<button
	onclick={() => {
		b.save();
		a.save();
	}}
>
	Save radios
</button>
{#if open}<ClosingChild close={() => (open = false)} />{/if}

<section {@attach regular.attach}>
	<input name="session" type="hidden" value="fresh" />
	<input name="_csrf" aria-label="Visible field" />
	<input name="enabled" type="hidden" value="off" />
	<input name="enabled" type="checkbox" value="yes" aria-label="Enabled" />
	<button onclick={regular.save}>Save regular</button>
	<button onclick={regular.restore}>Restore regular</button>
</section>
<section {@attach opted.attach}>
	<input name="_token" type="hidden" value="first" />
	<input name="secret" type="hidden" value="private" />
	<button onclick={opted.save}>Save opted</button>
	<button onclick={opted.restore}>Restore opted</button>
</section>
