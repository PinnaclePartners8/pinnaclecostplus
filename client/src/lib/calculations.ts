/**
 * AlumFab Calculation Engine
 * 
 * Core logic for bar quantity calculation, cost computation,
 * and hidden cost allocation.
 */

import type {
  BarProfile,
  AluminiumProfile,
  FillingConfig,
  BarCalculation,
  ItemCalculation,
  QuotationItem,
  HiddenCostProfile,
} from '../types'

// ── Bar Length Rounding ───────────────────────────────────────────────────────
/**
 * Given a raw length needed (in meters) and the bar's standard length,
 * return the rounded total length consumed and number of bars used.
 * 
 * Rules:
 *  - A bar can only be used as FULL or HALF — no other fractions
 *  - If needed ≤ half bar → use half bar
 *  - If needed > half bar and ≤ full bar → use full bar
 *  - If exceeds one bar, carry the remainder to next bar (same rules apply)
 * 
 * Examples (bar = 5m):
 *   1.8m needed  → 2.5m (half bar)        → 1 bar at half
 *   3.2m needed  → 5.0m (full bar)        → 1 bar at full
 *   9.0m needed  → 10.0m (2 full)         → 2 bars full
 *  12.0m needed  → 12.5m (2 full + half)  → 2.5 bars
 */
export function roundBarLength(
  rawMeters: number,
  barLengthM: number
): { roundedM: number; barsCount: number } {
  if (rawMeters <= 0) return { roundedM: 0, barsCount: 0 }

  const half = barLengthM / 2
  let remaining = rawMeters
  let totalRounded = 0
  let barsCount = 0

  while (remaining > 0) {
    if (remaining <= half) {
      totalRounded += half
      barsCount += 0.5
      remaining = 0
    } else if (remaining <= barLengthM) {
      totalRounded += barLengthM
      barsCount += 1
      remaining = 0
    } else {
      totalRounded += barLengthM
      barsCount += 1
      remaining -= barLengthM
    }
  }

  return { roundedM: totalRounded, barsCount }
}

// ── Sliding Rail Count ────────────────────────────────────────────────────────
/**
 * Determine how many rails are needed based on sliding config.
 * slidingDirection: 'one_side' = all panels stack to one side
 *                  'both_sides' = panels split both ways
 */
export function getRailCount(
  subtype: string,
  slidingDirection: 'one_side' | 'both_sides',
  barRailCounts?: {
    panels2: number
    panels4_oneSide: number; panels4_bothSides: number
    panels6_oneSide: number; panels6_bothSides: number
    panels8_oneSide: number; panels8_bothSides: number
  }
): number {
  if (!barRailCounts) return 2 // default fallback

  switch (subtype) {
    case 'sliding_2': return barRailCounts.panels2
    case 'sliding_4': return slidingDirection === 'one_side'
      ? barRailCounts.panels4_oneSide
      : barRailCounts.panels4_bothSides
    case 'sliding_6': return slidingDirection === 'one_side'
      ? barRailCounts.panels6_oneSide
      : barRailCounts.panels6_bothSides
    case 'sliding_8': return slidingDirection === 'one_side'
      ? barRailCounts.panels8_oneSide
      : barRailCounts.panels8_bothSides
    default: return 2
  }
}

// ── Count bars for one bar profile ───────────────────────────────────────────
/**
 * How many times does this bar profile run in this window/door?
 * Returns the count (e.g. 2 horizontal bars, 3 vertical bars)
 */
export function getBarCount(
  bar: BarProfile,
  profile: AluminiumProfile,
  countOverride?: number
): number {
  if (countOverride !== undefined) return countOverride

  if (bar.role === 'rail') {
    const slidingDir = profile.slidingDirection ?? 'both_sides'
    return getRailCount(profile.subtype, slidingDir, bar.railCounts)
  }

  switch (bar.direction) {
    case 'horizontal_both': return bar.horizontalCount
    case 'horizontal_one':  return Math.ceil(bar.horizontalCount / 2)
    case 'vertical_both':   return bar.verticalCount
    case 'vertical_one':    return Math.ceil(bar.verticalCount / 2)
    case 'all_around':      return bar.horizontalCount + bar.verticalCount
    default:                return 1
  }
}

// ── Raw length needed for one bar run ────────────────────────────────────────
/**
 * How many meters does this bar need for the given dimension?
 * Horizontal bars span the width; vertical bars span the height.
 */
export function getRawLength(
  bar: BarProfile,
  widthCm: number,
  heightCm: number
): number {
  const widthM = widthCm / 100
  const heightM = heightCm / 100

  switch (bar.direction) {
    case 'horizontal_both':
    case 'horizontal_one':  return widthM
    case 'vertical_both':
    case 'vertical_one':    return heightM
    case 'all_around':
    default:                return widthM  // rails and all_around run along width
  }
}

