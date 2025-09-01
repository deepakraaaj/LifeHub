"use client"

import { useState, useEffect, useCallback } from "react"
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
  BikeIcon as Bicycle,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"
import dynamic from "next/dynamic"
import { useDebounce } from "@/hooks/use-debounce"

//  🔹  Load the TravelMap only in the browser to avoid `window is not defined`
const TravelMap = dynamic(() => import("@/components/travel-map"), { ssr: false })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

let supabase = null
if (SUPABASE_URL && SUPABASE_KEY && !/your-project\.supabase\.co/i.test(SUPABASE_URL)) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  } catch (e) {
    console.error("Failed to create Supabase client for Travel:", e)
  }
}

// Helper function to detect RLS/auth errors
const isSupabaseAuthError = (err: unknown) =>
  typeof err === "object" &&
  err !== null &&
  "message" in err &&
  typeof (err as any).message === "string" &&
  ((err as any).message.includes("row-level security") ||
    (err as any).message.includes("permission denied") ||
    (err as any).message.includes("auth"))

interface TravelEntry {
  id: string
  destination: string
  notes: string
  start_date: string
  end_date: string
  transportation: "plane" | "car" | "ship" | "train" | "bicycle" | ""
  latitude: number
  longitude: number
  photos: string[]
  videos: string[]
  accommodation: string
  budget: number
  currency: string
  rating: number
  tags: string[]
  created_at: string
  user_id: string
}

