// Pictures for slides (#/figures, not in the menu): the comparison page's numbers drawn in the
// shape of a slide, 16:9, to copy or download and place in a presentation.
//
// Each picture is one SVG that carries its own colours and sizes, so what is copied is exactly
// what is shown. Grey is what ATLAS holds today; the one colour is what the new cards add.

import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { tally } from './Overview.tsx'
import { pairRows } from './compare.ts'
import { isNew, shortMetric } from './library.ts'
import type { LibraryCard, LibraryIndex } from './library.ts'

const W = 1600
const H = 900
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif"
const NO_CARDS: LibraryCard[] = []

type Look = 'white' | 'dark' | 'clear'
interface Paint { bg: string | null; text: string; muted: string; line: string; panel: string; today: string; added: string }
const WHITE: Paint = { bg: '#ffffff', text: '#1c2430', muted: '#5b6776', line: '#d5dbe4', panel: '#f3f5f8', today: '#98a1b0', added: '#0b5cad' }
const PAINT: Record<Look, Paint> = {
  white: WHITE,
  dark: { bg: '#101722', text: '#eef2f7', muted: '#a7b2c2', line: '#2c3748', panel: '#18212f', today: '#74808f', added: '#5aa7f0' },
  clear: { ...WHITE, bg: null, panel: 'none' },
}
const LOOKS: { key: Look; label: string }[] = [
  { key: 'white', label: 'White' },
  { key: 'dark', label: 'Dark' },
  { key: 'clear', label: 'No background' },
]

/** Break a label into lines that fit a width, by a rough measure of the letters; the last line is cut with "…". */
export function wrap(text: string, width: number, size: number, most = 2): string[] {
  const perLine = Math.max(4, Math.floor(width / (size * 0.54)))
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== undefined && `${last} ${word}`.length <= perLine) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  const kept = lines.slice(0, most)
  if (lines.length > most) kept[most - 1] = `${kept[most - 1].slice(0, perLine - 1).trimEnd()}…`
  return kept.map((line) => (line.length > perLine ? `${line.slice(0, perLine - 1)}…` : line))
}

interface LabelProps { x: number; y: number; lines: string[]; size: number; fill: string; anchor?: 'start' | 'end'; weight?: number; top?: boolean }

/** Lines of text: centred on `y`, or starting at `y` with `top`. */
function Label({ x, y, lines, size, fill, anchor = 'start', weight = 400, top = false }: LabelProps) {
  const step = size * 1.22
  const first = top ? y + size * 0.5 : y - ((lines.length - 1) * step) / 2
  return (
    <text textAnchor={anchor} fontSize={size} fontWeight={weight} fill={fill} dominantBaseline="central">
      {lines.map((line, index) => <tspan key={index} x={x} y={first + index * step}>{line}</tspan>)}
    </text>
  )
}

interface Fact { label: string; tile: string; today: string; all: string }
interface Row { label: string; today: number; all: number }
interface ChartData { title: string; rows: Row[]; longest: number }

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '0%')
const distinct = (cards: LibraryCard[], values: (card: LibraryCard) => string[]) => new Set(cards.flatMap(values)).size
const journalOf = (card: LibraryCard) => (card.journal ? [card.journal] : [])
// Names that are too long for the small charts, as they are usually shortened.
const BRIEF: Record<string, string> = {
  'Radiology: Artificial Intelligence': 'Radiology: AI',
  'Proceedings of the AAAI Conference on Artificial Intelligence': 'AAAI Conference',
  'IEEE Conference on Computer Vision and Pattern Recognition (CVPR)': 'CVPR',
  'New England Journal of Medicine': 'NEJM',
}
const brief = (name: string) => BRIEF[name] ?? name