// ── Calculate one bar profile ─────────────────────────────────────────────────
export function calculateBar(
  bar: BarProfile,
  profile: AluminiumProfile,
  widthCm: number,
  heightCm: number,
  countOverride?: number
): BarCalculation {
  const count = getBarCount(bar, profile, countOverride)

  // For 'all_around', horizontal and vertical lengths differ
  let totalRawM = 0
  if (bar.direction === 'all_around') {
    const hCount = countOverride ?? bar.horizontalCount
    const vCount = countOverride ?? bar.verticalCount
    totalRawM = (hCount * widthCm + vCount * heightCm) / 100
  } else {
    const rawPerRun = getRawLength(bar, widthCm, heightCm)
    totalRawM = rawPerRun * count
  }

  const { roundedM, barsCount } = roundBarLength(totalRawM, bar.lengthM)

  // Cost: barsCount × pricePerBar (half bar = 0.5 × price)
  const totalCost = barsCount * bar.pricePerBar

  // Gluing info
  const needsGluing = bar.widthComponents.length > 1
  const gluedBarCount = needsGluing
    ? Math.ceil(barsCount) * bar.widthComponents.length
    : undefined

  return {
    barProfileId: bar.id,
    barProfileName: bar.name,
    barLengthM: bar.lengthM,
    totalLengthNeededM: totalRawM,
    roundedLengthM: roundedM,
    barsCount,
    pricePerBar: bar.pricePerBar,
    totalCost,
    glueComponents: needsGluing ? bar.widthComponents : undefined,
    gluedBarCount,
  }
}

// ── Full item calculation ─────────────────────────────────────────────────────
export function calculateItem(
  profile: AluminiumProfile,
  allBarProfiles: BarProfile[],
  widthCm: number,
  heightCm: number,
  labourDays: number,
  labourDayRate: number,
  profitMarginPct: number,
  filling: FillingConfig
): ItemCalculation {
  const areaM2 = (widthCm / 100) * (heightCm / 100)

  // Calculate each bar
  const barCalculations: BarCalculation[] = []
  for (const entry of profile.bars) {
    const bar = allBarProfiles.find(b => b.id === entry.barProfileId)
    if (!bar) continue
    barCalculations.push(
      calculateBar(bar, profile, widthCm, heightCm, entry.countOverride)
    )
  }

  // Filling cost
  let fillingCost = 0
  if (filling.type !== 'none' && filling.pricePerUnit > 0) {
    const area = filling.unit === 'ft2' ? areaM2 * 10.7639 : areaM2
    fillingCost = area * filling.pricePerUnit
  }

  const barsTotalCost = barCalculations.reduce((s, b) => s + b.totalCost, 0)
  const consumablesCost = profile.consumablesPrice
  const totalMaterialCost = barsTotalCost + fillingCost + consumablesCost

  const labourCost = labourDays * labourDayRate
  const subtotal = totalMaterialCost + labourCost

  const profitAmount = subtotal * (profitMarginPct / 100)
  const finalUnitPrice = subtotal + profitAmount

  return {
    widthCm,
    heightCm,
    areaM2,
    barCalculations,
    fillingAreaM2: areaM2,
    fillingCost,
    consumablesCost,
    totalMaterialCost,
    labourDays,
    labourCost,
    subtotal,
    profitMarginPct,
    profitAmount,
    finalUnitPrice,
  }
}

// ── Apply item discount ───────────────────────────────────────────────────────
export function applyDiscount(
  price: number,
  discount: QuotationItem['discount']
): number {
  if (!discount.enabled || discount.value <= 0) return price
  if (discount.type === 'percentage') return price * (1 - discount.value / 100)
  return Math.max(0, price - discount.value)
}

// ── Allocate hidden costs ─────────────────────────────────────────────────────
/**
 * Divides total hidden costs equally across items.
 * Only applies when there are MORE THAN 2 items.
 * Returns array of per-item hidden cost shares (same order as items).
 */
export function allocateHiddenCosts(
  items: QuotationItem[],
  hiddenCostProfiles: HiddenCostProfile[],
  totalFabricationDays: number
): number[] {
  if (items.length <= 2 || hiddenCostProfiles.length === 0) {
    return items.map(() => 0)
  }

  const totalHidden = hiddenCostProfiles.reduce((sum, hc) => {
    if (hc.rateType === 'per_day') return sum + hc.amount * totalFabricationDays
    return sum + hc.amount
  }, 0)

  const perItem = totalHidden / items.length
  return items.map(() => perItem)
}

// ── Resolve T&C variables ─────────────────────────────────────────────────────
export function resolveTermsVariables(
  template: string,
  totalDays: number,
  depositPct: number
): string {
  return template
    .replace(/:days/g, String(totalDays))
    .replace(/:percentage(\d+)%/g, (_, pct) => `${pct}%`)
    .replace(/:percentage/g, `${depositPct}%`)
}
