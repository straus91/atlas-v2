// The comparison page's arithmetic: two bar charts that show the same values, in the same order, to one measure.

export type Counted = [string, number][]

export interface PairedRows {
  left: Counted
  right: Counted
  /** The count a full-width bar stands for, on both sides. */
  longest: number
  /** Values with cards that are not among the rows shown. */
  more: number
}

/**
 * The rows for a pair of charts. `right` decides which values are shown and in which order (it
 * holds everything `left` does, and more); `left` gets the same rows, with 0 where it has no cards.
 * Both lists come in as [value, cards], most cards first.
 */
export function pairRows(left: Counted, right: Counted, top: number): PairedRows {
  const rows = right.slice(0, top)
  const onLeft = new Map(left)
  const leftRows: Counted = rows.map(([value]) => [value, onLeft.get(value) ?? 0])
  return {
    left: leftRows,
    right: rows,
    longest: Math.max(1, ...rows.map(([, count]) => count), ...leftRows.map(([, count]) => count)),
    more: right.length - rows.length,
  }
}

/** "+12", "−3", or nothing when both sides are the same. */
export const gain = (before: number, after: number): string => (after === before ? '' : after > before ? `+${after - before}` : `−${before - after}`)