function factsOf(today: LibraryCard[], all: LibraryCard[]): Fact[] {
  const models = (cards: LibraryCard[]) => cards.filter((card) => card.type === 'model')
  const both = (of: (cards: LibraryCard[]) => number) => ({ today: String(of(today)), all: String(of(all)) })
  const [largest] = tally(today, journalOf)
  const fromIt = (cards: LibraryCard[]) => cards.filter((card) => largest && card.journal === largest[0]).length
  const facts: Fact[] = [
    { label: 'Cards', tile: 'cards', ...both((cards) => cards.length) },
    { label: 'Dataset cards', tile: 'dataset cards', ...both((cards) => cards.filter((card) => card.type === 'dataset').length) },
    { label: 'Model cards', tile: 'model cards', ...both((cards) => models(cards).length) },
    { label: 'Models with performance results', tile: 'model cards with performance results', ...both((cards) => models(cards).filter((card) => card.has_performance).length) },
    { label: 'Imaging modalities', tile: 'imaging modalities', ...both((cards) => distinct(cards, (card) => card.modalities)) },
    { label: 'Subspecialties', tile: 'subspecialties', ...both((cards) => distinct(cards, (card) => card.subspecialties)) },
    { label: 'Intended uses among the models', tile: 'intended uses among the models', ...both((cards) => distinct(models(cards), (card) => card.tasks)) },
  ]
  if (largest)
    facts.push({
      label: `Cards from ${brief(largest[0])}`, tile: `of cards from one journal: ${largest[0]}`,
      today: percent(fromIt(today), today.length), all: percent(fromIt(all), all.length),
    })
  return facts
}

interface ChartSpec {
  key: string
  title: string
  of: 'cards' | 'models'
  values: (card: LibraryCard) => string[]
  label?: (value: string) => string
  /** A shorter label for the picture that holds all four charts. */
  small?: (value: string) => string
}
const CHARTS: ChartSpec[] = [
  { key: 'tasks', title: 'What the models do', of: 'models', values: (card) => card.tasks },
  { key: 'modality', title: 'Imaging modality', of: 'cards', values: (card) => card.modalities },
  // "other" is a box on the card, not a metric, so it is not drawn
  { key: 'metrics', title: 'Metrics the models report', of: 'models', values: (card) => card.metrics.filter((metric) => metric !== 'other'), label: shortMetric },
  { key: 'journals', title: 'Where the cards come from', of: 'cards', values: journalOf, small: brief },
]

function chartOf(spec: ChartSpec, today: LibraryCard[], all: LibraryCard[], top: number, small = false): ChartData {
  const from = (cards: LibraryCard[]) => tally(spec.of === 'models' ? cards.filter((card) => card.type === 'model') : cards, spec.values)
  const rows = pairRows(from(today), from(all), top)
  return {
    title: spec.title, longest: rows.longest,
    rows: rows.right.map(([value, count], index) => ({ label: ((small && spec.small) || spec.label || ((name: string) => name))(value), today: rows.left[index][1], all: count })),
  }
}

interface BarsProps { data: ChartData; x: number; y: number; w: number; rowH: number; labelW: number; valueW: number; size: number; paint: Paint }

/** One bar per row: what ATLAS has today in grey, what the new cards add in colour, and "today → total" at the tip. */
function StackedBars({ data, x, y, w, rowH, labelW, valueW, size, paint }: BarsProps) {
  const room = w - labelW - valueW - 28
  const scale = room / data.longest
  const first = y + size * 1.25 + 24
  const thick = Math.min(Math.round(rowH * 0.5), 34)
  return (
    <g>
      <Label x={x} y={y} lines={[data.title]} size={size * 1.25} fill={paint.text} weight={700} top />
      {data.rows.map((row, index) => {
        const middle = first + index * rowH + rowH / 2
        const left = x + labelW + 14
        const [before, added] = [row.today * scale, (row.all - row.today) * scale]
        const gap = before > 0 && added > 0 ? 2 : 0
        return (
          <g key={row.label}>
            <Label x={x + labelW} y={middle} lines={wrap(row.label, labelW, size * 0.92)} size={size * 0.92} fill={paint.text} anchor="end" />
            {before > 0 && <rect x={left} y={middle - thick / 2} width={Math.max(before, 2)} height={thick} rx={3} fill={paint.today} />}
            {added > 0 && <rect x={left + before + gap} y={middle - thick / 2} width={Math.max(added, 2)} height={thick} rx={3} fill={paint.added} />}
            <text x={left + before + gap + added + 12} y={middle} fontSize={size} dominantBaseline="central">
              {row.all !== row.today && <tspan fill={paint.muted}>{row.today} → </tspan>}
              <tspan fill={paint.text} fontWeight={700}>{row.all}</tspan>
            </text>
          </g>
        )
      })}
    </g>
  )
}

