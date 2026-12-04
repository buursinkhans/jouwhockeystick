/** Counted facts under a shoe page title: a row of tiles (two per row on a phone). Values come from the catalog. */
export function ShoeStatTiles({ tiles }: { tiles: readonly { value: string; label: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-rand bg-rand sm:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col-reverse bg-white px-4 py-3">
          <dt className="text-sm text-lijngrijs">{tile.label}</dt>
          <dd className="font-heading text-2xl font-extrabold text-inkt tabular-nums">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}
