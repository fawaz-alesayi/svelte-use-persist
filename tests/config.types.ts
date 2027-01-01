import { writable } from 'svelte/store';
import { persist, persistDraft, type PersistData } from '../src/lib/index.js';

declare const form: HTMLFormElement;
const store = writable<PersistData>({});
persist(form, { store });
persistDraft({ store: writable({}) });
persistDraft({ key: 'draft', storage: 'session' });
// @ts-expect-error Choose one persistence backend.
persist(form, { store, key: 'draft' });
// @ts-expect-error Only keyed drafts support storage.
persistDraft({ store, storage: 'local' });
// @ts-expect-error A backend is required.
persistDraft({});

import { persistedState } from '../src/lib/state.svelte.js';
const draft = persistedState('', { key: 'title' });
draft.value = 'edited';

interface Survey {
	step: number;
}
persistedState<Survey>({ step: 1 }, { key: 'survey' });
const flags = persistedState({ done: false }, { key: 'flags' });
flags.value.done = true;
persistedState(['a', 'b'] as const, { key: 'tuple' });
const mode = persistedState('a', {
	key: 'mode',
	validate: (v): v is 'a' | 'b' => v === 'a' || v === 'b'
});
mode.value = 'b';
// @ts-expect-error guard preserves the union
mode.value = 'c';