function Legend({ x, y, size, paint, today, added }: { x: number; y: number; size: number; paint: Paint; today: number; added: number }) {
  const second = x + size * 0.56 * `On ATLAS today (${today} cards)`.length + size * 3.2
  return (
    <g fontSize={size} fill={paint.text}>
      <rect x={x} y={y - size * 0.45} width={size * 0.9} height={size * 0.9} rx={3} fill={paint.today} />
      <text x={x + size * 1.3} y={y} dominantBaseline="central">On ATLAS today ({today} cards)</text>
      <rect x={second} y={y - size * 0.45} width={size * 0.9} height={size * 0.9} rx={3} fill={paint.added} />
      <text x={second + size * 1.3} y={y} dominantBaseline="central">New cards, not on ATLAS yet ({added})</text>
    </g>
  )
}

const Foot = ({ text, paint }: { text: string; paint: Paint }) => <text x={50} y={H - 34} fontSize={19} fill={paint.muted} dominantBaseline="central">{text}</text>

/** The picture as a PNG, twice the size it is drawn at, so it stays sharp on a large screen. */
async function toPng(svg: SVGSVGElement): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width', String(W))
  copy.setAttribute('height', String(H))
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = W * 2
    canvas.height = H * 2
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Figure({ title, hint, file, look, children }: { title: string; hint: string; file: string; look: Look; children: ReactNode }) {
  const svg = useRef<SVGSVGElement>(null)
  const [note, setNote] = useState('')
  const paint = PAINT[look]
  const copy = () => {
    if (!svg.current) return
    setNote('Copying…')
    // the picture is handed over as a promise, so the browser still counts this as the click's own doing
    navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(svg.current) })]).then(
      () => setNote('Copied. Paste it into your slide with Ctrl+V.'),
      () => setNote('This browser did not allow copying. Use "Download PNG" instead.'),
    )
  }
  const download = () => {
    if (!svg.current) return
    toPng(svg.current).then(
      (blob) => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `${file}.png`
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
        setNote(`Saved as ${file}.png.`)
      },
      (error: Error) => setNote(error.message),
    )
  }
  return (
    <section className="panel figure">
      <div className="chart-head">
        <div>
          <h2>{title}</h2>
          <p className="muted">{hint}</p>
        </div>
        <div className="row">
          <button type="button" className="primary" onClick={copy}>Copy picture</button>
          <button type="button" onClick={download}>Download PNG</button>
        </div>
      </div>
      {note && <p className="muted" role="status">{note}</p>}
      <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} className={`slide-figure ${look}`} fontFamily={FONT} role="img" aria-label={title}>
        {paint.bg && <rect width={W} height={H} fill={paint.bg} />}
        {children}
      </svg>
    </section>
  )
}

