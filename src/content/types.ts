import '@/lib/zodSetup';
import { z } from 'zod';
import { CARBON_BAND_IDS } from '@/catalog/carbonBands';
import { bowProfileSchema } from '@/catalog/types';

/** A filtered list an article can point to; the filters are the ones in the list's own address. */
export const productTargetSchema = z.discriminatedUnion('category', [
  z.object({
    category: z.enum(['veld', 'zaal']),
    filters: z
      .object({
        groep: z.enum(['junior', 'volwassen']).optional(),
        lengte: z.number().optional(),
        budget: z.number().optional(),
        bow: bowProfileSchema.optional(),
        carbon: z.enum(CARBON_BAND_IDS).optional(),
      })
      .strict(),
  }),
  z.object({
    category: z.literal('schoenen'),
    filters: z.object({ wie: z.literal('junior').optional(), type: z.enum(['veld', 'zaal']).optional() }).strict(),
  }),
]);
export type ProductTarget = z.infer<typeof productTargetSchema>;

/**
 * Text inside blocks may use a small inline markup: **bold**, *italic* and
 * [label](https://url). See src/components/article/InlineText.tsx.
 */
export const articleBlockSchema = z.union([
  z.string(),
  z.object({
    type: z.literal('list'),
    ordered: z.boolean().optional(),
    items: z.array(z.string()).min(1),
  }),
  z.object({
    type: z.literal('table'),
    columns: z.array(z.string()).min(2),
    /** A cell is text, or text with a smaller note below it (e.g. the length in cm). */
    rows: z
      .array(
        z.array(
          z.union([
            z.string(),
            z.object({
              text: z.string(),
              note: z.string(),
              /** Small links under the note, e.g. to the sticks in that length. */
              links: z.array(z.object({ label: z.string(), href: z.string().startsWith('/') })).optional(),
            }),
          ]),
        ),
      )
      .min(1),
  }),
  z.object({
    type: z.literal('note'),
    text: z.string(),
  }),
  z.object({
    /** A boxed remark the reader should not miss (e.g. "age is only an indication"). */
    type: z.literal('callout'),
    text: z.string(),
  }),
  z.object({
    /**
     * Two example sticks with their current shop prices, one field and one indoor
     * stick (wave 1, 2026-11-22): chosen at render time from the sticks with
     * a current price at two or more shops, never by fee. See StickPriceExamples.
     */
    type: z.literal('stickPrices'),
  }),
  z.object({
    /**
     * Links to filtered product lists, right after the text that explains the
     * choice (2026-12-05). A link without results is left out.
     */
    type: z.literal('productLinks'),
    title: z.string().optional(),
    text: z.string().optional(),
    links: z.array(z.object({ label: z.string(), to: productTargetSchema })).min(1),
  }),
  z.object({
    /** The height calculator next to the length table; uses the stickwijzer's length rules. */
    type: z.literal('lengthCalculator'),
  }),
  z.object({
    /** An interactive explainer figure; see src/components/article. */
    type: z.literal('figure'),
    figure: z.literal('bow-profiles'),
  }),
]);
export type ArticleBlock = z.infer<typeof articleBlockSchema>;

export const articleSectionSchema = z.object({
  /** Optional anchor for links to this section, e.g. `#leeftijd`. */
  id: z.string().regex(/^[a-z0-9-]+$/).optional(),
  heading: z.string(),
  level: z.union([z.literal(2), z.literal(3)]),
  /** A plain string is a paragraph. */
  body: z.array(articleBlockSchema),
});
export type ArticleSection = z.infer<typeof articleSectionSchema>;

export const articleSchema = z.object({
  slug: z.string(),
  title: z.string(),
  /** Search-result title (<title>) when it should differ from the H1 `title`, like ZAAL.seoTitle. */
  seoTitle: z.string().optional(),
  /** Must answer the main question within the first ~80 words (GEO/SEO rule). */
  intro: z.string(),
  sections: z.array(articleSectionSchema),
  author: z.string(),
  /** YYYY-MM-DD. The page goes live on this date (Dutch time); see schedule.ts. */
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sources: z.array(
    z.object({
      label: z.string(),
      url: z.string().url().optional(),
    }),
  ),
  metaDescription: z.string(),
});
export type Article = z.infer<typeof articleSchema>;
