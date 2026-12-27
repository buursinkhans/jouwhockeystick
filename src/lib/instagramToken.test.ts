import { describe, expect, it } from 'vitest';
import {
  accountKey,
  cleanToken,
  describeToken,
  liveEnvValue,
  parseRefresh,
  describeResponse,
} from './instagramToken';

describe('liveEnvValue', () => {
  it('prefers the production value, then the shared one, never a preview', () => {
    expect(
      liveEnvValue([
        { context: 'deploy-preview', value: 'p' },
        { context: 'all', value: 'a' },
        { context: 'production', value: 'live' },
      ])?.value,
    ).toBe('live');
    expect(liveEnvValue([{ context: 'all', value: 'a' }])?.value).toBe('a');
    expect(liveEnvValue([{ context: 'branch-deploy', value: 'b' }])).toBeNull();
  });
});

describe('parseRefresh', () => {
  it('returns the new token and its lifetime in days', () => {
    expect(
      parseRefresh(200, {
        access_token: 'IGAA'.padEnd(40, 'x'),
        expires_in: 5_184_000,
      }),
    ).toEqual({ token: 'IGAA'.padEnd(40, 'x'), expiresInDays: 60 });
  });

  it('reports the error without leaking anything token-like', () => {
    const result = parseRefresh(400, {
      error: { message: 'Error validating access token' },
    });
    expect(result).toEqual({
      error: 'Instagram gaf HTTP 400: Error validating access token',
    });
  });
});

describe('cleanToken / describeToken', () => {
  it('strips whitespace and quotes pasted around a token', () => {
    expect(cleanToken('  "IGAAabc123"\n')).toBe('IGAAabc123');
  });

  it('describes a token without revealing any of it', () => {
    const token = 'IGAA' + 'x'.repeat(40);
    const text = describeToken(token);
    expect(text).toContain('44 tekens');
    expect(text).toContain('begint zoals een Instagram-token');
    expect(text).not.toContain('IGAA');
    expect(describeToken('********')).toContain('afgeschermd');
  });
});

describe('describeResponse', () => {
  it('names fields without showing values', () => {
    const text = describeResponse({ name: 'geheim', id: 'x' });
    expect(text).toBe('Velden in het antwoord: id, name.');
    expect(text).not.toContain('geheim');
  });

  it('recognises a list and an empty object', () => {
    expect(describeResponse([{}, {}])).toBe('Antwoord is een lijst (2 items).');
    expect(describeResponse({})).toBe('Antwoord is leeg.');
  });
});

describe('accountKey', () => {
  it('takes the id, else the slug, else nothing', () => {
    expect(accountKey({ account_id: 'id', account_slug: 'slug' })).toBe('id');
    expect(accountKey({ account_slug: 'slug' })).toBe('slug');
    expect(accountKey({})).toBeNull();
  });
});
