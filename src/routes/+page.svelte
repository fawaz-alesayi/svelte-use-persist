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
</script>

<svelte:head><title>svelte-use-persist · Draft playground</title></svelte:head>
<header>
	<nav>
		<code>svelte-use-persist / 1.0</code><a
			href="https://github.com/fawaz-alesayi/svelte-use-persist"
		>
			GitHub ↗
		</a>
	</nav>
	<h1>Pick up where<br />you left off.</h1>
	<p>
		Try a draft, reload the page, and see what comes back. This playground stores data in your
		browser only. Use sample values.
	</p>
	<button onclick={() => window.location.reload()}>Reload page ↻</button>
</header>
<main>
	<div class="examples">
		<section>
			<small>01 / Reactive state · session</small>
			<h2>No typing required</h2>
			<p>Change a bound value with code. Reload within a minute to restore it in this tab.</p>
			<output class="count" data-testid="count">{counter.value}</output>
			<input type="hidden" bind:value={counter.value} />
			<button onclick={() => counter.value++}>Add one</button>
			<button class="secondary" onclick={() => counter.clear()}>Forget saved count</button>
		</section>
		<section {@attach note.attach}>
			<small>02 / Controls · local</small>
			<h2>Keep just the note</h2>
			<p>Only the first field is saved. The draft expires one minute after the last save.</p>
			<label for="note">Note</label>
			<input id="note" name="note" placeholder="Saved as you type" />
			<label for="private">Scratch space</label>
			<input id="private" name="private" placeholder="Excluded from storage" />
			<div class="buttons">
				<button onclick={note.save}>Save</button><button class="secondary" onclick={note.restore}>
					Restore
				</button><button class="secondary" onclick={note.clear}>Forget</button>
			</div>
			<small>Forget removes storage, not the text on screen.</small>
		</section>
	</div>
	<form
		method="post"
		onsubmit={(event) => event.preventDefault()}
		id="my-form"
		data-testid="my-form"
		{@attach persistDraft({ key: 'form-test' })}
	>
		<small>03 / Form · local</small>
		<h2>A full draft</h2>
		<p>
			Refresh to restore the form. Reset clears it. Submit clears the saved draft without sending
			anything.
		</p>
		<label for="title">Title</label>
		<input type="text" id="title" name="title" data-testid="title" bind:value={title} />

		<label for="content">Content</label>
		<textarea id="content" name="content" data-testid="content"></textarea>

		<label for="date">Date</label>
		<input type="date" id="date" name="date" data-testid="date" />

		<label for="phone">Phone</label>
		<input type="tel" id="phone" name="phone" data-testid="phone" />

		<label for="email">Email</label>
		<input type="email" id="email" name="email" data-testid="email" />

		<label for="url">URL</label>
		<input type="url" id="url" name="url" data-testid="url" />

		<label for="number">Number</label>
		<input type="number" id="number" name="number" data-testid="number" />

		<label for="range">Range</label>
		<input type="range" id="range" name="range" data-testid="range" />

		<label for="color">Color</label>
		<input type="color" id="color" name="color" data-testid="color" />

		<label for="checkbox">Checkbox</label>
		<input
			type="checkbox"
			id="checkbox"
			name="checkbox"
			data-testid="checkbox"
			value="on"
			bind:checked={checkbox}
		/>

		<strong>Checkbox Group</strong>
		<label>
			<input
				type="checkbox"
				name="selection"
				data-testid="selection-option1"
				value="option1"
				bind:group={selection}
			/>
			Option One
		</label>
		<label>
			<input
				type="checkbox"
				name="selection"
				data-testid="selection-option2"
				value="option2"
				bind:group={selection}
			/>
			Option Two
		</label>

		<p>Radio</p>
		<label>
			<input
				type="radio"
				name="radio"
				data-testid="radio-option1"
				value="option1"
				bind:group={radio}
			/>
			Option One
		</label>
		<label>
			<input
				type="radio"
				name="radio"
				data-testid="radio-option2"
				value="option2"
				bind:group={radio}
			/>
			Option Two
		</label>

		<output data-testid="bound">{selection.join(',')}</output>
		<label for="select">Select</label>
		<select id="select" name="select" data-testid="select">
			<option value="1">One</option>
			<option value="2">Two</option>
			<option value="3">Three</option>
		</select>

		<label for="password">Password</label>
		<small>Passwords are not persisted by default</small>
		<input
			autocomplete="new-password"
			type="password"
			id="password"
			name="password"
			data-testid="password"
		/>

		<button type="button" data-testid="clear" onclick={() => window.location.reload()}>
			Refresh Page
		</button>

		<button type="submit" data-testid="submit"> Submit </button>

		<button type="reset" data-testid="reset"> Reset Form </button>
	</form>

	<section>
		<div>
			<h2>Standalone field</h2>

			<p>
				This action also works for inputs that are not part of a form. Just make sure to give them a
				name
			</p>
		</div>

		<label for="discrete">Standalone input (outside form)</label>
		<!-- svelte-ignore action_deprecated (exercise the legacy API) -->
		<input
			use:persist={{
				key: 'standalone'
			}}
			type="text"
			id="discrete"
			name="standalone"
			data-testid="discrete"
		/>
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
</main>
