import { describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const b = require('../../social/studio/bestand.js') as {
  lees: (n: string, f?: unknown) => Promise<unknown>
  dagDocs: (docs: unknown[], file: unknown) => Array<Record<string, unknown>>
  verkoopKies: (s: unknown, f: unknown) => unknown
}

const file = (dag: string, gemaakt: string) => ({ versie: 3, dag, gemaakt, bronnen: { posthog: true }, versleuteld: { data: 'x' } })

describe('Studio: cijfers uit bestand', () => {
  it('neemt het bestand als het nieuwer is dan de database', () => {
    const docs = b.dagDocs([{ datum: '2026-12-10', gemaakt: '2026-12-11T00:00:00Z', cijfers: {} }], file('2026-12-13', '2026-12-13T17:00:00Z'))
    expect(docs.map((d) => d.datum)).toEqual(['2026-12-13', '2026-12-10'])
    expect(docs[0]?.uitBestand).toBe(true)
  })
  it('houdt het bericht van dezelfde dag en neemt alleen de cijfers over', () => {
    const docs = b.dagDocs([{ datum: '2026-12-13', gemaakt: '2026-12-13T05:00:00Z', bericht: { betekenis: 'b' }, cijfers: {} }], file('2026-12-13', '2026-12-13T17:00:00Z'))
    expect(docs).toHaveLength(1)
    expect(docs[0]?.bericht).toEqual({ betekenis: 'b' })
    expect((docs[0]?.cijfers as { dag: string }).dag).toBe('2026-12-13')
    expect(docs[0]?.uitBestand).toBe(false)
  })
  it('laat de database staan als die nieuwer is of het bestand ontbreekt of kapot is', () => {
    const db = [{ datum: '2026-12-13', gemaakt: '2026-12-13T18:00:00Z' }]
    expect(b.dagDocs(db, file('2026-12-13', '2026-12-13T17:00:00Z'))).toEqual(db)
    expect(b.dagDocs(db, null)).toEqual(db)
    expect(b.dagDocs(db, { dag: '' })).toEqual(db)
    expect(b.dagDocs([], null)).toEqual([])
  })
  it('kiest bij verkoop het nieuwste gesloten bestand', () => {
    const oud = { data: 'a', gemaakt: '2026-12-12T00:00:00Z' }
    const nieuw = { data: 'b', gemaakt: '2026-12-13T00:00:00Z' }
    expect(b.verkoopKies(oud, nieuw)).toBe(nieuw)
    expect(b.verkoopKies(nieuw, oud)).toBe(nieuw)
    expect(b.verkoopKies(null, nieuw)).toBe(nieuw)
    expect(b.verkoopKies(oud, null)).toBe(oud)
    expect(b.verkoopKies(oud, { gemaakt: '2027' })).toBe(oud)
  })
  it('geeft null bij een mislukte of ongeldige download', async () => {
    expect(await b.lees('x.json', async () => ({ ok: false }))).toBeNull()
    expect(await b.lees('x.json', async () => { throw new Error('net') })).toBeNull()
    expect(await b.lees('x.json', async () => ({ ok: true, json: async () => [1] }))).toBeNull()
    expect(await b.lees('x.json', async () => ({ ok: true, json: async () => ({ a: 1 }) }))).toEqual({ a: 1 })
  })
})
