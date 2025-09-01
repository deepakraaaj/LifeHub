"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Plus, Trash2, Edit, Heart, Calendar, Smile, Meh, Frown, X, BookOpen } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

let supabase: ReturnType<typeof createClient> | null = null
if (SUPABASE_URL && SUPABASE_KEY && !/your-project\.supabase\.co/i.test(SUPABASE_URL)) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  } catch (e) {
    console.error("Failed to create Supabase client for Gratitude:", e)
  }
} else {
  console.warn(
    "Supabase environment variables for Gratitude are not properly configured. Using local storage fallback.",
  )
  if (!SUPABASE_URL) console.warn("NEXT_PUBLIC_SUPABASE_URL is missing for Gratitude.")
  if (!SUPABASE_KEY) console.warn("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing for Gratitude.")
  if (SUPABASE_URL && /your-project\.supabase\.co/i.test(SUPABASE_URL))
    console.warn("NEXT_PUBLIC_SUPABASE_URL for Gratitude is still the placeholder.")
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

// Helper to convert empty values to null for DB
const toNull = <T extends string | number | undefined | null>(v: T) => 
  v === "" || v === undefined ? null : v

// Build a DB-safe payload from form data
const makeDbPayload = (userId: string | null, form: {
  title: string
  description: string
  category: string
  mood: "happy" | "neutral" | "sad" | ""
  date: string
}) => ({
  user_id: userId,
  title: form.title.trim(),
  description: form.description.trim(),
  category: toNull(form.category.trim()),
  mood: toNull(form.mood) || "neutral",
  date: toNull(form.date) || new Date().toISOString().split("T")[0],
})

// Type for database-safe payload
type DbPayload = ReturnType<typeof makeDbPayload>

interface GratitudeEntry {
  id: string
  title: string
  description: string
  category: string | null
  mood: "happy" | "neutral" | "sad"
  date: string
  created_at: string
  user_id: string | null
}

export default function GratitudePage() {
  const [entries, setEntries] = useState<GratitudeEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingEntry, setEditingEntry] = useState<GratitudeEntry | null>(null)

  // Form fields
  const [formTitle, setFormTitle] = useState("")
  const [formDescription, setFormDescription] = useState("")
  const [formCategory, setFormCategory] = useState("")
  const [formMood, setFormMood] = useState<"happy" | "neutral" | "sad" | "">("")
  const [formDate, setFormDate] = useState("")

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
            .from("gratitude_entries")
            .select("*")
            .eq("user_id", userId)
            .order("date", { ascending: false })
            .returns<GratitudeEntry[]>()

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
      const localEntries = JSON.parse(localStorage.getItem(`lifehub_gratitude_${userId}`) || "[]")
      setEntries(localEntries)
    } catch (error: any) {
      console.error("Error loading gratitude entries:", error?.message || error)
      setEntries([]) // Set empty array as fallback
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormTitle("")
    setFormDescription("")
    setFormCategory("")
    setFormMood("")
    setFormDate("")
    setShowAddForm(false)
    setEditingEntry(null)
  }

  const addEntry = async () => {
    if (!formTitle.trim() || !formDescription.trim() || !user) return

    const newEntry = {
      id: crypto.randomUUID(),
      ...makeDbPayload(user.id, {
        title: formTitle,
        description: formDescription,
        category: formCategory,
        mood: formMood,
        date: formDate,
      }),
      created_at: new Date().toISOString(),
    }

    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("gratitude_entries")
            .insert([newEntry])
            .select()
            .returns<GratitudeEntry[]>()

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
          localStorage.setItem(`lifehub_gratitude_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = [newEntry, ...entries]
        setEntries(updatedEntries)
        localStorage.setItem(`lifehub_gratitude_${user.id}`, JSON.stringify(updatedEntries))
      }

      resetForm()

      // Award points for gratitude entry
      const updatedUser = { ...user, lifePoints: user.lifePoints + 15 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))

      if (supabase) {
        try {
          await supabase.from("profiles").update({ life_points: updatedUser.lifePoints }).eq("id", user.id)
        } catch (err) {
          console.warn("Failed to update points in Supabase")
        }
      }
    } catch (error) {
      console.error("Error saving gratitude entry:", error)
    }
  }

  const editEntry = (entry: GratitudeEntry) => {
    setEditingEntry(entry)
    setFormTitle(entry.title)
    setFormDescription(entry.description)
    setFormCategory(entry.category || "")
    setFormMood(entry.mood || "neutral")
    setFormDate(entry.date?.split("T")[0] || new Date().toISOString().split("T")[0])
    setShowAddForm(true)
  }

  const updateEntry = async () => {
    if (!editingEntry || !formTitle.trim() || !formDescription.trim() || !user) return

    const updatedEntry = {
      ...editingEntry,
      ...makeDbPayload(user.id, {
        title: formTitle,
        description: formDescription,
        category: formCategory,
        mood: formMood,
        date: formDate,
      }),
    }

    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("gratitude_entries").update(updatedEntry).eq("id", editingEntry.id)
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
          localStorage.setItem(`lifehub_gratitude_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e))
        setEntries(updatedEntries)
        localStorage.setItem(`lifehub_gratitude_${user.id}`, JSON.stringify(updatedEntries))
      }

      setEntries(entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e)))
      resetForm()
    } catch (error) {
      console.error("Error updating gratitude entry:", error)
    }
  }

  const deleteEntry = async (entryId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("gratitude_entries").delete().eq("id", entryId)

          if (error) throw error
        } catch (err) {
          if (isSupabaseAuthError(err)) {
            console.warn("Supabase deleteEntry blocked, using local fallback.")
          } else {
            console.error(err)
          }
          // Fall back to local storage
          const updatedEntries = entries.filter((e) => e.id !== entryId)
          localStorage.setItem(`lifehub_gratitude_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = entries.filter((e) => e.id !== entryId)
        localStorage.setItem(`lifehub_gratitude_${user.id}`, JSON.stringify(updatedEntries))
      }

      setEntries(entries.filter((e) => e.id !== entryId))
    } catch (error) {
      console.error("Error deleting gratitude entry:", error)
    }
  }

  const getMoodIcon = (mood: string) => {
    switch (mood) {
      case "happy":
        return <Smile className="w-4 h-4 text-green-400" />
      case "neutral":
        return <Meh className="w-4 h-4 text-yellow-400" />
      case "sad":
        return <Frown className="w-4 h-4 text-red-400" />
      default:
        return <Meh className="w-4 h-4 text-gray-400" />
    }
  }

  const getMoodColor = (mood: string) => {
    switch (mood) {
      case "happy":
        return "bg-green-500/20 text-green-400 border-green-500/30"
      case "neutral":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      case "sad":
        return "bg-red-500/20 text-red-400 border-red-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 space-y-6">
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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Gratitude Journal</h1>
                <p className="text-gray-400 text-sm">Count your blessings and cultivate appreciation</p>
              </div>
            </div>
            {!showAddForm && (
              <Button
                onClick={() => setShowAddForm(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Entry
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Add/Edit Entry Form */}
        {showAddForm && (
          <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>{editingEntry ? "Edit Gratitude Entry" : "New Gratitude Entry"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-white">
                  Title *
                </Label>
                <Input
                  id="title"
                  placeholder="e.g., A beautiful sunset"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description" className="text-white">
                  Description *
                </Label>
                <Textarea
                  id="description"
                  placeholder="What made you grateful today?"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="min-h-24 bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-white">
                    Category
                  </Label>
                  <Input
                    id="category"
                    placeholder="e.g., Nature, Family, Health"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date" className="text-white">
                    Date
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-white">Mood</Label>
                <div className="flex space-x-2">
                  {(["happy", "neutral", "sad"] as const).map((mood) => (
                    <Button
                      key={mood}
                      variant={formMood === mood ? "default" : "outline"}
                      size="sm"
                      onClick={() => setFormMood(mood)}
                      className={
                        formMood === mood
                          ? `${getMoodColor(mood)} border-0`
                          : "border-white/20 text-white hover:bg-white/10"
                      }
                    >
                      {getMoodIcon(mood)}
                      <span className="ml-2 capitalize">{mood}</span>
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex space-x-4 pt-4">
                <Button
                  onClick={editingEntry ? updateEntry : addEntry}
                  disabled={!formTitle.trim() || !formDescription.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Heart className="w-4 h-4 mr-2" />
                  {editingEntry ? "Update Entry" : "Save Entry"}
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

        {/* Gratitude Entries List */}
        <div className="space-y-6">
          {entries.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No gratitude entries yet</h3>
                <p className="text-gray-400 mb-4">
                  Start cultivating appreciation by adding your first gratitude entry!
                </p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Entry
                </Button>
              </CardContent>
            </Card>
          ) : (
            entries.map((entry) => (
              <Card key={entry.id} className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <Heart className="w-5 h-5 text-pink-400" />
                        <h3 className="text-xl font-bold text-white">{entry.title}</h3>
                      </div>
                      <div className="flex items-center space-x-4 text-gray-400 text-sm mb-3">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(entry.date).toLocaleDateString()}</span>
                        </div>
                        {entry.category && (
                          <div className="flex items-center space-x-1">
                            <span>Category: {entry.category}</span>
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
                  <p className="text-gray-300 leading-relaxed mb-4">{entry.description}</p>
                  <div className="flex items-center space-x-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getMoodColor(entry.mood)}`}>
                      {getMoodIcon(entry.mood)}
                      <span className="ml-1 capitalize">{entry.mood}</span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
