import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sent: Record<string, unknown>[] = [];
vi.mock('@/lib/analytics/track', () => ({ trackEvent: (event: Record<string, unknown>) => sent.push(event) }));
const { ArticleProductTracking } = await import('./ArticleProductTracking');

/** A click on a link with this address, inside an element with this data-component, as the handler sees it. */
function clickOn(href: string, component?: string) {
  let wrapper!: ReactElement<{ onClickCapture: (event: unknown) => void }>;
  const Probe = () => {
    wrapper = (ArticleProductTracking as unknown as (p: unknown) => typeof wrapper)({
      sourcePage: '/kennis/meer-carbon-hockeystick-beter',
      sourcePageType: 'kennis',
      category: 'stick-kiezen',
      children: null,
    });
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  const link = {
    getAttribute: () => href,
    href: `https://jouwhockeystick.nl${href}`,
    closest: (selector: string) => (selector === '[data-component]' && component ? { dataset: { component } } : null),
  };
  wrapper.props.onClickCapture({ target: { closest: (selector: string) => (selector === 'a' ? link : null) } });
}

beforeEach(() => {
  sent.length = 0;
});

describe('from an article to the products (decision log 2026-12-05)', () => {
  it('sends knowledge_to_product_click for a text link, with the filters of its address', () => {
    clickOn('/sticks?carbon=tot-30&lengte=36.5');
    expect(sent).toEqual([
      {
        name: 'knowledge_to_product_click',
        sourcePage: '/kennis/meer-carbon-hockeystick-beter',
        sourcePageType: 'kennis',
        category: 'stick-kiezen',
        destinationPage: '/sticks',
        destinationType: 'lijst',
        filterTypes: 'carbon,lengte',
        filterValues: 'tot-30,36.5',
        componentType: 'tekstlink',
      },
    ]);
  });

  it('marks a link in a product block as productblok', () => {
    clickOn('/zaalsticks?groep=junior', 'productblok');
    expect(sent[0]).toMatchObject({ name: 'knowledge_to_product_click', componentType: 'productblok', destinationPage: '/zaalsticks', filterValues: 'junior' });
  });

  it('sends length_table_click, and only that, for a size link in the length table', () => {
    clickOn('/sticks?lengte=34', 'lengtetabel');
    expect(sent).toEqual([{ name: 'length_table_click', sourcePage: '/kennis/meer-carbon-hockeystick-beter', lengthInch: '34', productCategory: 'veld', destinationPage: '/sticks' }]);
  });

  it('leaves a link from the calculator to the calculator, which counts it itself', () => {
    clickOn('/sticks?lengte=36.5', 'rekenhulp');
    expect(sent).toEqual([]);
  });

  it('ignores every link that is not a product page', () => {
    for (const href of ['/stickwijzer', '/kennis/low-bow-vs-mid-bow', '/hockeyschoenen/wijzer', 'https://example.com/sticks', '#bronnen']) {
      clickOn(href);
    }
    expect(sent).toEqual([]);
  });
});
