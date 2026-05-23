// ═══════════════════════════════════════════════════════════════════
//  AlumFab — Complete Type Definitions
// ═══════════════════════════════════════════════════════════════════

// ── 1. BAR PROFILES ─────────────────────────────────────────────────

export type BarRole = 'frame' | 'panel' | 'rail'

export type BarDirection =
  | 'horizontal_both'
  | 'horizontal_one'
  | 'vertical_both'
  | 'vertical_one'
  | 'all_around'

export type ApplicableTo = 'window' | 'door' | 'awning'

export interface BarProfile {
  id: string
  name: string
  lengthM: number            // standard bar length: 2.5 or 5 (meters)
  widthInches: number        // total width in inches
  widthComponents: number[]  // e.g. [2,2] if 4" = two 2" glued — required when > 3"
  pricePerBar: number        // price per full bar
  applicableTo: ApplicableTo[]
  role: BarRole
  direction: BarDirection
  // For frame/panel bars:
  horizontalCount: number    // how many bars go horizontally in frame
  verticalCount: number      // how many bars go vertically in frame
  // For rails — dynamic by sliding config:
  railCounts?: RailCounts
}

/** How many rails for each sliding configuration */
export interface RailCounts {
  panels2: number            // 2-panel sliding
  panels4_oneSide: number    // 4-panel, all slide to one side
  panels4_bothSides: number  // 4-panel, 2 each side
  panels6_oneSide: number
  panels6_bothSides: number
  panels8_oneSide: number
  panels8_bothSides: number
}

// ── 2. ALUMINIUM PROFILES (Window / Door / Awning) ──────────────────

export type ProfileType = 'window' | 'door' | 'awning'

export type WindowSubtype =
  | 'sliding_2' | 'sliding_4' | 'sliding_6' | 'sliding_8'
  | 'opening_1' | 'opening_2'
  | 'fixed_framed' | 'fixed_no_frame'
  | 'removable_framed' | 'removable_no_frame'

export type DoorSubtype =
  | 'sliding_2' | 'sliding_4' | 'sliding_6' | 'sliding_8'
  | 'opening_1' | 'opening_2'

export type AwningSubtype =
  | 'opening_1'
  | 'fixed_framed' | 'fixed_no_frame'
  | 'removable_framed' | 'removable_no_frame'

export type AnySubtype = WindowSubtype | DoorSubtype | AwningSubtype

export type OpenDirection = 'left' | 'right' | 'top' | 'bottom'
export type SlidingDirection = 'one_side' | 'both_sides'  // where panels stack when open

/** A bar profile attached to an aluminium profile, with optional quantity override */
export interface ProfileBarEntry {
  barProfileId: string
  countOverride?: number     // overrides barProfile.horizontalCount/verticalCount/railCounts
}

export interface AluminiumProfile {
  id: string
  name: string
  type: ProfileType
  subtype: AnySubtype
  openDirection?: OpenDirection     // opening & sliding types
  slidingDirection?: SlidingDirection
  bars: ProfileBarEntry[]           // all bar profiles used in this window/door/awning
  consumablesPrice: number          // fixed consumables cost per unit (screws, sealant, etc.)
  serviceDescription: string        // pre-written description shown in quotation
}

// ── 3. FILLING (Glass / Mesh) ────────────────────────────────────────

export type FillingType = 'none' | 'mesh' | 'glass'
export type FillingUnit = 'm2' | 'ft2'

export interface FillingConfig {
  type: FillingType
  pricePerUnit: number
  unit: FillingUnit
}

// ── 4. CALCULATION RESULTS ───────────────────────────────────────────

/** Result of calculating one bar profile against a dimension */
export interface BarCalculation {
  barProfileId: string
  barProfileName: string
  barLengthM: number         // length of one bar (2.5 or 5)
  totalLengthNeededM: number // raw total length required (before rounding)
  roundedLengthM: number     // after rounding to half/full bars
  barsCount: number          // number of bars used (each is full or half)
  pricePerBar: number
  totalCost: number
  glueComponents?: number[]  // if bar needs gluing (e.g. [2,2] → 2 bars glued)
  gluedBarCount?: number     // how many sub-bars needed for gluing
}

