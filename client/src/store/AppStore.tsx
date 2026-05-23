import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react'
import { apiLoadData, apiSaveData } from '../lib/api'
import type {
  AppState, BarProfile, AluminiumProfile, HiddenCostProfile,
  FixedServiceProfile, Client, Quotation, Invoice,
  AccountingEntry, CalendarEvent, CompanyInfo,
} from '../types'
import { DEFAULT_COMPANY_INFO } from '../types'

// ── Initial State ──────────────────────────────────────────────────────────
const initialState: AppState = {
  companyInfo:          DEFAULT_COMPANY_INFO,
  barProfiles:          [],
  aluminiumProfiles:    [],
  hiddenCostProfiles:   [],
  fixedServiceProfiles: [],
  clients:              [],
  quotations:           [],
  invoices:             [],
  entries:              [],
  calendarEvents:       [],
  theme:                'light',
}

// ── Actions ────────────────────────────────────────────────────────────────
type Action =
  | { type: 'HYDRATE';               payload: Partial<AppState> }
  | { type: 'SET_COMPANY_INFO';      payload: CompanyInfo }
  | { type: 'SET_THEME';             payload: 'light' | 'dark' }
  | { type: 'ADD_BAR_PROFILE';       payload: BarProfile }
  | { type: 'UPDATE_BAR_PROFILE';    payload: BarProfile }
  | { type: 'DELETE_BAR_PROFILE';    payload: string }
  | { type: 'ADD_ALUMINIUM_PROFILE';    payload: AluminiumProfile }
  | { type: 'UPDATE_ALUMINIUM_PROFILE'; payload: AluminiumProfile }
  | { type: 'DELETE_ALUMINIUM_PROFILE'; payload: string }
  | { type: 'ADD_HIDDEN_COST';       payload: HiddenCostProfile }
  | { type: 'UPDATE_HIDDEN_COST';    payload: HiddenCostProfile }
  | { type: 'DELETE_HIDDEN_COST';    payload: string }
  | { type: 'ADD_FIXED_SERVICE';     payload: FixedServiceProfile }
  | { type: 'UPDATE_FIXED_SERVICE';  payload: FixedServiceProfile }
  | { type: 'DELETE_FIXED_SERVICE';  payload: string }
  | { type: 'ADD_CLIENT';            payload: Client }
  | { type: 'UPDATE_CLIENT';         payload: Client }
  | { type: 'DELETE_CLIENT';         payload: string }
  | { type: 'ADD_QUOTATION';         payload: Quotation }
  | { type: 'UPDATE_QUOTATION';      payload: Quotation }
  | { type: 'DELETE_QUOTATION';      payload: string }
  | { type: 'ADD_INVOICE';           payload: Invoice }
  | { type: 'UPDATE_INVOICE';        payload: Invoice }
  | { type: 'DELETE_INVOICE';        payload: string }
  | { type: 'ADD_ENTRY';             payload: AccountingEntry }
  | { type: 'DELETE_ENTRY';          payload: string }
  | { type: 'ADD_CALENDAR_EVENT';    payload: CalendarEvent }
  | { type: 'UPDATE_CALENDAR_EVENT'; payload: CalendarEvent }
  | { type: 'DELETE_CALENDAR_EVENT'; payload: string }

