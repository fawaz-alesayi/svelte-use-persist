import type { Writable } from 'svelte/store';
import type { StorageOptions } from './storage.js';
import { browserDraft } from './storage.js';
import { get } from 'svelte/store';
import { readField, restoreFields } from './fields.js';

import type { PersistValue } from './fields.js';
export type { PersistValue, StorageOptions };
export type PersistData = Record<string, PersistValue>;

export type PersistConfig = {
	include?: readonly string[];
	exclude?: readonly string[];
	/** Event that saves a field. Defaults to input. */
	persistOn?: 'input' | 'change' | 'blur';
	/** Defaults to true. Never store passwords in browser storage. */
	ignorePassword?: boolean;
	/** Clear on both submit and reset. Defaults to true. */
	clearOnSubmit?: boolean;
} & (
	| (StorageOptions & { store?: never })
	| { store: Writable<PersistData>; key?: never; storage?: never; ttl?: never }
);

// Individually mounted checkboxes can share a draft. Never collect values
// from unrelated controls merely because they have the same name.
const mounted = new WeakMap<HTMLInputElement, PersistConfig>();

export function persist(element: HTMLElement, config: PersistConfig) {
	const { persistOn = 'input', ignorePassword = true, clearOnSubmit = true } = config;
	// Preserve 0.7 key precedence for untyped callers providing both.
	const store = config.key === undefined ? config.store : undefined;
	const draft = store
		? {
				read: () => get(store),
				write: (data: PersistData) => store.set(data),
				clear: () => store.set({})
			}
		: browserDraft(config as StorageOptions);
	const capture = persistOn === 'blur';

	function sameDraft(box: HTMLInputElement) {
		const other = mounted.get(box);
		if (!other) return false;
		return store
			? other.key === undefined && store === other.store
			: config.key === other.key && (config.storage ?? 'local') === (other.storage ?? 'local');
	}

	function allowed(name: string) {
		return (!config.include || config.include.includes(name)) && !config.exclude?.includes(name);
	}
	function selected() {
		const data = draft.read();
		const blocked = new Set<string>();
		for (const node of [element, ...element.querySelectorAll('input')]) {
			if (
				node instanceof HTMLInputElement &&
				(node.type === 'file' || (ignorePassword && node.type === 'password'))
			)
				blocked.add(node.name);
		}
		return Object.fromEntries(
			Object.entries(data).filter(([name]) => allowed(name) && !blocked.has(name))
		) as PersistData;
	}
	let restoring = false;
	function restore() {
		restoring = true;
		try {
			restoreFields(element, selected(), ignorePassword);
		} finally {
			restoring = false;
		}
	}
	function save() {
		const data: PersistData = Object.create(null);
		const next = selected();
		for (const node of [element, ...element.querySelectorAll('input,select,textarea')]) {
			if (
				node instanceof HTMLInputElement &&
				node.type === 'radio' &&
				allowed(node.name) &&
				(node !== element || next[node.name] === node.value)
			)
				delete next[node.name];
			const field = readField(element, node, ignorePassword, sameDraft);
			if (field && allowed(field.name)) data[field.name] = field.value;
		}
		draft.write({ ...next, ...data });
	}
	function onInput(event: Event) {
		if (restoring) return;
		const field = readField(element, event.target, ignorePassword, sameDraft);
		if (field && allowed(field.name)) draft.write({ ...selected(), [field.name]: field.value });
	}
	function onClear() {
		if (clearOnSubmit) draft.clear();
	}

	if (element instanceof HTMLInputElement) mounted.set(element, config);
	restore();
	element.addEventListener(persistOn, onInput, capture);
	element.addEventListener('submit', onClear);
	element.addEventListener('reset', onClear);
	return {
		save,
		restore,
		clear: draft.clear,
		destroy() {
			if (element instanceof HTMLInputElement) mounted.delete(element);
			element.removeEventListener(persistOn, onInput, capture);
			element.removeEventListener('submit', onClear);
			element.removeEventListener('reset', onClear);
		}
	};
}

/** Svelte 5.29+ attachment. The action remains available for older components. */
export function persistDraft(config: PersistConfig) {
	return (element: HTMLElement) => persist(element, config).destroy;
}

/** One controller per mounted form or field. */
export function createDraft(config: PersistConfig) {
	let active: ReturnType<typeof persist> | undefined;
	return {
		attach(element: HTMLElement) {
			if (active) throw new Error('Use one draft controller per element');
			const handle = persist(element, config);
			active = handle;
			return () => {
				handle.destroy();
				if (active === handle) active = undefined;
			};
		},
		save() {
			active?.save();
		},
		restore() {
			active?.restore();
		},
		clear() {
			if (config.key === undefined) config.store.set({});
			else browserDraft(config).clear();
		}
	};
}
