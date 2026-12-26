import Link from '@/components/ui/Link';
import { HeightAdvice } from '@/components/length/HeightAdvice';
import { LENGTH_HELP } from '@/content/lengthHelp';
import { ZAAL } from '@/content/zaal';
import { LENGTH_TABLE_PATH } from '@/lib/site';

/** "Weet je je maat niet?" under the filters on /zaalsticks: the folded height calculator. */
export function SizeHelp({ counts }: { counts: Readonly<Record<string, number>> }) {
  return (
    <details className="card p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-inkt">{ZAAL.sizeHelp.summary}</summary>
      <div className="mt-2">
        <HeightAdvice inputId="zaal-lengte" sourcePage="/zaalsticks" targets={[{ category: 'zaal', path: '/zaalsticks', anchor: 'alle-zaalsticks', counts }]} />
      </div>
      <p className="mt-2 text-sm">
        <Link href={LENGTH_TABLE_PATH} className="text-veld underline">
          {LENGTH_HELP.table}
        </Link>
      </p>
    </details>
  );
}