// ── Reducer ────────────────────────────────────────────────────────────────
function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE': return { ...initialState, ...action.payload }

    case 'SET_COMPANY_INFO':  return { ...state, companyInfo: action.payload }
    case 'SET_THEME':         return { ...state, theme: action.payload }

    case 'ADD_BAR_PROFILE':    return { ...state, barProfiles: [...state.barProfiles, action.payload] }
    case 'UPDATE_BAR_PROFILE': return { ...state, barProfiles: state.barProfiles.map(p => p.id === action.payload.id ? action.payload : p) }
    case 'DELETE_BAR_PROFILE': return { ...state, barProfiles: state.barProfiles.filter(p => p.id !== action.payload) }

    case 'ADD_ALUMINIUM_PROFILE':    return { ...state, aluminiumProfiles: [...state.aluminiumProfiles, action.payload] }
    case 'UPDATE_ALUMINIUM_PROFILE': return { ...state, aluminiumProfiles: state.aluminiumProfiles.map(p => p.id === action.payload.id ? action.payload : p) }
    case 'DELETE_ALUMINIUM_PROFILE': return { ...state, aluminiumProfiles: state.aluminiumProfiles.filter(p => p.id !== action.payload) }

    case 'ADD_HIDDEN_COST':    return { ...state, hiddenCostProfiles: [...state.hiddenCostProfiles, action.payload] }
    case 'UPDATE_HIDDEN_COST': return { ...state, hiddenCostProfiles: state.hiddenCostProfiles.map(p => p.id === action.payload.id ? action.payload : p) }
    case 'DELETE_HIDDEN_COST': return { ...state, hiddenCostProfiles: state.hiddenCostProfiles.filter(p => p.id !== action.payload) }

    case 'ADD_FIXED_SERVICE':    return { ...state, fixedServiceProfiles: [...state.fixedServiceProfiles, action.payload] }
    case 'UPDATE_FIXED_SERVICE': return { ...state, fixedServiceProfiles: state.fixedServiceProfiles.map(p => p.id === action.payload.id ? action.payload : p) }
    case 'DELETE_FIXED_SERVICE': return { ...state, fixedServiceProfiles: state.fixedServiceProfiles.filter(p => p.id !== action.payload) }

    case 'ADD_CLIENT':    return { ...state, clients: [...state.clients, action.payload] }
    case 'UPDATE_CLIENT': return { ...state, clients: state.clients.map(c => c.id === action.payload.id ? action.payload : c) }
    case 'DELETE_CLIENT': return { ...state, clients: state.clients.filter(c => c.id !== action.payload) }

    case 'ADD_QUOTATION':    return { ...state, quotations: [...state.quotations, action.payload] }
    case 'UPDATE_QUOTATION': return { ...state, quotations: state.quotations.map(q => q.id === action.payload.id ? action.payload : q) }
    case 'DELETE_QUOTATION': return { ...state, quotations: state.quotations.filter(q => q.id !== action.payload) }

    case 'ADD_INVOICE':    return { ...state, invoices: [...state.invoices, action.payload] }
    case 'UPDATE_INVOICE': return { ...state, invoices: state.invoices.map(i => i.id === action.payload.id ? action.payload : i) }
    case 'DELETE_INVOICE': return { ...state, invoices: state.invoices.filter(i => i.id !== action.payload) }

    case 'ADD_ENTRY':    return { ...state, entries: [...state.entries, action.payload] }
    case 'DELETE_ENTRY': return { ...state, entries: state.entries.filter(e => e.id !== action.payload) }

    case 'ADD_CALENDAR_EVENT':    return { ...state, calendarEvents: [...state.calendarEvents, action.payload] }
    case 'UPDATE_CALENDAR_EVENT': return { ...state, calendarEvents: state.calendarEvents.map(e => e.id === action.payload.id ? action.payload : e) }
    case 'DELETE_CALENDAR_EVENT': return { ...state, calendarEvents: state.calendarEvents.filter(e => e.id !== action.payload) }

    default: return state
  }
}

// ── Context ────────────────────────────────────────────────────────────────
interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<Action>
  syncStatus: 'idle' | 'saving' | 'saved' | 'error'
}
const AppContext = createContext<AppContextValue | null>(null)

// ── Provider ───────────────────────────────────────────────────────────────
const LS_KEY = 'alumfab_v1'

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch]     = useReducer(reducer, initialState)
  const [syncStatus, setSyncStatus] = React.useState<'idle'|'saving'|'saved'|'error'>('idle')
  const saveTimer             = useRef<ReturnType<typeof setTimeout>>()
  const isFirstLoad           = useRef(true)
  const hasToken              = !!localStorage.getItem('pcp_token')

  // ── On mount: load data ──────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      if (hasToken) {
        // Try server first
        try {
          const { data } = await apiLoadData()
          if (data) { dispatch({ type: 'HYDRATE', payload: data }); return }
        } catch { /* server unreachable, fall through to localStorage */ }
      }
      // Fall back to localStorage
      try {
        const saved = localStorage.getItem(LS_KEY)
        if (saved) dispatch({ type: 'HYDRATE', payload: JSON.parse(saved) })
      } catch { /* ignore */ }
    }
    load()
  }, [])

  // ── Apply dark mode ──────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark')
  }, [state.theme])

  // ── Auto-save: localStorage always, server if token exists ───────────────
  useEffect(() => {
    if (isFirstLoad.current) { isFirstLoad.current = false; return }

    // Always save to localStorage immediately
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)) } catch { /* ignore */ }

    // Debounce server save by 2s
    if (!hasToken) return
    clearTimeout(saveTimer.current)
    setSyncStatus('saving')
    saveTimer.current = setTimeout(async () => {
      try {
        await apiSaveData(state)
        setSyncStatus('saved')
        setTimeout(() => setSyncStatus('idle'), 2000)
      } catch {
        setSyncStatus('error')
        setTimeout(() => setSyncStatus('idle'), 3000)
      }
    }, 2000)

    return () => clearTimeout(saveTimer.current)
  }, [state])

  return (
    <AppContext.Provider value={{ state, dispatch, syncStatus }}>
      {children}
    </AppContext.Provider>
  )
}

