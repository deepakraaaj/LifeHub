"use client"

import { useState, useEffect, useCallback } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit,
  MapPin,
  Calendar,
  X,
  Globe,
  Plane,
  Car,
  Ship,
  Train,
  Bike as Bicycle,
  Info,
} from "lucide-react"
import { useDebounce } from "@/hooks/use-debounce"

// Travel map only on client
const TravelMap = dynamic(() => import("@/components/travel-map"), { ssr: false })

// --- Supabase ----------------------------------------------------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
const supabase =
  SUPABASE_URL && SUPABASE_KEY && !/your-project\.supabase\.co/i.test(SUPABASE_URL)
    ? createClient(SUPABASE_URL, SUPABASE_KEY)
    : null

const isSupabaseAuthError = (err: unknown) =>
  typeof err === "object" &&
  err !== null &&
  "message" in err &&
  typeof (err as any).message === "string" &&
  (/(row-level security|permission denied|auth)/i.test((err as any).message))

// --- Types -------------------------------------------------------------------
type Transport = "plane" | "car" | "ship" | "train" | "bicycle" | ""

interface TravelEntry {
  id: string
  user_id: string | null
  // UI fields
  destination: string
  notes: string
  start_date: string // YYYY-MM-DD
  end_date: string // YYYY-MM-DD (UI-only; DB stores only one date)
  transportation: Transport
  latitude: number | null
  longitude: number | null
  photos: string[]
  videos: string[] // UI-only
  accommodation: string // UI-only
  budget: number // UI-only
  currency: string // UI-only
  rating: number // UI-only
  tags: string[]
  created_at: string
  __source?: "supabase" | "local"
}

interface DbTravelPayload {
  user_id: string | null
  title: string
  description: string | null
  location: string
  latitude: number | null
  longitude: number | null
  date: string // YYYY-MM-DD
  photos: string[] | null
  tags: string[] | null
}

// --- Helpers -----------------------------------------------------------------
const toNull = <T extends string | number | undefined | null>(v: T) =>
  v === "" || v === undefined ? null : (v as any)

const parseLat = (v: string | number): number | null => {
  const n = typeof v === "string" ? Number.parseFloat(v) : v
  if (Number.isNaN(n)) return null
  return Math.max(-90, Math.min(90, n))
}

const parseLng = (v: string | number): number | null => {
  const n = typeof v === "string" ? Number.parseFloat(v) : v
  if (Number.isNaN(n)) return null
  return Math.max(-180, Math.min(180, n))
}

const makeDbPayload = (userId: string | null, form: {
  destination: string
  notes: string
  start_date: string
  photos: string[]
  tags: string[]
  latitude: string | number
  longitude: string | number
}): DbTravelPayload => ({
  user_id: userId,
  title: form.destination.trim(),                // map UI -> DB
  description: toNull(form.notes?.trim()),
  location: form.destination.trim(),
  latitude: parseLat(form.latitude),
  longitude: parseLng(form.longitude),
  date: form.start_date,                         // DB has a single `date`
  photos: form.photos?.length ? form.photos : null,
  tags: form.tags?.length ? form.tags : null,
})

const dbRowToUi = (row: any): TravelEntry => ({
  id: row.id,
  user_id: row.user_id ?? null,
  destination: row.location ?? row.title ?? "",
  notes: row.description ?? "",
  start_date: row.date,               // DB date -> UI start_date
  end_date: row.date,                 // default to same day
  transportation: "",                 // UI-only (local)
  latitude: row.latitude === null ? null : Number(row.latitude),
  longitude: row.longitude === null ? null : Number(row.longitude),
  photos: Array.isArray(row.photos) ? row.photos : [],
  videos: [],                         // UI-only
  accommodation: "",                  // UI-only
  budget: 0,                          // UI-only
  currency: "USD",                    // UI-only
  rating: 5,                          // UI-only
  tags: Array.isArray(row.tags) ? row.tags : [],
  created_at: row.created_at ?? new Date().toISOString(),
  __source: "supabase",
})

