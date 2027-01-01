export interface StorageOptions {
	key: string;
	storage?: 'local' | 'session';
	/** Lifetime in milliseconds, renewed on write. Expired drafts are removed on read. */
	ttl?: number;
}

export function browserDraft({ key, storage = 'local', ttl }: StorageOptions) {
	if (ttl !== undefined && (!Number.isSafeInteger(ttl) || ttl <= 0))
		throw new RangeError('ttl must be a positive integer in milliseconds');
	function area() {
		return storage === 'local' ? window.localStorage : window.sessionStorage;
	}
	function clear() {
		try {
			area().removeItem(key);
		} catch {
			/* Browser policy can deny storage. */
		}
	}
	return {
		clear,
		read(): Record<string, unknown> {
			try {
				const raw = area().getItem(key);
				if (raw === null) return {};
				let value = JSON.parse(raw);
				// Tuples cannot collide with the legacy object of arbitrary field names.
				if (Array.isArray(value)) {
					if (value.length !== 2 || typeof value[0] !== 'number') return {};
					if (value[0] <= Date.now()) {
						clear();
						return {};
					}
					value = value[1];
				}
				if (value && typeof value === 'object' && !Array.isArray(value)) return value;
			} catch {
				/* Missing, malformed or unavailable storage. */
			}
			return {};
		},
		write(data: object) {
			try {
				area().setItem(key, JSON.stringify(ttl === undefined ? data : [Date.now() + ttl, data]));
			} catch {
				console.warn('svelte-use-persist: unable to save draft');
			}
		}
	};
}
