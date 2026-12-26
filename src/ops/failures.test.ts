import { describe, expect, it } from 'vitest';
import { action, health, type Workflow } from './failures';

const workflow: Workflow = { id: 1, name: 'IndexNow', path: '.github/workflows/indexnow.yml', state: 'active' };
const run = (conclusion: string, n = 1) => ({ conclusion, url: `https://example.test/runs/${n}` });

describe('health', () => {
  it('judges the latest run that says something', () => {
    expect(health(workflow, [run('cancelled'), run('failure', 2), run('success')])).toMatchObject({ state: 'broken', url: 'https://example.test/runs/2' });
    expect(health(workflow, [run('success'), run('failure')])).toEqual({ state: 'ok' });
    expect(health(workflow, [run('skipped')])).toEqual({ state: 'unknown' });
  });

  it('reports a schedule that GitHub switched off, and ignores one switched off by hand', () => {
    expect(health({ ...workflow, state: 'disabled_inactivity' }, []).state).toBe('broken');
    expect(health({ ...workflow, state: 'disabled_manually' }, [run('failure')]).state).toBe('unknown');
  });
});

describe('action', () => {
  const broken = health(workflow, [run('failure', 7)]);
  it('opens once, comments only on a new failure and closes after success', () => {
    const opened = action(workflow, broken, undefined, 'owner');
    expect(opened).toMatchObject({ type: 'open', title: 'Storing: IndexNow' });
    expect(action(workflow, broken, { number: 3, text: opened!.body }, 'owner')).toBeNull();
    expect(action(workflow, broken, { number: 3, text: 'https://example.test/runs/6' }, 'owner')).toMatchObject({ type: 'comment', number: 3 });
    expect(action(workflow, { state: 'ok' }, { number: 3, text: '' }, 'owner')).toMatchObject({ type: 'close' });
    expect(action(workflow, { state: 'ok' }, undefined, 'owner')).toBeNull();
  });
});
