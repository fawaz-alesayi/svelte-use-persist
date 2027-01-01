import { browserDraft, type StorageOptions } from './storage.js';

export type PersistedState<T> = { value: T; save(): void; restore(): void; clear(): void };
export type PersistedStateOptions<T> = StorageOptions & {
	validate?: (value: unknown) => value is T;
};
/** Create during component initialization with a JSON-compatible value. */
export function persistedState<T>(
	initial: T,
	options: PersistedStateOptions<T>
): PersistedState<T> {
	const draft = browserDraft(options);
	let value = $state<T>(initial);
	let previous: string;
	let started = false;

	function restore() {
		const saved = draft.read().value;
		if (saved === undefined) return;
		if (options.validate) {
			if (!options.validate(saved)) return;
		} else if (
			initial !== null &&
			saved !== null &&
			(typeof saved !== typeof initial || Array.isArray(saved) !== Array.isArray(initial))
		)
			return;
		value = saved as T;
		previous = JSON.stringify(value);
	}
	function save() {
		previous = JSON.stringify(value);
		draft.write({ value });
	}
	function clear() {
		previous = JSON.stringify(value);
		draft.clear();
	}
	// During a parent update Svelte teardown can see the pre-update snapshot.
	// Compare only after the flush, so we never undo a same-tick save or clear.
	$effect(() => () => {
		queueMicrotask(() => {
			if (started && JSON.stringify(value) !== previous) save();
		});
	});
	$effect(() => {
		if (!started) {
			started = true;
			restore();
			previous = JSON.stringify(value);
		} else if (JSON.stringify(value) !== previous) save();
	});
	return {
		get value() {
			return value;
		},
		set value(next: T) {
			value = next;
		},
		save,
		restore,
		clear
	};
}
