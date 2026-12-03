import { sourceLinkRel } from '@/content/linkPolicy';
import type { Article } from '@/content/types';
import { datesInText } from '@/lib/dates';

export function SourceList({ sources }: { sources: Article['sources'] }) {
  if (sources.length === 0) {
    return null;
  }
  return (
    <div className="mt-10 border-t border-rand pt-6">
      <h2 className="text-lg font-semibold">Bronnen</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-lijngrijs">
        {sources.map((source) => (
          <li key={datesInText(source.label)}>
            {source.url ? (
              <a
                href={source.url}
                rel={sourceLinkRel(source.url)}
                className="hover:underline"
              >
                {datesInText(source.label)}
              </a>
            ) : (
              datesInText(source.label)
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