export default function TravelPage() {
  const [entries, setEntries] = useState<TravelEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TravelEntry | null>(null)

  // Form fields
  const [formDestination, setFormDestination] = useState("")
  const [formNotes, setFormNotes] = useState("")
  const [formStartDate, setFormStartDate] = useState("")
  const [formEndDate, setFormEndDate] = useState("")
  const [formTransportation, setFormTransportation] = useState<"plane" | "car" | "ship" | "train" | "bicycle" | "">("")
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
  const debouncedSearchQuery = useDebounce(searchQuery, 500)

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadEntries(parsedUser.id)
  }, [router])

  const loadEntries = async (userId: string) => {
    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("travel_entries")
            .select("*")
            .eq("user_id", userId)
            .order("start_date", { ascending: false })

          if (error) {
            console.warn("Supabase error:", error.message)
            throw error
          }
          if (data) {
            setEntries(data)
            return
          }
        } catch (err: any) {
          console.warn("Supabase loadEntries failed, switching to local:", err?.message || err)
          if (!isSupabaseAuthError(err)) {
            console.error("Unexpected Supabase error:", err)
          }
        }
      }
      // localStorage fallback
      const localEntries = JSON.parse(localStorage.getItem(`lifehub_travel_${userId}`) || "[]")
      setEntries(localEntries)
    } catch (error: any) {
      console.error("Error loading travel entries:", error?.message || error)
      setEntries([]) // Set empty array as fallback
    } finally {
      setIsLoading(false)
    }
  }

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

  const validateCoordinates = (lat: number | string, lng: number | string) => {
    const latitude = typeof lat === "string" ? Number.parseFloat(lat) : lat
    const longitude = typeof lng === "string" ? Number.parseFloat(lng) : lng

    if (isNaN(latitude) || isNaN(longitude)) {
      return { latitude: 0, longitude: 0 }
    }

    // Clamp values to valid ranges
    const clampedLat = Math.max(-90, Math.min(90, latitude))
    const clampedLng = Math.max(-180, Math.min(180, longitude))

    return { latitude: clampedLat, longitude: clampedLng }
  }

  const addEntry = async () => {
    if (!formDestination.trim() || !formStartDate.trim() || !formEndDate.trim() || !user) return

    const coords = validateCoordinates(formLatitude, formLongitude)

    const newEntry: TravelEntry = {
      id: crypto.randomUUID(),
      destination: formDestination,
      notes: formNotes,
      start_date: formStartDate,
      end_date: formEndDate,
      transportation: formTransportation || "",
      latitude: coords.latitude,
      longitude: coords.longitude,
      photos: formPhotos,
      videos: formVideos,
      accommodation: formAccommodation,
      budget: formBudget,
      currency: formCurrency,
      rating: formRating,
      tags: formTags.split(",").map((tag) => tag.trim()),
      created_at: new Date().toISOString(),
      user_id: user.id,
    }

    try {
      if (supabase) {
        try {
          const { data, error } = await supabase.from("travel_entries").insert([newEntry]).select()

          if (error) throw error
          if (data) {
            setEntries([data[0], ...entries])
          }
        } catch (err) {
          if (isSupabaseAuthError(err)) {
            console.warn("Supabase addEntry blocked by RLS, storing locally.")
          } else {
            console.error("Supabase error:", err)
          }
          // Fall back to local storage
          const updatedEntries = [newEntry, ...entries]
          setEntries(updatedEntries)
          localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = [newEntry, ...entries]
        setEntries(updatedEntries)
        localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(updatedEntries))
      }

      resetForm()

      // Award points for travel entry
      const updatedUser = { ...user, lifePoints: user.lifePoints + 20 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))

      if (supabase) {
        try {
          await supabase.from("profiles").update({ life_points: updatedUser.lifePoints }).eq("id", user.id)
        } catch (err) {
          console.warn("Failed to update points in Supabase")
        }
      }
    } catch (error) {
      console.error("Error saving travel entry:", error)
    }
  }

  const editEntry = (entry: TravelEntry) => {
    setEditingEntry(entry)
    setFormDestination(entry.destination)
    setFormNotes(entry.notes)
    setFormStartDate(entry.start_date.split("T")[0])
    setFormEndDate(entry.end_date.split("T")[0])
    setFormTransportation(entry.transportation || "")
    setFormLatitude(entry.latitude || "")
    setFormLongitude(entry.longitude || "")
    setFormPhotos(entry.photos || [])
    setFormVideos(entry.videos || [])
    setFormAccommodation(entry.accommodation || "")
    setFormBudget(entry.budget || 0)
    setFormCurrency(entry.currency || "USD")
    setFormRating(entry.rating || 5)
    setFormTags(entry.tags ? entry.tags.join(", ") : "")
    setShowAddForm(true)
  }

  const updateEntry = async () => {
    if (!editingEntry || !formDestination.trim() || !formStartDate.trim() || !formEndDate.trim() || !user) return

    const coords = validateCoordinates(formLatitude, formLongitude)

    const updatedEntry: TravelEntry = {
      ...editingEntry,
      destination: formDestination,
      notes: formNotes,
      start_date: formStartDate,
      end_date: formEndDate,
      transportation: formTransportation || "",
      latitude: coords.latitude,
      longitude: coords.longitude,
      photos: formPhotos,
      videos: formVideos,
      accommodation: formAccommodation,
      budget: formBudget,
      currency: formCurrency,
      rating: formRating,
      tags: formTags.split(",").map((tag) => tag.trim()),
    }

    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("travel_entries").update(updatedEntry).eq("id", editingEntry.id)
          if (error) throw error
        } catch (err) {
          if (isSupabaseAuthError(err)) {
            console.warn("Supabase updateEntry blocked, using local fallback.")
          } else {
            console.error(err)
          }
          // Fall back to local storage
          const updatedEntries = entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e))
          setEntries(updatedEntries)
          localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e))
        setEntries(updatedEntries)
        localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(updatedEntries))
      }

      setEntries(entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e)))
      resetForm()
    } catch (error) {
      console.error("Error updating travel entry:", error)
    }
  }

  const deleteEntry = async (entryId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("travel_entries").delete().eq("id", entryId)

          if (error) throw error
        } catch (err) {
          if (isSupabaseAuthError(err)) {
            console.warn("Supabase deleteEntry blocked, using local fallback.")
          } else {
            console.error(err)
          }
          // Fall back to local storage
          const updatedEntries = entries.filter((e) => e.id !== entryId)
          localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = entries.filter((e) => e.id !== entryId)
        localStorage.setItem(`lifehub_travel_${user.id}`, JSON.stringify(updatedEntries))
      }

      setEntries(entries.filter((e) => e.id !== entryId))
    } catch (error) {
      console.error("Error deleting travel entry:", error)
    }
  }

  const getTransportationIcon = (transportation: string) => {
    switch (transportation) {
      case "plane":
        return <Plane className="w-4 h-4" />
      case "car":
        return <Car className="w-4 h-4" />
      case "ship":
        return <Ship className="w-4 h-4" />
      case "train":
        return <Train className="w-4 h-4" />
      case "bicycle":
        return <Bicycle className="w-4 h-4" />
      default:
        return null
    }
  }

  const totalTrips = entries.length
  const totalDestinations = new Set(entries.map((e) => e.destination)).size
  const totalDaysTraveled = entries.reduce((sum, entry) => {
    const start = new Date(entry.start_date)
    const end = new Date(entry.end_date)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1 // +1 to include start day
    return sum + diffDays
  }, 0)

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
  }, [])

  const filteredEntries = entries.filter((entry) => {
    const searchTermLower = debouncedSearchQuery.toLowerCase()
    return (
      entry.destination.toLowerCase().includes(searchTermLower) ||
      entry.notes.toLowerCase().includes(searchTermLower) ||
      entry.accommodation.toLowerCase().includes(searchTermLower) ||
      entry.tags.some((tag) => tag.toLowerCase().includes(searchTermLower))
    )
  })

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
            <div className="flex items-center space-x-4">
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
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Trip
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Travel Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Trips</CardTitle>
              <Globe className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTrips}</div>
              <p className="text-xs text-gray-400">Trips recorded</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unique Destinations</CardTitle>
              <MapPin className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalDestinations}</div>
              <p className="text-xs text-gray-400">Places explored</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Days Traveled</CardTitle>
              <Calendar className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalDaysTraveled}</div>
              <p className="text-xs text-gray-400">Days on the road</p>
            </CardContent>
          </Card>
        </div>

        {/* Add/Edit Trip Form */}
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
                <Label htmlFor="destination" className="text-white">
                  Destination *
                </Label>
                <Input
                  id="destination"
                  placeholder="e.g., Paris, France"
                  value={formDestination}
                  onChange={(e) => setFormDestination(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes" className="text-white">
                  Notes
                </Label>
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
                  <Label htmlFor="startDate" className="text-white">
                    Start Date *
                  </Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate" className="text-white">
                    End Date *
                  </Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude" className="text-white">
                    Latitude (optional)
                  </Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.000001"
                    placeholder="e.g., 48.8566"
                    value={formLatitude}
                    onChange={(e) => setFormLatitude(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude" className="text-white">
                    Longitude (optional)
                  </Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="0.000001"
                    placeholder="e.g., 2.3522"
                    value={formLongitude}
                    onChange={(e) => setFormLongitude(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-white">Transportation</Label>
                <div className="flex flex-wrap gap-2">
                  {(["plane", "car", "ship", "train", "bicycle"] as const).map((transport) => (
                    <Button
                      key={transport}
                      variant={formTransportation === transport ? "default" : "outline"}
                      size="sm"
                      onClick={() => setFormTransportation(transport)}
                      className={
                        formTransportation === transport
                          ? "bg-purple-500 hover:bg-purple-600 border-0"
                          : "border-white/20 text-white hover:bg-white/10"
                      }
                    >
                      {getTransportationIcon(transport)}
                      <span className="ml-2 capitalize">{transport}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="photos" className="text-white">
                  Photos (comma-separated URLs)
                </Label>
                <Input
                  id="photos"
                  type="text"
                  placeholder="e.g., url1, url2, url3"
                  value={formPhotos.join(",")}
                  onChange={(e) => setFormPhotos(e.target.value.split(",").map((url) => url.trim()))}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="videos" className="text-white">
                  Videos (comma-separated URLs)
                </Label>
                <Input
                  id="videos"
                  type="text"
                  placeholder="e.g., url1, url2, url3"
                  value={formVideos.join(",")}
                  onChange={(e) => setFormVideos(e.target.value.split(",").map((url) => url.trim()))}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="accommodation" className="text-white">
                  Accommodation
                </Label>
                <Input
                  id="accommodation"
                  type="text"
                  placeholder="e.g., The Ritz, Airbnb"
                  value={formAccommodation}
                  onChange={(e) => setFormAccommodation(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="budget" className="text-white">
                    Budget
                  </Label>
                  <Input
                    id="budget"
                    type="number"
                    placeholder="e.g., 1000"
                    value={formBudget}
                    onChange={(e) => setFormBudget(Number(e.target.value))}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency" className="text-white">
                    Currency
                  </Label>
                  <Input
                    id="currency"
                    type="text"
                    placeholder="e.g., USD, INR"
                    value={formCurrency}
                    onChange={(e) => setFormCurrency(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rating" className="text-white">
                  Rating (1-5)
                </Label>
                <Input
                  id="rating"
                  type="number"
                  min="1"
                  max="5"
                  placeholder="e.g., 4"
                  value={formRating}
                  onChange={(e) => setFormRating(Number(e.target.value))}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags" className="text-white">
                  Tags (comma-separated)
                </Label>
                <Input
                  id="tags"
                  type="text"
                  placeholder="e.g., adventure, cultural, relaxing"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <Button
                  onClick={editingEntry ? updateEntry : addEntry}
                  disabled={!formDestination.trim() || !formStartDate.trim() || !formEndDate.trim()}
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

        {/* Travel Map */}
        <Card className="bg-white/5 backdrop-blur-md border border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Your Travel Map</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] rounded-lg overflow-hidden">
              <TravelMap entries={filteredEntries} />
            </div>
          </CardContent>
        </Card>

        {/* Travel Entries List */}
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
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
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
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <MapPin className="w-5 h-5 text-blue-400" />
                        <h3 className="text-xl font-bold text-white">{entry.destination}</h3>
                      </div>
                      <div className="flex items-center space-x-4 text-gray-400 text-sm mb-3">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {new Date(entry.start_date).toLocaleDateString()} -{" "}
                            {new Date(entry.end_date).toLocaleDateString()}
                          </span>
                        </div>
                        {entry.transportation && (
                          <div className="flex items-center space-x-1">
                            {getTransportationIcon(entry.transportation)}
                            <span className="capitalize">{entry.transportation}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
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
                  <p className="text-gray-300 leading-relaxed">{entry.notes}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
