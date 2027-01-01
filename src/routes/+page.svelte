<script lang="ts">
	import { persist, persistDraft, createDraft } from '../lib/index.js';

	import { persistedState } from '../lib/state.svelte.js';
	const counter = persistedState<number>(0, { key: 'demo-count', storage: 'session', ttl: 60000 });
	const note = createDraft({
		key: 'demo-note',
		include: ['note', 'private'],
		exclude: ['private'],
		ttl: 60000
	});
	let title = $state('');
	let checkbox = $state(false);
	let radio = $state<string>();
	let selection = $state<string[]>([]);
	const input_styles = 'border-1 border-black rounded-xl';
	const label_styles = 'font-black';
</script>

<svelte:head><title>svelte-use-persist demo</title></svelte:head>
<div class="prose lg:prose-xl mb-4">
	<h1>svelte-use-persist demo</h1>

	<p>
		<a href="https://github.com/fawaz-alesayi/svelte-use-persist">svelte-use-persist</a> is a Svelte action
		that persists form values or individual inputs' values to localStorage and loads them back when the
		form or input is loaded again.
	</p>

	<p>Fill out any of the fields below and refresh the page. Their values will be restored!</p>
</div>

<form
	method="post"
	onsubmit={(event) => event.preventDefault()}
	class="flex flex-col items-start max-w-4xl border-2 border-black p-4 gap-4 mb-8 rounded-lg"
	id="my-form"
	data-testid="my-form"
	{@attach persistDraft({ key: 'form-test' })}
>
	<label for="title" class={label_styles}>Title</label>
	<input
		type="text"
		id="title"
		name="title"
		data-testid="title"
		class={input_styles}
		bind:value={title}
	/>

	<label for="content" class={label_styles}>Content</label>
	<textarea id="content" name="content" data-testid="content" class={input_styles}></textarea>

	<label for="date" class={label_styles}>Date</label>
	<input type="date" id="date" name="date" data-testid="date" class={input_styles} />

	<label for="phone" class={label_styles}>Phone</label>
	<input type="tel" id="phone" name="phone" data-testid="phone" class={input_styles} />

	<label for="email" class={label_styles}>Email</label>
	<input type="email" id="email" name="email" data-testid="email" class={input_styles} />

	<label for="url" class={label_styles}>URL</label>
	<input type="url" id="url" name="url" data-testid="url" class={input_styles} />

	<label for="number" class={label_styles}>Number</label>
	<input type="number" id="number" name="number" data-testid="number" class={input_styles} />

	<label for="range" class={label_styles}>Range</label>
	<input type="range" id="range" name="range" data-testid="range" class={input_styles} />

	<label for="color" class={label_styles}>Color</label>
	<input type="color" id="color" name="color" data-testid="color" class={input_styles} />

	<label for="checkbox" class={label_styles}>Checkbox</label>
	<input
		type="checkbox"
		id="checkbox"
		name="checkbox"
		data-testid="checkbox"
		value="on"
		class={input_styles}
		bind:checked={checkbox}
	/>

	<p class={label_styles}>Checkbox Group</p>
	<label class="flex flex-row items-center gap-1">
		<input
			type="checkbox"
			name="selection"
			data-testid="selection-option1"
			value="option1"
			class={input_styles}
			bind:group={selection}
		/>
		Option One
	</label>
	<label class="flex flex-row items-center gap-1">
		<input
			type="checkbox"
			name="selection"
			data-testid="selection-option2"
			value="option2"
			class={input_styles}
			bind:group={selection}
		/>
		Option Two
	</label>

	<p class={label_styles}>Radio</p>
	<label class="flex flex-row items-center gap-1">
		<input
			type="radio"
			name="radio"
			data-testid="radio-option1"
			value="option1"
			class={input_styles}
			bind:group={radio}
		/>
		Option One
	</label>
	<label class="flex flex-row items-center gap-1">
		<input
			type="radio"
			name="radio"
			data-testid="radio-option2"
			value="option2"
			class={input_styles}
			bind:group={radio}
		/>
		Option Two
	</label>

	<output hidden data-testid="bound">{selection.join(',')}</output><label
		for="select"
		class={label_styles}
	>
		Select
	</label>
	<select id="select" name="select" data-testid="select" class={input_styles}>
		<option value="1">One</option>
		<option value="2">Two</option>
		<option value="3">Three</option>
	</select>

	<label for="password" class={label_styles}>Password</label>
	<small>Passwords are not persisted by default</small>
	<input
		autocomplete="new-password"
		type="password"
		id="password"
		name="password"
		data-testid="password"
		class={input_styles}
	/>

	<button
		type="button"
		data-testid="clear"
		class="btn variant-filled-primary font-black border-black border-2"
		onclick={() => window.location.reload()}
	>
		Refresh Page
	</button>

	<button
		type="submit"
		data-testid="submit"
		class="btn variant-filled-primary font-black border-black border-2"
	>
		Submit
	</button>

	<button
		type="reset"
		data-testid="reset"
		class="btn variant-filled-primary font-black border-black border-2"
	>
		Reset Form
	</button>
</form>

<section>
	<div class="prose lg:prose-xl mb-4">
		<h2>Saving inputs outside of a form</h2>

		<p>
			This action also works for inputs that are not part of a form. Just make sure to give them a
			name
		</p>
	</div>

	<label for="discrete" class={label_styles}>Standalone input (outside form)</label>
	<!-- svelte-ignore action_deprecated (exercise the legacy API) -->
	<input
		use:persist={{
			key: 'standalone'
		}}
		type="text"
		id="discrete"
		name="standalone"
		data-testid="discrete"
		class={input_styles}
	/>
</section>
<div class="examples">
	<section>
		<small>01 / Reactive state · session</small>
		<h2>No typing required</h2>
		<p>Change a bound value with code. Reload within a minute to restore it in this tab.</p>
		<output class="count" data-testid="count">{counter.value}</output>
		<input type="hidden" bind:value={counter.value} />
		<button
			class="btn variant-filled-primary font-black border-black border-2"
			onclick={() => counter.value++}
		>
			Add one
		</button>
		<button
			class="btn variant-filled-primary font-black border-black border-2"
			onclick={() => counter.clear()}
		>
			Forget saved count
		</button>
	</section>
	<section {@attach note.attach}>
		<small>02 / Controls · local</small>
		<h2>Keep just the note</h2>
		<p>Only the first field is saved. The draft expires one minute after the last save.</p>
		<label class={label_styles} for="note">Note</label>
		<input class={input_styles} id="note" name="note" placeholder="Saved as you type" />
		<label class={label_styles} for="private">Scratch space</label>
		<input class={input_styles} id="private" name="private" placeholder="Excluded from storage" />
		<div class="buttons">
			<button
				class="btn variant-filled-primary font-black border-black border-2"
				onclick={note.save}
			>
				Save
			</button><button
				class="btn variant-filled-primary font-black border-black border-2"
				onclick={note.restore}
			>
				Restore
			</button><button
				class="btn variant-filled-primary font-black border-black border-2"
				onclick={note.clear}
			>
				Forget
			</button>
		</div>
		<small>Forget removes storage, not the text on screen.</small>
	</section>
	<section>
		<h2>Individually persisted checkboxes</h2>
		{#each ['one', 'two'] as option (option)}
			<label>
				<input
					type="checkbox"
					name="choices"
					value={option}
					{@attach persistDraft({ key: 'choices' })}
				/>
				{option}
			</label>
		{/each}
	</section>
</div>
