// Writes social/studio/kpi-registry.js from src/kpi/registry.ts (opdracht 05).
// Run with: npm run studio:registry
import { writeFileSync } from 'node:fs';
import { studioRegistrySource } from '../src/kpi/studioRegistry';

writeFileSync('social/studio/kpi-registry.js', studioRegistrySource());
process.stdout.write('social/studio/kpi-registry.js geschreven.\n');
