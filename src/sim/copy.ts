// One way to copy a world, for every action that must not touch the one it was given. A world is plain data
// (it is saved as JSON), so a JSON round-trip copies it whole, and is a third quicker than structuredClone.
import type { World } from './types';

export function copyWorld(w: World): World { return JSON.parse(JSON.stringify(w)) as World; }
