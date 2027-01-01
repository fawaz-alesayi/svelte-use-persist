import { defineConfig } from '@playwright/test';

export default defineConfig({
	webServer: { command: 'pnpm build && pnpm preview --host 127.0.0.1 --strictPort', port: 4173 },
	use: { baseURL: 'http://127.0.0.1:4173' },
	testDir: 'tests'
});
