// Exercise the actual npm tarball with each consumer's own compiler and types.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';

const temp = mkdtempSync(join(tmpdir(), 'persist-consumer-'));
/** @param {string} cmd @param {string[]} args */
const run = (cmd, args, cwd = temp) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
try {
	run('pnpm', ['pack', '--pack-destination', temp], process.cwd());
	for (const [svelte, typescript] of [
		['3.48.0', '4.4.4'],
		['4.2.20', '5.4.5'],
		['5.64.0', '7.1.2']
	]) {
		const dir = mkdtempSync(join(temp, 'consumer-'));
		/** @param {string} file @param {string} text */
		const write = (file, text) => writeFileSync(join(dir, file), text);
		write('package.json', '{"private":true,"type":"module"}');
		run(
			'npm',
			[
				'install',
				'--ignore-scripts',
				'--no-audit',
				'--no-fund',
				'--no-package-lock',
				'svelte@' + svelte,
				'typescript@' + typescript,
				join(temp, pkg.name + '-' + pkg.version + '.tgz')
			],
			dir
		);
		const require = createRequire(join(dir, 'package.json'));
		const { compile } = require(['svelte', 'compiler'].join('/'));
		const modern = svelte.startsWith('5');
		const source = modern
			? '<script>import {persistDraft} from "svelte-use-persist";let title=$state("Hello");</script><form {@attach persistDraft({key:"demo"})}><input name="title" bind:value={title}/></form>'
			: '<script>import {persist} from "svelte-use-persist";</script><form use:persist={{key:"demo"}}><input name="title" value="Hello"/></form>';
		for (const server of [false, true]) {
			const result = compile(source, {
				filename: 'Consumer.svelte',
				generate: modern ? (server ? 'server' : 'client') : server ? 'ssr' : 'dom'
			});
			assert.deepEqual(result.warnings, []);
			if (server) write('App.js', result.js.code);
		}
		write(
			'render.js',
			`import App from './App.js';
 import assert from 'node:assert/strict';
 ${modern ? "import {render} from 'svelte/server'; const html=render(App).body;" : 'const html=App.render().html;'}
 assert.match(html,/Hello/);`
		);
		run(process.execPath, ['render.js'], dir);
		write(
			'consumer.ts',
			`import {persist,createDraft} from 'svelte-use-persist';
 import {writable} from 'svelte/store';
 declare const form: HTMLFormElement;
 persist(form,{store:writable({})}).destroy();
 persist(form,{key:'x'}).save();
 createDraft({key:'x',ttl:500}).clear();
 // @ts-expect-error no mixed backends
 persist(form,{key:'x',store:writable({})});
 ${modern ? "import {persistedState} from 'svelte-use-persist/state'; const count=persistedState<number>(0,{key:'n'}); count.value++;" : ''}`
		);
		run(
			join(dir, 'node_modules/.bin/tsc'),
			[
				'--strict',
				'--noEmit',
				'--target',
				'es2020',
				'--module',
				'esnext',
				'--moduleResolution',
				modern ? 'bundler' : 'node',
				'consumer.ts'
			],
			dir
		);
		console.log('Passed: Svelte ' + svelte + ', TS ' + typescript);
	}
} finally {
	rmSync(temp, { recursive: true, force: true });
}