export default function Figures({ index, failure }: { index: LibraryIndex | null; failure: string | null }) {
  const [look, setLook] = useState<Look>('white')
  const all = index?.cards ?? NO_CARDS
  const today = useMemo(() => all.filter((card) => !isNew(card)), [all])
  const facts = useMemo(() => factsOf(today, all), [today, all])

  if (failure) return <p className="banner bad">{failure}</p>
  if (!index) return <p className="muted">Loading the library…</p>
  if (!all.length) return <p className="banner warn">The library is empty, so there is nothing to draw.</p>

  const paint = PAINT[look]
  const added = all.length - today.length
  const read = index.synced_at ? new Date(index.synced_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const source = `Source: atlas.rsna.org${read ? `, read on ${read}` : ''}.`
  const sourceBoth = `${source.slice(0, -1)}, and ${added} new cards drafted from published papers. Bars count cards; "98 → 257" reads today → with the new cards.`
  const tile = { w: (W - 100 - 3 * 28) / 4, h: 356 }

  return (
    <div className="overview figures">
      <section className="panel">
        <h2>Pictures for slides</h2>
        <p className="muted">
          The numbers of the <a href="#/compare">comparison page</a>, drawn in the shape of a slide (16:9). “Copy picture” puts a picture on the
          clipboard to paste into PowerPoint; “Download PNG” saves it as a file. The pictures follow the cards: they change when ATLAS does.
        </p>
        <p className="muted fine">This page is not in the menu. It opens only from its address.</p>
        <div className="row">
          <span className="muted">Background</span>
          <div className="segmented small" role="group" aria-label="Background of the pictures">
            {LOOKS.map(({ key, label }) => (
              <button type="button" key={key} className={look === key ? 'selected' : ''} aria-pressed={look === key} onClick={() => setLook(key)}>{label}</button>
            ))}
          </div>
          {look === 'clear' && <span className="muted">Dark letters and no background, for a slide that is light.</span>}
        </div>
        {added === 0 && <p className="banner warn">No new cards are published on this site at the moment, so the comparisons show ATLAS alone.</p>}
      </section>

      <Figure title="ATLAS today" hint="What ATLAS holds now, in eight numbers." file="atlas-today" look={look}>
        {facts.map((fact, index) => {
          const x = 50 + (index % 4) * (tile.w + 28)
          const y = 50 + Math.floor(index / 4) * (tile.h + 28)
          return (
            <g key={fact.label}>
              <rect x={x} y={y} width={tile.w} height={tile.h} rx={18} fill={paint.panel} stroke={paint.line} />
              <text x={x + 34} y={y + 110} fontSize={118} fontWeight={700} fill={paint.text} dominantBaseline="central">{fact.today}</text>
              <Label x={x + 34} y={y + 192} lines={wrap(fact.tile, tile.w - 40, 30, 4)} size={30} fill={paint.muted} top />
            </g>
          )
        })}
        <Foot text={source} paint={paint} />
      </Figure>

      <Figure title="ATLAS today and with the new cards" hint="The same eight numbers for both, and the four comparisons, on one slide." file="atlas-with-new-cards" look={look}>
        <Legend x={50} y={58} size={24} paint={paint} today={today.length} added={added} />
        {facts.map((fact, index) => {
          const y = 118 + index * 88
          return (
            <g key={fact.label}>
              <Label x={50} y={y} lines={wrap(fact.label, 400, 20, 1)} size={20} fill={paint.muted} top />
              <text x={50} y={y + 45} fontSize={34} dominantBaseline="central">
                <tspan fill={paint.muted} fontWeight={600}>{fact.today}</tspan>
                <tspan fill={paint.muted}> → </tspan>
                <tspan fill={paint.text} fontWeight={700}>{fact.all}</tspan>
              </text>
            </g>
          )
        })}
        <line x1={476} y1={104} x2={476} y2={H - 70} stroke={paint.line} />
        {CHARTS.map((spec, index) => (
          <StackedBars key={spec.key} data={chartOf(spec, today, all, 6, true)} paint={paint} size={20}
            x={510 + (index % 2) * 545} y={108 + Math.floor(index / 2) * 366} w={505} rowH={48} labelW={192} valueW={112} />
        ))}
        <Foot text={sourceBoth} paint={paint} />
      </Figure>

      <section className="panel">
        <h2>One comparison per picture</h2>
        <p className="muted">The same four comparisons, each alone and larger, with ten rows. Use these if the picture above is too small on a slide.</p>
      </section>
      {CHARTS.map((spec) => (
        <Figure key={spec.key} title={spec.title} hint="ATLAS today in grey, what the new cards add in colour." file={`atlas-${spec.key}`} look={look}>
          <Legend x={60} y={58} size={26} paint={paint} today={today.length} added={added} />
          <StackedBars data={chartOf(spec, today, all, 10)} paint={paint} size={30} x={60} y={108} w={1480} rowH={66} labelW={470} valueW={210} />
          <Foot text={sourceBoth} paint={paint} />
        </Figure>
      ))}
    </div>
  )
}
