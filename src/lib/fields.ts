export type PersistValue = string | string[] | number | null;

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
export type FieldPolicy = { ignorePassword: boolean; includeHidden: boolean };
export function eligible(node: EventTarget | null, policy: FieldPolicy): node is Field {
	if (node instanceof HTMLInputElement) {
		return (
			!!node.name &&
			!['file', 'submit', 'reset', 'button', 'image'].includes(node.type) &&
			(policy.includeHidden || node.type !== 'hidden') &&
			!(policy.ignorePassword && node.type === 'password')
		);
	}
	return (node instanceof HTMLSelectElement || node instanceof HTMLTextAreaElement) && !!node.name;
}

export function readField(
	root: HTMLElement,
	node: EventTarget | null,
	policy: FieldPolicy,
	sameDraft: (box: HTMLInputElement) => boolean
): { name: string; value: PersistValue } | undefined {
	if (!eligible(node, policy)) return;
	const { name, value } = node;
	if (node instanceof HTMLSelectElement) {
		return {
			name,
			value: node.multiple ? Array.from(node.selectedOptions, (o) => o.value) : node.selectedIndex
		};
	}
	if (node instanceof HTMLInputElement) {
		if (node.type === 'radio' && !node.checked) return;
		if (node.type === 'checkbox') {
			const scope = root === node ? (node.form ?? node.getRootNode()) : root;
			const boxes = Array.from(
				(scope as ParentNode).querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
			).filter(
				(box) => box.name === name && (root !== node || (box.form === node.form && sameDraft(box)))
			);
			if (boxes.length > 1)
				return { name, value: boxes.filter((box) => box.checked).map((box) => box.value) };
			return { name, value: node.checked ? value : null };
		}
	}
	return { name, value };
}

export function restoreFields(
	root: HTMLElement,
	data: Record<string, unknown>,
	policy: FieldPolicy
) {
	// Set the whole group before notifying bind:group, which reads its siblings.
	const events: [Field, string][] = [];
	for (const node of [root, ...root.querySelectorAll('input,textarea,select')]) {
		if (!eligible(node, policy) || !Object.prototype.hasOwnProperty.call(data, node.name)) continue;
		const value = data[node.name];
		if (node instanceof HTMLSelectElement) {
			if (node.multiple && Array.isArray(value)) {
				for (const option of node.options) option.selected = value.includes(option.value);
			} else if (typeof value === 'number') node.selectedIndex = value;
			else continue;
			events.push([node, 'change']);
		} else if (
			node instanceof HTMLInputElement &&
			(node.type === 'checkbox' || node.type === 'radio')
		) {
			if (node.type === 'radio' && value !== node.value) continue;
			node.checked =
				node.type === 'checkbox' && Array.isArray(value)
					? value.includes(node.value)
					: value === node.value;
			if (node.type === 'checkbox' || node.checked) events.push([node, 'change']);
		} else if (typeof value === 'string' || typeof value === 'number') {
			node.value = String(value);
			events.push([node, 'input']);
		}
	}
	for (const [node, type] of events) node.dispatchEvent(new Event(type, { bubbles: true }));
}