// ── Hook ───────────────────────────────────────────────────────────────────
export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

// ── Action creators ────────────────────────────────────────────────────────
export function useAppActions() {
  const { dispatch } = useApp()
  return {
    setCompanyInfo:         (p: CompanyInfo)          => dispatch({ type: 'SET_COMPANY_INFO',         payload: p }),
    setTheme:               (p: 'light'|'dark')        => dispatch({ type: 'SET_THEME',                payload: p }),
    addBarProfile:          (p: BarProfile)             => dispatch({ type: 'ADD_BAR_PROFILE',          payload: p }),
    updateBarProfile:       (p: BarProfile)             => dispatch({ type: 'UPDATE_BAR_PROFILE',       payload: p }),
    deleteBarProfile:       (id: string)                => dispatch({ type: 'DELETE_BAR_PROFILE',       payload: id }),
    addAluminiumProfile:    (p: AluminiumProfile)       => dispatch({ type: 'ADD_ALUMINIUM_PROFILE',    payload: p }),
    updateAluminiumProfile: (p: AluminiumProfile)       => dispatch({ type: 'UPDATE_ALUMINIUM_PROFILE', payload: p }),
    deleteAluminiumProfile: (id: string)                => dispatch({ type: 'DELETE_ALUMINIUM_PROFILE', payload: id }),
    addHiddenCost:          (p: HiddenCostProfile)      => dispatch({ type: 'ADD_HIDDEN_COST',          payload: p }),
    updateHiddenCost:       (p: HiddenCostProfile)      => dispatch({ type: 'UPDATE_HIDDEN_COST',       payload: p }),
    deleteHiddenCost:       (id: string)                => dispatch({ type: 'DELETE_HIDDEN_COST',       payload: id }),
    addFixedService:        (p: FixedServiceProfile)    => dispatch({ type: 'ADD_FIXED_SERVICE',        payload: p }),
    updateFixedService:     (p: FixedServiceProfile)    => dispatch({ type: 'UPDATE_FIXED_SERVICE',     payload: p }),
    deleteFixedService:     (id: string)                => dispatch({ type: 'DELETE_FIXED_SERVICE',     payload: id }),
    addClient:              (c: Client)                 => dispatch({ type: 'ADD_CLIENT',               payload: c }),
    updateClient:           (c: Client)                 => dispatch({ type: 'UPDATE_CLIENT',            payload: c }),
    deleteClient:           (id: string)                => dispatch({ type: 'DELETE_CLIENT',            payload: id }),
    addQuotation:           (q: Quotation)              => dispatch({ type: 'ADD_QUOTATION',            payload: q }),
    updateQuotation:        (q: Quotation)              => dispatch({ type: 'UPDATE_QUOTATION',         payload: q }),
    deleteQuotation:        (id: string)                => dispatch({ type: 'DELETE_QUOTATION',         payload: id }),
    addInvoice:             (i: Invoice)                => dispatch({ type: 'ADD_INVOICE',              payload: i }),
    updateInvoice:          (i: Invoice)                => dispatch({ type: 'UPDATE_INVOICE',           payload: i }),
    deleteInvoice:          (id: string)                => dispatch({ type: 'DELETE_INVOICE',           payload: id }),
    addEntry:               (e: AccountingEntry)        => dispatch({ type: 'ADD_ENTRY',                payload: e }),
    deleteEntry:            (id: string)                => dispatch({ type: 'DELETE_ENTRY',             payload: id }),
    addCalendarEvent:       (e: CalendarEvent)          => dispatch({ type: 'ADD_CALENDAR_EVENT',       payload: e }),
    updateCalendarEvent:    (e: CalendarEvent)          => dispatch({ type: 'UPDATE_CALENDAR_EVENT',    payload: e }),
    deleteCalendarEvent:    (id: string)                => dispatch({ type: 'DELETE_CALENDAR_EVENT',    payload: id }),
  }
}
