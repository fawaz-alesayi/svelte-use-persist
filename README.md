![svelte-use-persist](https://user-images.githubusercontent.com/28185591/223736054-3dfdb061-5e14-4878-a7ff-3b9ab1f99a6c.png)

# svelte-use-persist

Restore unfinished forms after a reload. Use a Svelte action, a Svelte 5 attachment, or reactive state for changes made in code. No runtime dependencies beyond your own Svelte installation.

## Demo

[Try it out here!](https://svelte-use-persist.pages.dev/)

## Installation

```bash
npm install svelte-use-persist
```

## Features

- Persist any form or inputs to local storage (or your own stores) and restore them on page load automatically
- Currently supports and end-to-end tested with:
  - `<form>` or any element that contains inputs
  - `<input type="text">`
  - `<input type="email">`
  - `<input type="tel">`
  - `<input type="date">`
  - `<input type="number">`
  - `<input type="checkbox">`
  - `<input type="radio">`
  - `<input type="password">` (off by default, only use if you know what you're doing)
  - `<textarea>`
  - `<select>` and `<select multiple>`

## Usage

### Svelte 5.29+ (runes and attachments)

```svelte
<script lang="ts">
	import { persistDraft } from 'svelte-use-persist';
	let topics = $state<string[]>([]);
</script>

<form {@attach persistDraft({ key: 'preferences' })}>
	<label><input type="checkbox" name="topics" value="news" bind:group={topics} /> News</label>
	<label><input type="checkbox" name="topics" value="events" bind:group={topics} /> Events</label>
	<button type="reset">Reset</button>
</form>
```

The attachment and the original `use:persist` action share the same storage format.
Give each checkbox a distinct string value and the group a shared name. Prefer one
attachment on the form. If each box has its own attachment, use the same key and
storage area (or store) within the same form.

### Reactive state (Svelte 5)

For readonly or hidden fields that change in code, persist the state itself. No DOM events are required.

```svelte
<script lang="ts">
	import { persistedState } from 'svelte-use-persist/state';
	const step = persistedState(1, { key: 'survey:step', storage: 'session', ttl: 3600000 });
</script>

<input type="hidden" name="step" bind:value={step.value} />
<button onclick={() => step.value++}>Next: {step.value + 1}</button>
<button onclick={step.clear}>Forget progress</button>
```

Call this during component initialization, not in a shared server module. Use a Svelte-aware bundler
that compiles `.svelte.js`. SSR renders the initial value; the first browser effect restores it and
subsequent changes (including nested mutations) save automatically. Use JSON-compatible values only.
For structured data, supply a `validate(value): value is MyType` guard to check saved data before use;
the default check compares top-level types and arrays only when both values are non-null. Use a validator for nullable or untrusted data. Use a separate key from forms.
`save()` writes immediately, `restore()` loads an available draft, and `clear()` forgets the saved value
without changing the current one. The next edit saves again. A final edit during component removal is flushed in a microtask. If you replace the component with another using the same key in the same update, call `save()` before replacing it so the new instance sees the latest value.

### Manual controls and filters

```svelte
<script>
	import { createDraft } from 'svelte-use-persist';
	const draft = createDraft({ key: 'article', include: ['title', 'body'], ttl: 86400000 });
</script>

<form {@attach draft.attach}>
	<input name="title" />
	<textarea name="body"></textarea>
	<input name="private" />
	<button type="button" onclick={draft.save}>Save</button>
	<button type="button" onclick={draft.restore}>Restore</button>
	<button type="button" onclick={draft.clear}>Forget</button>
</form>
```

Use one controller per element. Automatic saving still runs. Call `save()` after `await tick()` to
capture silent DOM changes. `restore()` applies saved fields, leaving other fields untouched.
`save()` and `restore()` require a mounted element; `clear()` works without one. On Svelte 3/4,
use `use:persist` as before or call `persist(element, options)` in `onMount` and keep its handle
(the same three methods plus `destroy()` for cleanup).

### Options and stored values

- `include` and `exclude` filter by exact field name on save and restore. Exclusions win.
  Use a dedicated key or writable per draft: filters prune other saved fields on write.
- `ttl` is a positive integer in milliseconds for browser storage only. Writes renew the lifetime.
  Expired entries are discarded on read, not by a background timer. With TTL enabled, storage holds
  `[expiresAt, data]` instead of a plain object. Existing untimed drafts remain readable until rewritten.
  Expiry is not a security boundary.

- Choose **one** of `key` (browser storage) or `store` (a Svelte writable). Use
  `storage: 'session'` with a key to opt into sessionStorage instead of localStorage.
- `persistOn` defaults to `'input'`; `'change'` and `'blur'` are also supported.
  A programmatic assignment to a bound variable does not emit a DOM event.
  To save it, wait for Svelte's `tick()` and dispatch the configured event on the field
  (for example, `field.dispatchEvent(new Event('input', { bubbles: true }))`).
- On a form, submit and reset clear the draft unless `clearOnSubmit: false`.
  This happens on the event, not after a successful server response. To discard
  a saved draft yourself, remove its storage key or call `store.set({})`. This
  does not change the currently displayed values.
- Passwords are ignored on save and restore by default. Do not set
  `ignorePassword: false` for real credentials. File inputs, action buttons and unnamed fields are skipped. By default, `<input type="hidden">` is skipped on automatic saves, manual snapshots and restore.
  Set `includeHidden: true` to opt in. Names are not special-cased: when opting in, use
  `exclude` for CSRF tokens or other sensitive fields. Previously cached hidden-only fields are
  dropped on the next draft write. This setting does not affect `persistedState`.
  Use a unique key per user and form, and clear private drafts on sign-out.
- A single checkbox stores its value or `null`. Groups and multiple selects store
  string arrays. Single selects store the selected index. Other values are strings.

### Upgrading from 0.7

Existing action imports and keys still work. Configurations mixing `key` and `store`
now fail type checking. In JavaScript, the key still takes precedence. Use `writable<PersistData>({})` for a typed custom store
(import `type PersistData` from this package). Individually persisted grouped
checkboxes now write arrays instead of overwriting one another. Older scalar values
can still be read, but previously lost selections cannot be recovered. Browser drafts
no longer share an in-memory cache with `svelte-persisted-store`; pass a shared
writable explicitly if your app relies on that integration.

On recent Svelte 5 versions the compiler warns about legacy actions. Switch to the attachment shown
above for warning-free builds. Svelte 3.48+ and 4 consumers should keep using the action.

### Forms (Svelte action)

Create a form and add the `use:persist` action to it. The action takes an object with a `key` property. This key is the identifier for the form in local storage.

##### Note

Make sure all inputs in the form have the `name` attribute. This is used to identify the input in local storage.

```svelte
<form
	use:persist={{
		key: 'my-form'
	}}
>
	<label for="title">Title</label>
	<input type="text" name="title" />

	<label for="content">Content</label>
	<textarea name="content" />

	<label for="date">Date</label>
	<input type="date" name="date" />

	<label for="phone">Phone</label>
	<input type="tel" name="phone" />

	<label for="email">Email</label>
	<input type="email" name="email" />

	<button type="submit">Save</button>
</form>
```

### Inputs

Create an input and add the `use:persist` action to it. The action takes an object with a `key` property. This key is the identifier for the input in local storage.

- Make sure your input has a `name` attribute

```svelte
<script>
	import { persist } from 'svelte-use-persist';
</script>

<input
	type="text"
	name="my-input"
	use:persist={{
		key: 'my-input'
	}}
/>
```

### Use with your own store

You can use this action with your own stores. Just pass the store as the `store` property in the action object and make sure you don't specify the `key` property. If you use your own store, the action will **not** save anything to local storage. It will only save the form or input value to your store.

```svelte
<script>
	import { persist } from 'svelte-use-persist';
	import { writable } from 'svelte/store';

	const store = writable({});
</script>

<input
	type="text"
	name="my-input"
	use:persist={{
		store
	}}
/>
```

## FAQ

- Why should I use this instead of [SvelteKit's Snapshots](https://kit.svelte.dev/docs/snapshots)?

You should definitely be using the Snapshot feature in Sveltekit. But if you're not using SvelteKit in the first place, this package is a good option.

- Why did you create this?

I used to run an audit company where people had to fill out very long forms (70+ questions). I thought that It would be a really bad experience if one of our customers had to re-do the form. So svelte-use-persist was born!

## Acknowledgements

This work would have not been possible without the following projects and people, so thank you!

- [svelte-persisted-store](https://github.com/joshnuss/svelte-local-storage-store) by @joshnuss (Joshua Nussbaum)
- [Svelte](https://github.com/sveltejs/svelte) and the [Svelte contributors](https://github.com/sveltejs/svelte/graphs/contributors)

# License

MIT