// Merge DB items with local-only metadata for same id
const overlayLocalMeta = (db: TravelEntry[], local: TravelEntry[]) =>
  db.map(d => {
    const l = local.find(x => x.id === d.id)
    return l ? { ...d, ...pickLocalMeta(l) } : d
  })

const pickLocalMeta = (e: TravelEntry): Partial<TravelEntry> => ({
  end_date: e.end_date,
  transportation: e.transportation,
  videos: e.videos,
  accommodation: e.accommodation,
  budget: e.budget,
  currency: e.currency,
  rating: e.rating,
})

// --- Component ---------------------------------------------------------------
export default function TravelPage() {
  const [entries, setEntries] = useState<TravelEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [supaUserId, setSupaUserId] = useState<string | null>(null)
  const router = useRouter()

  // toast
  const [toast, setToast] = useState<{ msg: string; tone?: "success" | "warning" | "error" | "info" } | null>(null)
  const showToast = (msg: string, tone: "success" | "warning" | "error" | "info" = "info") => {
    setToast({ msg, tone })
    window.clearTimeout((showToast as any)._t)
    ;(showToast as any)._t = window.setTimeout(() => setToast(null), 2200)
  }

  // form fields
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TravelEntry | null>(null)

  const [formDestination, setFormDestination] = useState("")
  const [formNotes, setFormNotes] = useState("")
  const [formStartDate, setFormStartDate] = useState("")
  const [formEndDate, setFormEndDate] = useState("")
  const [formTransportation, setFormTransportation] = useState<Transport>("")
  const [formLatitude, setFormLatitude] = useState<number | string>("")
  const [formLongitude, setFormLongitude] = useState<number | string>("")
  const [formPhotos, setFormPhotos] = useState<string[]>([])
  const [formVideos, setFormVideos] = useState<string[]>([])
  const [formAccommodation, setFormAccommodation] = useState("")
  const [formBudget, setFormBudget] = useState<number>(0)
  const [formCurrency, setFormCurrency] = useState("USD")
  const [formRating, setFormRating] = useState<number>(5)
  const [formTags, setFormTags] = useState("")

  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearchQuery = useDebounce(searchQuery, 400)

  // --- Load user + session ---------------------------------------------------
  useEffect(() => {
    const u = localStorage.getItem("lifehub_user")
    if (!u) {
      router.push("/auth")
      return
    }
    const parsed = JSON.parse(u)
    setUser(parsed)

    ;(async () => {
      if (supabase) {
        try {
          const { data } = await supabase.auth.getUser()
          setSupaUserId(data?.user?.id ?? null)
        } catch {
          setSupaUserId(null)
        }
      }
      await loadEntries(parsed.id, supaUserId)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  useEffect(() => {
    if (user?.id) loadEntries(user.id, supaUserId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supaUserId])

  // --- Load entries ----------------------------------------------------------
  const loadEntries = async (localUserId: string, supaId: string | null) => {
    setIsLoading(true)
    try {
      let dbItems: TravelEntry[] = []

      if (supabase && supaId) {
        try {
          const { data, error } = await supabase
            .from("travel_entries")
            .select("*")
            .eq("user_id", supaId)
            .order("date", { ascending: false })

          if (error) throw error
          dbItems = (data ?? []).map(dbRowToUi)
        } catch (err) {
          console.warn("Supabase fetch failed, will merge with local.", err)
          if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; showing local data", "warning")
        }
      } else if (supabase && !supaId) {
        showToast("No Supabase session; showing local data", "warning")
      }

      const localItems: TravelEntry[] = JSON.parse(
        localStorage.getItem(`lifehub_travel_${localUserId}`) || "[]"
      ).map((e: TravelEntry) => ({ ...e, __source: e.__source ?? "local" }))

      // overlay local-only meta onto DB items + add local-only entries
      const merged = overlayLocalMeta(dbItems, localItems)
      const localOnly = localItems.filter(l => !dbItems.some(d => d.id === l.id))
      const finalList = [...merged, ...localOnly]

      setEntries(finalList)
      showToast(
        supabase && supaId
          ? `Loaded ${merged.length} from Supabase, ${localOnly.length} from local`
          : `Loaded ${finalList.length} from local`,
        supabase && supaId ? "info" : "warning"
      )
    } catch (e) {
      console.error(e)
      setEntries([])
      showToast("Failed to load trips", "error")
    } finally {
      setIsLoading(false)
    }
  }

  // --- Form helpers ----------------------------------------------------------
  const resetForm = () => {
    setFormDestination("")
    setFormNotes("")
    setFormStartDate("")
    setFormEndDate("")
    setFormTransportation("")
    setFormLatitude("")
    setFormLongitude("")
    setFormPhotos([])
    setFormVideos([])
    setFormAccommodation("")
    setFormBudget(0)
    setFormCurrency("USD")
    setFormRating(5)
    setFormTags("")
    setShowAddForm(false)
    setEditingEntry(null)
  }

  const editEntry = (entry: TravelEntry) => {
    setEditingEntry(entry)
    setFormDestination(entry.destination)
    setFormNotes(entry.notes)
    setFormStartDate(entry.start_date)
    setFormEndDate(entry.end_date)
    setFormTransportation(entry.transportation || "")
    setFormLatitude(entry.latitude ?? "")
    setFormLongitude(entry.longitude ?? "")
    setFormPhotos(entry.photos || [])
    setFormVideos(entry.videos || [])
    setFormAccommodation(entry.accommodation || "")
    setFormBudget(entry.budget || 0)
    setFormCurrency(entry.currency || "USD")
    setFormRating(entry.rating || 5)
    setFormTags(entry.tags?.join(", ") || "")
    setShowAddForm(true)
    showToast(entry.__source === "supabase" ? "Editing Supabase trip" : "Editing local trip", "info")
  }

  // --- CRUD: Add / Update / Delete ------------------------------------------
  const persistLocalList = (list: TravelEntry[]) => {
    localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(list))
  }

  const addEntry = async () => {
    if (!formDestination.trim() || !formStartDate.trim() || !user) return

    const baseUi: TravelEntry = {
      id: crypto.randomUUID(),
      user_id: supaUserId ?? null,
      destination: formDestination.trim(),
      notes: formNotes,
      start_date: formStartDate,
      end_date: formEndDate || formStartDate,
      transportation: formTransportation || "",
      latitude: parseLat(formLatitude),
      longitude: parseLng(formLongitude),
      photos: formPhotos,
      videos: formVideos,
      accommodation: formAccommodation,
      budget: formBudget,
      currency: formCurrency,
      rating: formRating,
      tags: formTags.split(",").map(t => t.trim()).filter(Boolean),
      created_at: new Date().toISOString(),
      __source: supaUserId ? "supabase" : "local",
    }

    let savedToSupabase = false
    let uiEntry = { ...baseUi }

    if (supabase && supaUserId) {
      try {
        const payload = makeDbPayload(supaUserId, {
          destination: baseUi.destination,
          notes: baseUi.notes,
          start_date: baseUi.start_date,
          photos: baseUi.photos,
          tags: baseUi.tags,
          latitude: formLatitude,
          longitude: formLongitude,
        })
        const { data, error } = await supabase.from("travel_entries").insert([payload]).select().single()
        if (error) throw error

        savedToSupabase = true
        uiEntry = {
          ...uiEntry,
          id: data.id,
          user_id: data.user_id,
          destination: data.location,
          notes: data.description ?? "",
          start_date: data.date,
          // keep UI-only end_date etc as entered
          photos: Array.isArray(data.photos) ? data.photos : [],
          tags: Array.isArray(data.tags) ? data.tags : [],
          created_at: data.created_at ?? uiEntry.created_at,
          __source: "supabase",
        }
      } catch (err) {
        console.warn("Supabase insert failed, saving locally.", err)
        if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; saved locally", "warning")
      }
    } else if (supabase && !supaUserId) {
      showToast("No Supabase session; saved locally", "warning")
    }

    const next = [uiEntry, ...entries]
    setEntries(next)
    persistLocalList(next)
    showToast(savedToSupabase ? "Trip saved to Supabase" : "Trip saved locally", savedToSupabase ? "success" : "warning")

    // Life points (local)
    const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + 20 }
    localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))

    resetForm()
  }

  const updateEntry = async () => {
    if (!editingEntry || !formDestination.trim() || !formStartDate.trim() || !user) return

    let updated: TravelEntry = {
      ...editingEntry,
      destination: formDestination.trim(),
      notes: formNotes,
      start_date: formStartDate,
      end_date: formEndDate || formStartDate,
      transportation: formTransportation || "",
      latitude: parseLat(formLatitude),
      longitude: parseLng(formLongitude),
      photos: formPhotos,
      videos: formVideos,
      accommodation: formAccommodation,
      budget: formBudget,
      currency: formCurrency,
      rating: formRating,
      tags: formTags.split(",").map(t => t.trim()).filter(Boolean),
    }

    let savedToSupabase = false

    if (supabase && supaUserId && editingEntry.__source === "supabase") {
      try {
        const payload = makeDbPayload(supaUserId, {
          destination: updated.destination,
          notes: updated.notes,
          start_date: updated.start_date,
          photos: updated.photos,
          tags: updated.tags,
          latitude: updated.latitude ?? "",
          longitude: updated.longitude ?? "",
        })
        const { data, error } = await supabase
          .from("travel_entries")
          .update(payload)
          .eq("id", editingEntry.id)
          .eq("user_id", supaUserId)
          .select()
          .single()

        if (error) throw error
        savedToSupabase = true
        updated = {
          ...updated,
          destination: data.location,
          notes: data.description ?? "",
          start_date: data.date,
          photos: Array.isArray(data.photos) ? data.photos : [],
          tags: Array.isArray(data.tags) ? data.tags : [],
          __source: "supabase",
        }
      } catch (err) {
        console.warn("Supabase update failed; keeping local changes.", err)
        if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; updated locally", "warning")
      }
    } else if (supabase && !supaUserId && editingEntry.__source === "supabase") {
      showToast("No Supabase session; updated locally", "warning")
    }

    const next = entries.map(e => (e.id === editingEntry.id ? updated : e))
    setEntries(next)
    persistLocalList(next)
    showToast(savedToSupabase ? "Trip updated in Supabase" : "Trip updated locally", savedToSupabase ? "success" : "warning")
    resetForm()
  }

  const deleteEntry = async (entryId: string) => {
    let deletedInSupabase = false
    const target = entries.find(e => e.id === entryId)

    if (supabase && supaUserId && target?.__source === "supabase") {
      try {
        const { error } = await supabase
          .from("travel_entries")
          .delete()
          .eq("id", entryId)
          .eq("user_id", supaUserId)
        if (error) throw error
        deletedInSupabase = true
      } catch (err) {
        console.warn("Supabase delete failed; removing locally.", err)
        if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; deleted locally", "warning")
      }
    } else if (supabase && !supaUserId && target?.__source === "supabase") {
      showToast("No Supabase session; deleted locally", "warning")
    }

    const next = entries.filter(e => e.id !== entryId)
    setEntries(next)
    persistLocalList(next)
    showToast(deletedInSupabase ? "Deleted from Supabase" : "Deleted locally", deletedInSupabase ? "success" : "warning")
  }

  // --- Derived data ----------------------------------------------------------
  const totalTrips = entries.length
  const totalDestinations = new Set(entries.map(e => e.destination)).size
  const totalDaysTraveled = entries.reduce((sum, e) => {
    const start = new Date(e.start_date)
    const end = new Date(e.end_date || e.start_date)
    const diff = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1)
    return sum + diff
  }, 0)

  const handleSearch = useCallback((q: string) => setSearchQuery(q), [])
  const filteredEntries = entries.filter(entry => {
    const q = debouncedSearchQuery.toLowerCase()
    return (
      entry.destination.toLowerCase().includes(q) ||
      entry.notes.toLowerCase().includes(q) ||
      entry.accommodation.toLowerCase().includes(q) ||
      entry.tags.some(t => t.toLowerCase().includes(q))
    )
  })

  const getTransportationIcon = (t: Transport) =>
    t === "plane" ? <Plane className="w-4 h-4" /> :
    t === "car" ? <Car className="w-4 h-4" /> :
    t === "ship" ? <Ship className="w-4 h-4" /> :
    t === "train" ? <Train className="w-4 h-4" /> :
    t === "bicycle" ? <Bicycle className="w-4 h-4" /> : null

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Travel Journal</h1>
                <p className="text-gray-400 text-sm">Document your adventures and explore new places</p>
              </div>
            </div>
            {!showAddForm && (
              <Button
                onClick={() => setShowAddForm(true)}
                className="w-full sm:w-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Trip
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10 text-white">
            <CardHeader className="flex items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Trips</CardTitle>
              <Globe className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTrips}</div>
              <p className="text-xs text-gray-400">Trips recorded</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10 text-white">
            <CardHeader className="flex items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unique Destinations</CardTitle>
              <MapPin className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalDestinations}</div>
              <p className="text-xs text-gray-400">Places explored</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10 text-white">
            <CardHeader className="flex items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Days Traveled</CardTitle>
              <Calendar className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalDaysTraveled}</div>
              <p className="text-xs text-gray-400">Days on the road</p>
            </CardContent>
          </Card>
        </div>

        {/* Form */}
        {showAddForm && (
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>{editingEntry ? "Edit Travel Entry" : "New Travel Entry"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="destination" className="text-white">Destination *</Label>
                <Input
                  id="destination"
                  placeholder="e.g., Paris, France"
                  value={formDestination}
                  onChange={(e) => setFormDestination(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Start Date *</Label>
                  <Input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">End Date</Label>
                  <Input
                    type="date"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-white">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Memories, tips, or highlights from your trip..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="min-h-24 bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Latitude (optional)</Label>
                  <Input
                    type="number"
                    step="0.000001"
                    placeholder="48.8566"
                    value={formLatitude}
                    onChange={(e) => setFormLatitude(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Longitude (optional)</Label>
                  <Input
                    type="number"
                    step="0.000001"
                    placeholder="2.3522"
                    value={formLongitude}
                    onChange={(e) => setFormLongitude(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Transportation</Label>
                <div className="flex flex-wrap gap-2">
                  {(["plane", "car", "ship", "train", "bicycle"] as const).map(t => (
                    <Button
                      key={t}
                      variant={formTransportation === t ? "default" : "outline"}
                      size="sm"
                      onClick={() => setFormTransportation(t)}
                      className={
                        formTransportation === t
                          ? "bg-purple-500 hover:bg-purple-600 border-0"
                          : "border-white/20 text-white hover:bg-white/10"
                      }
                    >
                      {getTransportationIcon(t)}
                      <span className="ml-2 capitalize">{t}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Photos (comma-separated URLs)</Label>
                <Input
                  type="text"
                  placeholder="url1, url2, url3"
                  value={formPhotos.join(",")}
                  onChange={(e) => setFormPhotos(e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-white">Videos (comma-separated URLs, local only)</Label>
                <Input
                  type="text"
                  placeholder="url1, url2"
                  value={formVideos.join(",")}
                  onChange={(e) => setFormVideos(e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Accommodation (local only)</Label>
                  <Input
                    placeholder="Airbnb, hotel..."
                    value={formAccommodation}
                    onChange={(e) => setFormAccommodation(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Budget (local only)</Label>
                  <Input
                    type="number"
                    placeholder="1000"
                    value={formBudget}
                    onChange={(e) => setFormBudget(Number(e.target.value))}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Currency (local only)</Label>
                  <Input
                    placeholder="USD, INR"
                    value={formCurrency}
                    onChange={(e) => setFormCurrency(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Rating (1–5, local only)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={formRating}
                    onChange={(e) => setFormRating(Number(e.target.value))}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Tags (comma-separated)</Label>
                  <Input
                    type="text"
                    placeholder="adventure, cultural"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="flex gap-4 max-sm:flex-col pt-2">
                <Button
                  onClick={editingEntry ? updateEntry : addEntry}
                  disabled={!formDestination.trim() || !formStartDate.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plane className="w-4 h-4 mr-2" />
                  {editingEntry ? "Update Trip" : "Save Trip"}
                </Button>
                <Button
                  onClick={resetForm}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10 bg-transparent"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Map */}
        <Card className="bg-white/5 backdrop-blur-md border border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Your Travel Map</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] sm:h-[380px] md:h-[420px] rounded-lg overflow-hidden">
              <TravelMap entries={filteredEntries} />
            </div>
          </CardContent>
        </Card>

        {/* List + Search */}
        <div className="space-y-6">
          <Input
            type="search"
            placeholder="Search destinations, notes, etc..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
          />

          {filteredEntries.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <Globe className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No travel entries yet</h3>
                <p className="text-gray-400 mb-4">Start documenting your adventures by adding your first trip!</p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="w-full sm:w-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Trip
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredEntries.map((entry) => (
              <Card key={entry.id} className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <MapPin className="w-5 h-5 text-blue-400 shrink-0" />
                        <h3 className="text-xl font-bold text-white truncate">{entry.destination}</h3>
                        <span
                          className={
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs border " +
                            (entry.__source === "supabase"
                              ? "bg-green-500/15 text-green-200 border-green-500/30"
                              : "bg-slate-500/15 text-slate-200 border-slate-500/30")
                          }
                          title={entry.__source === "supabase" ? "Stored in Supabase" : "Stored locally"}
                        >
                          <Info className="w-3 h-3" />
                          {entry.__source === "supabase" ? "Supabase" : "Local"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-gray-400 text-sm mb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {new Date(entry.start_date).toLocaleDateString()}
                            {entry.end_date && entry.end_date !== entry.start_date
                              ? ` – ${new Date(entry.end_date).toLocaleDateString()}`
                              : ""}
                          </span>
                        </div>
                        {entry.transportation && (
                          <div className="flex items-center gap-1">
                            {getTransportationIcon(entry.transportation)}
                            <span className="capitalize">{entry.transportation}</span>
                          </div>
                        )}
                      </div>

                      {entry.notes && <p className="text-gray-300 leading-relaxed">{entry.notes}</p>}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => editEntry(entry)}
                        className="text-gray-400 hover:text-white p-1"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteEntry(entry.id)}
                        className="text-red-400 hover:text-red-300 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={
            "fixed bottom-4 right-4 z-[60] px-4 py-3 rounded-xl shadow-lg border backdrop-blur-md " +
            (toast.tone === "success"
              ? "bg-green-500/20 text-green-100 border-green-500/30"
              : toast.tone === "warning"
              ? "bg-yellow-500/20 text-yellow-100 border-yellow-500/30"
              : toast.tone === "error"
              ? "bg-red-500/20 text-red-100 border-red-500/30"
              : "bg-white/10 text-white border-white/20")
          }
          role="status"
          aria-live="polite"
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}
