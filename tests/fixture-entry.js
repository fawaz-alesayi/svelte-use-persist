import { mount, unmount } from 'svelte';
import Fixture from './Fixture.svelte';
const app = mount(Fixture, { target: document.body });
document.addEventListener('dispose', () => void unmount(app));