/** Complete calculation for one quotation item */
export interface ItemCalculation {
  widthCm: number
  heightCm: number
  areaM2: number
  barCalculations: BarCalculation[]
  fillingAreaM2: number
  fillingCost: number
  consumablesCost: number
  totalMaterialCost: number
  labourDays: number
  labourCost: number          // days × company daily rate
  subtotal: number            // material + labour
  profitMarginPct: number
  profitAmount: number
  finalUnitPrice: number      // subtotal × (1 + margin/100)
}

// ── 5. QUOTATION ITEM ────────────────────────────────────────────────

export interface ItemDiscount {
  enabled: boolean
  type: 'percentage' | 'fixed'
  value: number
}

export interface QuotationItem {
  id: string
  profileType: ProfileType
  profileId: string
  profileName: string
  serviceDescription: string
  widthCm: number
  heightCm: number
  quantity: number
  filling: FillingConfig
  labourDays: number         // days for ONE unit (×quantity for total)
  profitMarginPct: number    // user can override default
  calculation: ItemCalculation
  discount: ItemDiscount
  // Computed values:
  unitFinalPrice: number         // calculation.finalUnitPrice
  unitPriceAfterDiscount: number
  lineTotalBeforeHidden: number  // unitPriceAfterDiscount × quantity
  hiddenCostShare: number        // allocated after hidden costs divided
  lineGrandTotal: number         // lineTotalBeforeHidden + hiddenCostShare
}

// ── 6. HIDDEN COST PROFILES ──────────────────────────────────────────

export type HiddenCostRateType = 'fixed' | 'per_day'

export interface HiddenCostProfile {
  id: string
  name: string
  rateType: HiddenCostRateType
  amount: number                 // if per_day, multiplied by total fabrication days
}

// ── 7. FIXED CHARGED SERVICES (not items — e.g. Powder Coating) ─────

export type FixedServicePricing = 'fixed' | 'per_item' | 'per_m2'

export interface FixedServiceProfile {
  id: string
  name: string                   // e.g. "Powder Coating", "Installation"
  pricingType: FixedServicePricing
  amount: number
  isFixedCharge: true            // marker: not an item in quotation
}

export interface SelectedFixedService {
  serviceProfileId: string
  serviceName: string
  computedAmount: number         // calculated at quotation time
}

// ── 8. CLIENT ────────────────────────────────────────────────────────

export interface Client {
  id: string
  name: string
  company?: string
  email?: string
  phone?: string
  address?: string
  createdAt: string
}

// ── 9. QUOTATION ─────────────────────────────────────────────────────

export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'invoiced'

export interface Quotation {
  id: string
  number: string                  // e.g. "QT-2025-001"
  client: Client
  date: string
  validUntil?: string
  status: QuotationStatus
  items: QuotationItem[]
  fixedServices: SelectedFixedService[]
  hiddenCostProfiles: HiddenCostProfile[]  // selected for this quotation
  depositPercentage: number       // for T&C variable :percentage
  // Derived totals:
  totalFabricationDays: number    // sum of all items' labour days × quantity
  totalMaterialCost: number
  totalLabourCost: number
  totalHiddenCosts: number
  totalFixedServices: number
  grandTotal: number
  // T&C and scheduling:
  fabricationCommencementDate?: string
  termsAndConditions: string      // rendered with variables resolved
  notes?: string
}

// ── 10. INVOICE ──────────────────────────────────────────────────────

export type InvoiceStatus = 'unpaid' | 'partial' | 'paid'

export interface Payment {
  id: string
  date: string
  amount: number
  note?: string
}

export interface Invoice extends Omit<Quotation, 'status' | 'validUntil'> {
  invoiceNumber: string
  invoiceDate: string
  dueDate?: string
  status: InvoiceStatus
  amountPaid: number
  payments: Payment[]
  convertedFromQuotationId?: string
}

// ── 11. ACCOUNTING ───────────────────────────────────────────────────

export type EntryType = 'income' | 'expense'
export type EntrySubType = 'cash_sale' | 'invoice_payment' | 'other_income' | 'expense' | 'purchase'

export interface AccountingEntry {
  id: string
  date: string
  description: string
  category: string
  amount: number
  type: EntryType
  subType: EntrySubType
  linkedInvoiceId?: string
}

// ── 12. CALENDAR ─────────────────────────────────────────────────────

export type CalendarEventType = 'site_visit' | 'installation' | 'fabrication_start' | 'other'

