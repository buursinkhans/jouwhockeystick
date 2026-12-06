import { describe, expect, it } from 'vitest';
import { LIVE_VISITORS } from './hogql';
import {
  AI_AGENT,
  AI_AGENT_BROWSER_PATTERN,
  BOT_BROWSER_PATTERN,
  IN_EUROPE,
  TECHNICAL_BOT,
  TRAFFIC_GROUPS,
  TRAFFIC_SEGMENT,
  VISITOR,
  VISITOR_SEGMENT,
  trafficGroupsQuery,
} from './visitorFilter';

describe('visitor filter', () => {
  it('herkent de drie kenmerken van een automatische browser', () => {
    expect(TECHNICAL_BOT).toContain("IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown')");
    expect(TECHNICAL_BOT).toContain('= 800 AND');
    expect(TECHNICAL_BOT).toContain('> 1.5 *');
  });
  it('laat ontbrekende schermmaten niet als null door de voorwaarde vallen', () => {
    expect(TECHNICAL_BOT).toContain('coalesce(toFloat(properties.$screen_width), 0)');
    expect(TECHNICAL_BOT).toContain('coalesce(toFloat(properties.$viewport_width), 0)');
  });
  it('telt Europese tijdzones, ook die zonder "Europe/" in de naam', () => {
    expect(IN_EUROPE).toContain("LIKE 'Europe/%'");
    expect(IN_EUROPE).toContain("'Atlantic/Canary'");
  });
  it('geeft elk event precies één groep: AI-assistent, dan technisch, dan buiten Europa', () => {
    expect(VISITOR_SEGMENT).toBe(`multiIf(${AI_AGENT}, 'ai_agent', ${TECHNICAL_BOT}, 'technical', NOT ${IN_EUROPE}, 'outside', 'visitor')`);
    expect(VISITOR).toBe(`NOT (${AI_AGENT}) AND NOT (${TECHNICAL_BOT}) AND ${IN_EUROPE}`);
  });
  it('zet het verkeer in vijf groepen die elkaar uitsluiten: niets wordt dubbel afgetrokken', () => {
    expect(TRAFFIC_GROUPS).toEqual(['development', 'ai_agent', 'technical', 'outside', 'visitor']);
    const segment = TRAFFIC_SEGMENT(['jouwhockeystick.nl']);
    // The order of the keys in the expression is the order of precedence.
    const order = TRAFFIC_GROUPS.map((group) => segment.indexOf(`'${group}'`));
    expect(order.every((index) => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const group of TRAFFIC_GROUPS) expect(segment.split(`'${group}'`).length - 1).toBe(1);
  });
  it('leest de browsernaam, want de user agent zelf komt niet binnen', () => {
    expect(TECHNICAL_BOT).toContain('properties.$browser');
    expect(TECHNICAL_BOT).toContain(BOT_BROWSER_PATTERN);
    expect(AI_AGENT).toContain(AI_AGENT_BROWSER_PATTERN);
    expect(LIVE_VISITORS).not.toContain('$raw_user_agent');
    expect(new RegExp(AI_AGENT_BROWSER_PATTERN.replace('(?i)', ''), 'i').test('Claude')).toBe(true);
    // Only a name seen in our data is listed: no rule without evidence.
    expect(AI_AGENT_BROWSER_PATTERN).toBe('(?i)claude');
    expect(new RegExp(BOT_BROWSER_PATTERN.replace('(?i)', ''), 'i').test('Headless Chrome')).toBe(true);
  });
  it('houdt een gewone browser, een ontbrekende verwijzer en één paginaweergave niet buiten', () => {
    for (const browser of ['Chrome', 'Mobile Safari', 'Firefox', 'Microsoft Edge', 'Samsung Internet', 'DuckDuckGo']) {
      expect(new RegExp(BOT_BROWSER_PATTERN.replace('(?i)', ''), 'i').test(browser), browser).toBe(false);
      expect(new RegExp(AI_AGENT_BROWSER_PATTERN.replace('(?i)', ''), 'i').test(browser), browser).toBe(false);
    }
    for (const property of ['referring_domain', 'device_type', 'pathname']) expect(VISITOR).not.toContain(property);
  });
  it('maakt een rapportquery die alle hosts en alle groepen telt', () => {
    const query = trafficGroupsQuery('2026-12-01', '2026-12-06', ['jouwhockeystick.nl']);
    expect(query).toContain("event = '$pageview'");
    expect(query).toContain("properties.$host NOT IN ('jouwhockeystick.nl')");
    expect(query).toContain('GROUP BY groep');
  });
  it('zit samen met de live site in het filter van alle rapporten', () => {
    expect(LIVE_VISITORS).toContain("properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl')");
    expect(LIVE_VISITORS).toContain(VISITOR);
  });
});
