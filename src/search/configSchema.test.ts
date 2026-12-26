import { describe, expect, it } from 'vitest';
import { SEARCH_CONFIG } from './config';
import { searchConfigSchema } from './configSchema';

describe('search-config.json', () => {
  it('passes the schema', () => {
    expect(() => searchConfigSchema.parse(SEARCH_CONFIG)).not.toThrow();
  });

  it('is loaded in the browser without Zod', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./config.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/from 'zod'|import \{[^}]*\} from '\.\/configSchema'/);
  });
});