export interface CalendarEvent {
  id: string
  title: string
  type: CalendarEventType
  date: string
  time?: string
  endDate?: string
  clientId?: string
  quotationId?: string
  notes?: string
  googleEventId?: string         // set after syncing to Google Calendar
}

// ── 13. COMPANY SETTINGS ─────────────────────────────────────────────

export interface CompanyInfo {
  name: string
  tagline?: string
  address: string
  email: string
  phone: string
  brn?: string
  logo?: string                  // base64 data URL
  logoSize?: number              // 0–100 percentage
  templateColor?: string         // hex color for PDF header
  // Financial defaults:
  labourDayRate: number          // Rs per working day
  defaultProfitMargin: number    // percentage
  currency: string               // e.g. "Rs"
  // T&C template with variables:
  // :days → totalFabricationDays
  // :percentage25%, :percentage50%, :percentage75%, :percentage100%
  termsTemplate: string
}

// ── 14. APP STATE ─────────────────────────────────────────────────────

export interface AppState {
  companyInfo: CompanyInfo
  barProfiles: BarProfile[]
  aluminiumProfiles: AluminiumProfile[]
  hiddenCostProfiles: HiddenCostProfile[]
  fixedServiceProfiles: FixedServiceProfile[]
  clients: Client[]
  quotations: Quotation[]
  invoices: Invoice[]
  entries: AccountingEntry[]
  calendarEvents: CalendarEvent[]
  theme: 'light' | 'dark'
}

// ── 15. HELPERS / CONSTANTS ───────────────────────────────────────────

export const STANDARD_BAR_LENGTHS = [2.5, 5] as const
export type StandardBarLength = typeof STANDARD_BAR_LENGTHS[number]

export const PROFILE_SUBTYPES: Record<ProfileType, { label: string; value: AnySubtype }[]> = {
  window: [
    { label: 'Sliding — 2 Panels',           value: 'sliding_2' },
    { label: 'Sliding — 4 Panels',           value: 'sliding_4' },
    { label: 'Sliding — 6 Panels',           value: 'sliding_6' },
    { label: 'Sliding — 8 Panels',           value: 'sliding_8' },
    { label: 'Opening — 1 Panel',            value: 'opening_1' },
    { label: 'Opening — 2 Panels',           value: 'opening_2' },
    { label: 'Fixed — With Frame',           value: 'fixed_framed' },
    { label: 'Fixed — Without Frame',        value: 'fixed_no_frame' },
    { label: 'Removable — With Frame',       value: 'removable_framed' },
    { label: 'Removable — Without Frame',    value: 'removable_no_frame' },
  ],
  door: [
    { label: 'Sliding — 2 Panels',           value: 'sliding_2' },
    { label: 'Sliding — 4 Panels',           value: 'sliding_4' },
    { label: 'Sliding — 6 Panels',           value: 'sliding_6' },
    { label: 'Sliding — 8 Panels',           value: 'sliding_8' },
    { label: 'Opening — 1 Panel',            value: 'opening_1' },
    { label: 'Opening — 2 Panels',           value: 'opening_2' },
  ],
  awning: [
    { label: 'Opening — 1 Panel',            value: 'opening_1' },
    { label: 'Fixed — With Frame',           value: 'fixed_framed' },
    { label: 'Fixed — Without Frame',        value: 'fixed_no_frame' },
    { label: 'Removable — With Frame',       value: 'removable_framed' },
    { label: 'Removable — Without Frame',    value: 'removable_no_frame' },
  ],
}

export const DEFAULT_TERMS_TEMPLATE = `
Terms and Conditions

1. This quotation is valid for 30 days from the date of issue.
2. A deposit of :percentage50% is required upon order confirmation.
3. Estimated fabrication time: :days working day(s) from commencement date.
4. The remaining balance is due upon completion and before installation.
5. All aluminium profiles and glass/mesh are subject to availability.
6. Any changes to specifications after order confirmation may affect pricing.
7. Warranty: 1 year on workmanship from date of installation.
`.trim()

export const DEFAULT_COMPANY_INFO: CompanyInfo = {
  name: '',
  address: '',
  email: '',
  phone: '',
  labourDayRate: 1500,
  defaultProfitMargin: 20,
  currency: 'Rs',
  termsTemplate: DEFAULT_TERMS_TEMPLATE,
  templateColor: '#F97316',
}
