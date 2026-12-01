// The comparison page: what ATLAS holds today beside what it would hold with the new cards.
// It is not in the menu; it opens only from its address (#/compare).
//
// Left is always the cards read from atlas.rsna.org; right is every card this site lists, so the
// left is part of the right. Charts in a pair show the same rows to the same measure, and the
// colours mean what they mean on the Overview: blue for datasets, orange for models.

import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { Bars, Completeness, Years, plural, tally, yearFrame } from './Overview.tsx'
import { gain, pairRows } from './compare.ts'
import { NEW, ON_ATLAS, isNew, libraryLink, shortMetric } from './library.ts'
import type { Chosen, FilterKey, LibraryCard, LibraryIndex } from './library.ts'

const NO_CARDS: LibraryCard[] = []

interface Side {
  key: 'today' | 'v2'
  name: string
  cards: LibraryCard[]
  datasets: LibraryCard[]
  models: LibraryCard[]
  /** Added to every link, so a number on the left opens ATLAS's cards only. */
  base: Chosen
}

const sideOf = (key: Side['key'], name: string, cards: LibraryCard[], base: Chosen): Side => ({
  key, name, cards, base, datasets: cards.filter((card) => card.type === 'dataset'), models: cards.filter((card) => card.type === 'model'),
})

interface Chart {
  title: string
  note: string
  filter: FilterKey
  of: 'cards' | 'models'
  values: (card: LibraryCard) => string[]
  top: number
  label?: (value: string) => string
}

const CHARTS: Chart[] = [
  { title: 'Modality', note: 'The ten imaging modalities with the most cards.', filter: 'modality', of: 'cards', values: (card) => card.modalities, top: 10 },
  { title: 'Subspecialty', note: 'The ten subspecialties with the most cards.', filter: 'subspecialty', of: 'cards', values: (card) => card.subspecialties, top: 10 },
  { title: 'What the models do', note: 'The ten most common intended uses among the model cards.', filter: 'task', of: 'models', values: (card) => card.tasks, top: 10 },
  { title: 'Metrics the models report', note: 'The ten most reported performance metrics among the model cards.', filter: 'metric', of: 'models', values: (card) => card.metrics, top: 10, label: shortMetric },
  { title: 'Where the cards come from', note: 'The journal of the paper behind each card: the twelve journals with the most cards.', filter: 'journal', of: 'cards', values: (card) => (card.journal ? [card.journal] : []), top: 12 },
]

const distinct = (cards: LibraryCard[], values: (card: LibraryCard) => string[]) => new Set(cards.flatMap(values)).size
const journalOf = (card: LibraryCard) => (card.journal ? [card.journal] : [])
const FEW = 5 // a journal with fewer cards than this is a single paper or two, not a source the library draws on
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '0%')
const span = (cards: LibraryCard[]) => {
  const frame = yearFrame(cards)
  return frame ? `${frame.first}–${frame.last}` : '–'
}

