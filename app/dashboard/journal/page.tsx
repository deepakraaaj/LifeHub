"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit,
  MapPin,
  Calendar,
  BookOpen,
  X,
  Heart,
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
  Wind,
  Zap,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

let supabase = null
if (SUPABASE_URL && SUPABASE_KEY && !/your-project\.supabase\.co/i.test(SUPABASE_URL)) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  } catch (e) {
    console.error("Failed to create Supabase client for Journal:", e)
  }
} else {
  console.warn("Supabase environment variables for Journal are not properly configured. Using local storage fallback.")
  if (!SUPABASE_URL) console.warn("NEXT_PUBLIC_SUPABASE_URL is missing for Journal.")
  if (!SUPABASE_KEY) console.warn("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing for Journal.")
  if (SUPABASE_URL && /your-project\.supabase\.co/i.test(SUPABASE_URL))
    console.warn("NEXT_PUBLIC_SUPABASE_URL for Journal is still the placeholder.")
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

interface JournalEntry {
  id: string
  title: string
  content: string
  date: string
  location?: string
  weather?: "sunny" | "cloudy" | "rainy" | "snowy" | "windy" | "stormy"
  mood:
    | "very_happy"
    | "happy"
    | "neutral"
    | "sad"
    | "very_sad"
    | "anxious"
    | "excited"
    | "grateful"
    | "frustrated"
    | "peaceful"
  energy_level: number // 1-10
  sleep_quality: number // 1-10
  gratitude_items: string[]
  challenges: string[]
  achievements: string[]
  lessons_learned: string
  tomorrow_goals: string[]
  tags: string[]
  privacy_level: "private" | "friends" | "public"
  created_at: string
  user_id: string
}

const moods = [
  { value: "very_happy", label: "Very Happy", emoji: "😄", color: "text-green-400" },
  { value: "happy", label: "Happy", emoji: "😊", color: "text-green-300" },
  { value: "excited", label: "Excited", emoji: "🤩", color: "text-yellow-400" },
  { value: "grateful", label: "Grateful", emoji: "🙏", color: "text-purple-400" },
  { value: "peaceful", label: "Peaceful", emoji: "😌", color: "text-blue-400" },
  { value: "neutral", label: "Neutral", emoji: "😐", color: "text-gray-400" },
  { value: "anxious", label: "Anxious", emoji: "😰", color: "text-orange-400" },
  { value: "frustrated", label: "Frustrated", emoji: "😤", color: "text-red-400" },
  { value: "sad", label: "Sad", emoji: "😢", color: "text-blue-300" },
  { value: "very_sad", label: "Very Sad", emoji: "😭", color: "text-blue-500" },
]

const weatherOptions = [
  { value: "sunny", label: "Sunny", icon: Sun, color: "text-yellow-400" },
  { value: "cloudy", label: "Cloudy", icon: Cloud, color: "text-gray-400" },
  { value: "rainy", label: "Rainy", icon: CloudRain, color: "text-blue-400" },
  { value: "snowy", label: "Snowy", icon: Snowflake, color: "text-blue-200" },
  { value: "windy", label: "Windy", icon: Wind, color: "text-gray-300" },
  { value: "stormy", label: "Stormy", icon: Zap, color: "text-purple-400" },
]

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null)

  // Form fields
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    date: "",
    location: "",
    weather: "" as JournalEntry["weather"],
    mood: "neutral" as JournalEntry["mood"],
    energy_level: 5,
    sleep_quality: 5,
    gratitude_items: [""],
    challenges: [""],
    achievements: [""],
    lessons_learned: "",
    tomorrow_goals: [""],
    tags: "",
    privacy_level: "private" as JournalEntry["privacy_level"],
  })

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
            .from("journal_entries")
            .select("*")
            .eq("user_id", userId)
            .order("date", { ascending: false })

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
      const localEntries = JSON.parse(localStorage.getItem(`lifehub_journal_${userId}`) || "[]")
      setEntries(localEntries)
    } catch (error: any) {
      console.error("Error loading journal entries:", error?.message || error)
      setEntries([]) // Set empty array as fallback
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      date: "",
      location: "",
      weather: "" as JournalEntry["weather"],
      mood: "neutral",
      energy_level: 5,
      sleep_quality: 5,
      gratitude_items: [""],
      challenges: [""],
      achievements: [""],
      lessons_learned: "",
      tomorrow_goals: [""],
      tags: "",
      privacy_level: "private",
    })
    setShowAddForm(false)
    setEditingEntry(null)
  }

  const updateArrayField = (field: keyof typeof formData, index: number, value: string) => {
    const currentArray = formData[field] as string[]
    const newArray = [...currentArray]
    newArray[index] = value
    setFormData({ ...formData, [field]: newArray })
  }

  const addArrayItem = (field: keyof typeof formData) => {
    const currentArray = formData[field] as string[]
    setFormData({ ...formData, [field]: [...currentArray, ""] })
  }

  const removeArrayItem = (field: keyof typeof formData, index: number) => {
    const currentArray = formData[field] as string[]
    const newArray = currentArray.filter((_, i) => i !== index)
    setFormData({ ...formData, [field]: newArray })
  }

  const addEntry = async () => {
    if (!formData.title.trim() || !formData.content.trim() || !user) return

    const newEntry: JournalEntry = {
      id: crypto.randomUUID(),
      title: formData.title,
      content: formData.content,
      date: formData.date || new Date().toISOString().split("T")[0],
      location: formData.location || undefined,
      weather: formData.weather || undefined,
      mood: formData.mood,
      energy_level: formData.energy_level,
      sleep_quality: formData.sleep_quality,
      gratitude_items: formData.gratitude_items.filter((item) => item.trim() !== ""),
      challenges: formData.challenges.filter((item) => item.trim() !== ""),
      achievements: formData.achievements.filter((item) => item.trim() !== ""),
      lessons_learned: formData.lessons_learned,
      tomorrow_goals: formData.tomorrow_goals.filter((item) => item.trim() !== ""),
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      privacy_level: formData.privacy_level,
      created_at: new Date().toISOString(),
      user_id: user.id,
    }

    try {
      if (supabase) {
        try {
          const { data, error } = await supabase.from("journal_entries").insert([newEntry]).select()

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
          localStorage.setItem(`lifehub_journal_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = [newEntry, ...entries]
        setEntries(updatedEntries)
        localStorage.setItem(`lifehub_journal_${user.id}`, JSON.stringify(updatedEntries))
      }

      resetForm()

      // Award points for journal entry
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
      console.error("Error saving journal entry:", error)
    }
  }

  const editEntry = (entry: JournalEntry) => {
    setEditingEntry(entry)
    setFormData({
      title: entry.title,
      content: entry.content,
      date: entry.date.split("T")[0],
      location: entry.location || "",
      weather: entry.weather || ("" as JournalEntry["weather"]),
      mood: entry.mood,
      energy_level: entry.energy_level,
      sleep_quality: entry.sleep_quality,
      gratitude_items: entry.gratitude_items.length > 0 ? entry.gratitude_items : [""],
      challenges: entry.challenges.length > 0 ? entry.challenges : [""],
      achievements: entry.achievements.length > 0 ? entry.achievements : [""],
      lessons_learned: entry.lessons_learned,
      tomorrow_goals: entry.tomorrow_goals.length > 0 ? entry.tomorrow_goals : [""],
      tags: entry.tags.join(", "),
      privacy_level: entry.privacy_level,
    })
    setShowAddForm(true)
  }

  const updateEntry = async () => {
    if (!editingEntry || !formData.title.trim() || !formData.content.trim() || !user) return

    const updatedEntry: JournalEntry = {
      ...editingEntry,
      title: formData.title,
      content: formData.content,
      date: formData.date || new Date().toISOString().split("T")[0],
      location: formData.location || undefined,
      weather: formData.weather || undefined,
      mood: formData.mood,
      energy_level: formData.energy_level,
      sleep_quality: formData.sleep_quality,
      gratitude_items: formData.gratitude_items.filter((item) => item.trim() !== ""),
      challenges: formData.challenges.filter((item) => item.trim() !== ""),
      achievements: formData.achievements.filter((item) => item.trim() !== ""),
      lessons_learned: formData.lessons_learned,
      tomorrow_goals: formData.tomorrow_goals.filter((item) => item.trim() !== ""),
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      privacy_level: formData.privacy_level,
    }

    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("journal_entries").update(updatedEntry).eq("id", editingEntry.id)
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
          localStorage.setItem(`lifehub_journal_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e))
        setEntries(updatedEntries)
        localStorage.setItem(`lifehub_journal_${user.id}`, JSON.stringify(updatedEntries))
      }

      setEntries(entries.map((e) => (e.id === editingEntry.id ? updatedEntry : e)))
      resetForm()
    } catch (error) {
      console.error("Error updating journal entry:", error)
    }
  }

  const deleteEntry = async (entryId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("journal_entries").delete().eq("id", entryId)

          if (error) throw error
        } catch (err) {
          if (isSupabaseAuthError(err)) {
            console.warn("Supabase deleteEntry blocked, using local fallback.")
          } else {
            console.error(err)
          }
          // Fall back to local storage
          const updatedEntries = entries.filter((e) => e.id !== entryId)
          localStorage.setItem(`lifehub_journal_${user.id}`, JSON.stringify(updatedEntries))
        }
      } else {
        const updatedEntries = entries.filter((e) => e.id !== entryId)
        localStorage.setItem(`lifehub_journal_${user.id}`, JSON.stringify(updatedEntries))
      }

      setEntries(entries.filter((e) => e.id !== entryId))
    } catch (error) {
      console.error("Error deleting journal entry:", error)
    }
  }

  const getMoodData = (mood: string) => {
    return moods.find((m) => m.value === mood) || moods[5] // default to neutral
  }

  const getWeatherData = (weather?: string) => {
    return weatherOptions.find((w) => w.value === weather)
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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Daily Journal</h1>
                <p className="text-gray-400 text-sm">Capture your thoughts, feelings, and experiences</p>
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
                <span>{editingEntry ? "Edit Journal Entry" : "New Journal Entry"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-white">
                    Title *
                  </Label>
                  <Input
                    id="title"
                    placeholder="e.g., A wonderful day"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>

              {/* Content */}
              <div className="space-y-2">
                <Label htmlFor="content" className="text-white">
                  Content *
                </Label>
                <Textarea
                  id="content"
                  placeholder="What happened today? How are you feeling?"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="min-h-32 bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
                />
              </div>

              {/* Mood and Weather */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Mood</Label>
                  <Select
                    value={formData.mood}
                    onValueChange={(value: any) => setFormData({ ...formData, mood: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {moods.map((mood) => (
                        <SelectItem key={mood.value} value={mood.value} className="text-white hover:bg-white/10">
                          {mood.emoji} {mood.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Weather</Label>
                  <Select
                    value={formData.weather || ""}
                    onValueChange={(value: any) => setFormData({ ...formData, weather: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Select weather" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {weatherOptions.map((weather) => (
                        <SelectItem key={weather.value} value={weather.value} className="text-white hover:bg-white/10">
                          <weather.icon className="w-4 h-4 inline mr-2" />
                          {weather.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Privacy</Label>
                  <Select
                    value={formData.privacy_level}
                    onValueChange={(value: any) => setFormData({ ...formData, privacy_level: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      <SelectItem value="private" className="text-white hover:bg-white/10">
                        Private
                      </SelectItem>
                      <SelectItem value="friends" className="text-white hover:bg-white/10">
                        Friends
                      </SelectItem>
                      <SelectItem value="public" className="text-white hover:bg-white/10">
                        Public
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Energy and Sleep */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Energy Level (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.energy_level}
                    onChange={(e) => setFormData({ ...formData, energy_level: Number.parseInt(e.target.value) || 5 })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Sleep Quality (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.sleep_quality}
                    onChange={(e) => setFormData({ ...formData, sleep_quality: Number.parseInt(e.target.value) || 5 })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="text-white">
                    Location
                  </Label>
                  <Input
                    id="location"
                    placeholder="e.g., Chennai, India"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* Gratitude Items */}
              <div className="space-y-2">
                <Label className="text-white">Gratitude Items</Label>
                {formData.gratitude_items.map((item, index) => (
                  <div key={index} className="flex space-x-2">
                    <Input
                      placeholder="What are you grateful for today?"
                      value={item}
                      onChange={(e) => updateArrayField("gratitude_items", index, e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => removeArrayItem("gratitude_items", index)}
                      className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => addArrayItem("gratitude_items")}
                  className="bg-white/10 hover:bg-white/20 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Gratitude Item
                </Button>
              </div>

              {/* Achievements */}
              <div className="space-y-2">
                <Label className="text-white">Today's Achievements</Label>
                {formData.achievements.map((item, index) => (
                  <div key={index} className="flex space-x-2">
                    <Input
                      placeholder="What did you accomplish today?"
                      value={item}
                      onChange={(e) => updateArrayField("achievements", index, e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => removeArrayItem("achievements", index)}
                      className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => addArrayItem("achievements")}
                  className="bg-white/10 hover:bg-white/20 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Achievement
                </Button>
              </div>

              {/* Challenges */}
              <div className="space-y-2">
                <Label className="text-white">Today's Challenges</Label>
                {formData.challenges.map((item, index) => (
                  <div key={index} className="flex space-x-2">
                    <Input
                      placeholder="What challenges did you face?"
                      value={item}
                      onChange={(e) => updateArrayField("challenges", index, e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => removeArrayItem("challenges", index)}
                      className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => addArrayItem("challenges")}
                  className="bg-white/10 hover:bg-white/20 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Challenge
                </Button>
              </div>

              {/* Tomorrow's Goals */}
              <div className="space-y-2">
                <Label className="text-white">Tomorrow's Goals</Label>
                {formData.tomorrow_goals.map((item, index) => (
                  <div key={index} className="flex space-x-2">
                    <Input
                      placeholder="What do you want to achieve tomorrow?"
                      value={item}
                      onChange={(e) => updateArrayField("tomorrow_goals", index, e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => removeArrayItem("tomorrow_goals", index)}
                      className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => addArrayItem("tomorrow_goals")}
                  className="bg-white/10 hover:bg-white/20 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Goal
                </Button>
              </div>

              {/* Lessons Learned */}
              <div className="space-y-2">
                <Label htmlFor="lessons" className="text-white">
                  Lessons Learned
                </Label>
                <Textarea
                  id="lessons"
                  placeholder="What did you learn today?"
                  value={formData.lessons_learned}
                  onChange={(e) => setFormData({ ...formData, lessons_learned: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  rows={3}
                />
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label htmlFor="tags" className="text-white">
                  Tags (comma-separated)
                </Label>
                <Input
                  id="tags"
                  placeholder="e.g., work, family, travel, health"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4">
                <Button
                  onClick={editingEntry ? updateEntry : addEntry}
                  disabled={!formData.title.trim() || !formData.content.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <BookOpen className="w-4 h-4 mr-2" />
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

        {/* Entries List */}
        <div className="space-y-6">
          {entries.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No journal entries yet</h3>
                <p className="text-gray-400 mb-4">Start documenting your daily experiences and thoughts!</p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Write Your First Entry
                </Button>
              </CardContent>
            </Card>
          ) : (
            entries.map((entry) => {
              const moodData = getMoodData(entry.mood)
              const weatherData = getWeatherData(entry.weather)
              return (
                <Card key={entry.id} className="bg-white/5 backdrop-blur-md border border-white/10">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-xl font-bold text-white">{entry.title}</h3>
                          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                            {entry.privacy_level}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-gray-400 text-sm">
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-4 h-4" />
                            <span>{new Date(entry.date).toLocaleDateString()}</span>
                          </div>
                          {entry.location && (
                            <div className="flex items-center space-x-1">
                              <MapPin className="w-4 h-4" />
                              <span>{entry.location}</span>
                            </div>
                          )}
                          <div className={`flex items-center space-x-1 ${moodData.color}`}>
                            <span>{moodData.emoji}</span>
                            <span>{moodData.label}</span>
                          </div>
                          {weatherData && (
                            <div className={`flex items-center space-x-1 ${weatherData.color}`}>
                              <weatherData.icon className="w-4 h-4" />
                              <span>{weatherData.label}</span>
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
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-gray-300 leading-relaxed">{entry.content}</p>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg">
                      <div className="text-center">
                        <div className="text-lg font-bold text-white">{entry.energy_level}/10</div>
                        <div className="text-xs text-gray-400">Energy Level</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-white">{entry.sleep_quality}/10</div>
                        <div className="text-xs text-gray-400">Sleep Quality</div>
                      </div>
                    </div>

                    {/* Gratitude */}
                    {entry.gratitude_items.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-white font-medium flex items-center">
                          <Heart className="w-4 h-4 mr-2 text-pink-400" />
                          Gratitude
                        </h4>
                        <ul className="space-y-1">
                          {entry.gratitude_items.map((item, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Achievements */}
                    {entry.achievements.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-white font-medium">🏆 Achievements</h4>
                        <ul className="space-y-1">
                          {entry.achievements.map((item, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Challenges */}
                    {entry.challenges.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-white font-medium">⚡ Challenges</h4>
                        <ul className="space-y-1">
                          {entry.challenges.map((item, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Tomorrow's Goals */}
                    {entry.tomorrow_goals.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-white font-medium">🎯 Tomorrow's Goals</h4>
                        <ul className="space-y-1">
                          {entry.tomorrow_goals.map((item, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Lessons Learned */}
                    {entry.lessons_learned && (
                      <div className="space-y-2">
                        <h4 className="text-white font-medium">💡 Lessons Learned</h4>
                        <p className="text-gray-300 text-sm">{entry.lessons_learned}</p>
                      </div>
                    )}

                    {/* Tags */}
                    {entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {entry.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs border-white/20 text-gray-400">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