export default function Compare({ index, failure }: { index: LibraryIndex | null; failure: string | null }) {
  const everything = index?.cards ?? NO_CARDS
  const today = useMemo(() => sideOf('today', 'ATLAS today', everything.filter((card) => !isNew(card)), { origin: [ON_ATLAS] }), [everything])
  const v2 = useMemo(() => sideOf('v2', 'ATLAS V2', everything, {}), [everything])

  if (failure) return <p className="banner bad">{failure}</p>
  if (!index) return <p className="muted">Loading the library…</p>
  if (!everything.length)
    return <p className="banner warn">{index.syncing ? 'The cards are being read from ATLAS for the first time. This takes a minute or two.' : 'The library is empty: the cards could not be read from ATLAS.'}</p>

  const sides = [today, v2]
  const fresh = v2.cards.length - today.cards.length
  const drafts = v2.cards.filter((card) => card.draft).length
  const frame = yearFrame(v2.cards) ?? undefined

  const glance: { label: string; of: (side: Side) => number; link?: (side: Side) => string }[] = [
    { label: 'Cards', of: (side) => side.cards.length, link: (side) => libraryLink(side.base) },
    { label: 'Dataset cards', of: (side) => side.datasets.length, link: (side) => libraryLink({ ...side.base, type: ['Dataset'] }) },
    { label: 'Model cards', of: (side) => side.models.length, link: (side) => libraryLink({ ...side.base, type: ['Model'] }) },
    { label: 'Model cards with performance results', of: (side) => side.models.filter((card) => card.has_performance).length },
    { label: `Journals with ${FEW} or more cards`, of: (side) => tally(side.cards, journalOf).filter(([, count]) => count >= FEW).length },
    { label: 'Journals, proceedings and preprint servers with any card', of: (side) => distinct(side.cards, journalOf) },
    { label: 'Modalities covered', of: (side) => distinct(side.cards, (card) => card.modalities) },
    { label: 'Subspecialties covered', of: (side) => distinct(side.cards, (card) => card.subspecialties) },
    { label: 'Intended uses among the models', of: (side) => distinct(side.models, (card) => card.tasks) },
  ]

  return (
    <div className="overview compare">
      <section className="panel">
        <h2>ATLAS today and ATLAS V2, side by side</h2>
        <p className="muted">
          On the left, the {plural(today.cards.length, 'card', 'cards')} read from atlas.rsna.org. On the right, the same cards
          {fresh > 0 ? <> plus the <a href={libraryLink({ origin: [NEW] })}>{plural(fresh, 'new card', 'new cards')}</a> drafted from published papers</> : null}:
          {' '}{plural(v2.cards.length, 'card', 'cards')} in all. The two charts of a pair show the same rows to the same scale. Every number opens those cards.
        </p>
        <p className="muted fine">
          This page is not in the menu. It opens only from its address, so share the address with whoever should see it. The same numbers
          as pictures for slides are under <a href="#/figures">Pictures for slides</a>.
        </p>
        {fresh === 0 && <p className="banner warn">No new cards are published on this site at the moment, so both sides show the same.</p>}
        {drafts > 0 && (
          <p className="banner warn">
            The right side counts {plural(drafts, 'draft', 'drafts')}, because you are signed in as administrator. A visitor does not see
            drafts, here or anywhere else, so for a visitor the right side is smaller by that many.
          </p>
        )}

        <div className="table-wrap">
          <table className="side-by-side">
            <thead>
              <tr><td /><th scope="col">{today.name}</th><th scope="col">{v2.name}</th><th scope="col">Difference</th></tr>
            </thead>
            <tbody>
              {glance.map((row) => {
                const [before, after] = [row.of(today), row.of(v2)]
                return (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>{row.link ? <a href={row.link(today)}>{before}</a> : before}</td>
                    <td>{row.link ? <a href={row.link(v2)}>{after}</a> : after}</td>
                    <td className="muted">{gain(before, after) || 'same'}</td>
                  </tr>
                )
              })}
              <tr>
                <th scope="row">Publication years</th>
                <td>{span(today.cards)}</td>
                <td>{span(v2.cards)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        {(() => {
          // How much of each side comes from its one largest journal: the plainest sign of how narrow or broad the sources are.
          const [first] = tally(today.cards, journalOf)
          if (!first) return null
          const inV2 = v2.cards.filter((card) => card.journal === first[0]).length
          return (
            <p className="muted fine">
              {first[1]} of ATLAS's {today.cards.length} cards ({percent(first[1], today.cards.length)}) come from one journal, {first[0]}.
              {fresh > 0 && ` With the new cards it is ${inV2} of ${v2.cards.length} (${percent(inV2, v2.cards.length)}).`}
            </p>
          )
        })()}
      </section>

      <Pair title="Cards by year of publication" note="The year the dataset or model was published, as the card states it." sides={sides}>
        {(side) => <Years cards={side.cards} frame={frame} base={side.base} />}
      </Pair>

      {CHARTS.map((chart) => {
        const models = chart.of === 'models'
        const from = (side: Side) => tally(models ? side.models : side.cards, chart.values)
        const rows = pairRows(from(today), from(v2), chart.top)
        const onLeft = new Map(rows.left)
        const type: Chosen = models ? { type: ['Model'] } : {}
        const unit: [string, string] = models ? ['model', 'models'] : ['card', 'cards']
        return (
          <Pair key={chart.title} title={chart.title} sides={sides}
            note={`${chart.note}${rows.more > 0 ? ` ${rows.more} more are not shown.` : ''} The rows are in the order of the right side.`}>
            {(side) => (
              <Bars rows={side.key === 'today' ? rows.left : rows.right} longest={rows.longest} tone={models ? 'model' : 'all'} unit={unit} label={chart.label}
                link={(value) => libraryLink({ ...side.base, ...type, [chart.filter]: [value] })}
                extra={(value, count) => (side.key === 'v2' ? gain(onLeft.get(value) ?? 0, count) : '')} />
            )}
          </Pair>
        )
      })}

      <Pair title="How complete the cards are" note="The share of cards that state each fact. Click a row to see the cards that leave it out." sides={sides}>
        {(side) => <Completeness cards={side.cards} datasets={side.datasets} models={side.models} base={side.base} />}
      </Pair>
    </div>
  )
}

/** One chart drawn twice: for ATLAS today and for ATLAS V2. */
function Pair({ title, note, sides, children }: { title: string; note: string; sides: Side[]; children: (side: Side) => ReactNode }) {
  return (
    <section className="compare-pair">
      <h2>{title}</h2>
      <p className="muted">{note}</p>
      <div className="chart-pair">
        {sides.map((side) => (
          <div className="panel" key={side.key}>
            <h3 className="side-name">{side.name} <span className="muted">· {plural(side.cards.length, 'card', 'cards')}</span></h3>
            {children(side)}
          </div>
        ))}
      </div>
    </section>
  )
}
