"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@supabase/supabase-js"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Target,
  TrendingUp,
  CheckCircle2,
  X,
  Flame,
  Award,
  Clock,
  Repeat,
  Info,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

// ----- Supabase env + client --------------------------------------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

let supabase: ReturnType<typeof createClient> | null = null
if (SUPABASE_URL && SUPABASE_KEY && !/your-project\.supabase\.co/i.test(SUPABASE_URL)) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  } catch (e) {
    console.error("Failed to create Supabase client for Habits:", e)
  }
} else {
  console.warn("Supabase env for Habits not configured. Using local fallback.")
}

// Helper to detect RLS/auth errors
const isSupabaseAuthError = (err: unknown) =>
  typeof err === "object" &&
  err !== null &&
  "message" in err &&
  typeof (err as any).message === "string" &&
  ((err as any).message.includes("row-level security") ||
    (err as any).message.includes("permission denied") ||
    (err as any).message.includes("auth"))

// ----- Types ------------------------------------------------------------------
interface HabitCompletion {
  id: string
  habit_id: string
  date: string
  completed: boolean
  notes?: string
  created_at: string
}

interface Habit {
  id: string
  user_id: string | null
  name: string
  description: string
  category: "health" | "productivity" | "personal" | "fitness" | "learning" | "mindfulness" | "social" | "other"
  frequency: "daily" | "weekly" | "monthly"
  target_count: number
  current_streak: number
  best_streak: number
  total_completions: number
  difficulty: "easy" | "medium" | "hard"
  reminder_time?: string | null // UI: "HH:MM"
  notes: string | null
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
  completions: HabitCompletion[] // UI-only (local)
  __source?: "supabase" | "local" // UI indicator
}

// DB payload, aligned with your schema (no UI-only fields)
interface DbHabitPayload {
  id?: string
  user_id: string | null
  name: string
  description: string | null
  category: Habit["category"] | null
  frequency: Habit["frequency"] | null
  target_count: number | null
  current_streak?: number | null
  best_streak?: number | null
  total_completions?: number | null
  difficulty: Habit["difficulty"] | null
  reminder_time: string | null // HH:MM:SS
  notes: string | null
  color: string | null
  is_active?: boolean | null
  created_at?: string
  updated_at?: string
}

// ----- Helpers ----------------------------------------------------------------
const toNull = <T extends string | number | undefined | null>(v: T) => (v === "" || v === undefined ? null : v)
const normalizeTime = (t?: string | null) =>
  t && t.trim() !== "" ? (t.length === 5 ? `${t}:00` : t) : null // ensure HH:MM:SS for DB
const timeToHHMM = (dbTime?: string | null) => (dbTime ? dbTime.slice(0, 5) : "")

const makeDbPayload = (
  userId: string | null,
  form: {
    name: string
    description: string
    category: Habit["category"]
    frequency: Habit["frequency"]
    target_count: number
    difficulty: Habit["difficulty"]
    reminder_time: string
    notes: string
    color: string
  },
  extra?: Partial<DbHabitPayload>
): DbHabitPayload => ({
  user_id: userId,
  name: form.name.trim(),
  description: toNull(form.description?.trim()) as string | null,
  category: form.category,
  frequency: form.frequency,
  target_count: Math.max(1, form.target_count),
  difficulty: form.difficulty,
  reminder_time: normalizeTime(form.reminder_time),
  notes: toNull(form.notes?.trim()) as string | null,
  color: form.color,
  ...(extra ?? {}),
})

const categoryClassMap: Record<Habit["category"], string> = {
  health: "bg-green-500/20 text-green-300 border-green-500/30",
  productivity: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  personal: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  fitness: "bg-red-500/20 text-red-300 border-red-500/30",
  learning: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  mindfulness: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  social: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  other: "bg-gray-500/20 text-gray-300 border-gray-500/30",
}

const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899"]

// ----- Component --------------------------------------------------------------
export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [supaUserId, setSupaUserId] = useState<string | null>(null) // <-- Supabase session user id
  const router = useRouter()

  // Toasts
  const [toast, setToast] = useState<{ message: string; tone?: "success" | "warning" | "error" | "info" } | null>(null)
  const showToast = (message: string, tone: "success" | "warning" | "error" | "info" = "info") => {
    setToast({ message, tone })
    window.clearTimeout((showToast as any)._t)
    ;(showToast as any)._t = window.setTimeout(() => setToast(null), 2200)
  }

  // Form fields
  const [formData, setFormData] = useState<{
    name: string
    description: string
    category: Habit["category"]
    frequency: Habit["frequency"]
    target_count: number
    difficulty: Habit["difficulty"]
    reminder_time: string
    notes: string
    color: string
  }>({
    name: "",
    description: "",
    category: "health",
    frequency: "daily",
    target_count: 1,
    difficulty: "medium",
    reminder_time: "",
    notes: "",
    color: colors[0],
  })

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)

    // fetch Supabase authed user id (must exist for RLS to allow inserts)
    ;(async () => {
      if (supabase) {
        try {
          const { data, error } = await supabase.auth.getUser()
          if (error) {
            console.warn("getUser error:", error)
          }
          setSupaUserId(data?.user?.id ?? null)
        } catch (e) {
          console.warn("getUser threw:", e)
          setSupaUserId(null)
        }
      }
      loadHabits(parsedUser.id, supaUserId) // first render: supaUserId might still be null; load will attempt local, then Supabase on effect below
    })()
  }, [router])

  // When session changes (or once supaUserId resolved), re-load from Supabase
  useEffect(() => {
    if (user?.id) {
      loadHabits(user.id, supaUserId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supaUserId])

  // Load habits: Supabase first (only if supaUserId present), then overlay local-only fields (completions), include local-only habits
  const loadHabits = async (localUserId: string, supaId: string | null) => {
    try {
      let dbHabits: Habit[] = []
      if (supabase && supaId) {
        try {
          const { data, error } = await supabase
            .from("habits")
            .select("*")
            .eq("user_id", supaId) // IMPORTANT: use the authed user id
            .order("updated_at", { ascending: false })

          if (error) throw error

          if (data) {
            dbHabits = data.map((row: any) => ({
              id: row.id,
              user_id: row.user_id,
              name: row.name,
              description: row.description ?? "",
              category: (row.category ?? "other") as Habit["category"],
              frequency: (row.frequency ?? "daily") as Habit["frequency"],
              target_count: row.target_count ?? 1,
              current_streak: row.current_streak ?? 0,
              best_streak: row.best_streak ?? 0,
              total_completions: row.total_completions ?? 0,
              difficulty: (row.difficulty ?? "medium") as Habit["difficulty"],
              reminder_time: timeToHHMM(row.reminder_time),
              notes: row.notes ?? "",
              color: row.color ?? "#3b82f6",
              is_active: row.is_active ?? true,
              created_at: row.created_at ?? new Date().toISOString(),
              updated_at: row.updated_at ?? new Date().toISOString(),
              completions: [], // overlay from local if exists
              __source: "supabase",
            }))
          }
        } catch (err) {
          console.warn("Supabase loadHabits failed, using local", err)
        }
      } else if (supabase && !supaId) {
        showToast("No Supabase session; loading local", "warning")
      }

      const localHabits = (JSON.parse(localStorage.getItem(`lifehub_habits_${localUserId}`) || "[]") as Habit[]).map(
        (h) => ({
          ...h,
          __source: "local" as const,
        })
      )

      // Overlay local-only "completions" on DB habits; include local-only habits
      const overlayed = dbHabits.map((h) => {
        const local = localHabits.find((l) => l.id === h.id)
        return local ? { ...h, completions: local.completions ?? [] } : { ...h, completions: [] }
      })
      const localOnly = localHabits.filter((l) => !dbHabits.some((d) => d.id === l.id))
      const merged = [...overlayed, ...localOnly]

      setHabits(merged)
      showToast(
        supabase && supaId
          ? `Loaded ${overlayed.length} from Supabase, ${localOnly.length} from local`
          : `Loaded ${merged.length} from local (offline)`,
        supabase && supaId ? "info" : "warning"
      )
    } catch (error) {
      console.error("Error loading habits:", error)
      setHabits([])
      showToast("Failed to load habits", "error")
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      category: "health",
      frequency: "daily",
      target_count: 1,
      difficulty: "medium",
      reminder_time: "",
      notes: "",
      color: colors[0],
    })
    setShowAddForm(false)
    setEditingHabit(null)
  }

  const addOrUpdateHabit = async () => {
    if (!formData.name.trim() || !user) return
    const nowIso = new Date().toISOString()

    // Always prefer the Supabase session user id for DB writes (RLS)
    const userIdForDb = supaUserId ?? null

    if (editingHabit) {
      // Update
      let updatedHabit: Habit = {
        ...editingHabit,
        ...formData,
        reminder_time: formData.reminder_time || "",
        updated_at: nowIso,
      }

      let savedToSupabase = false
      if (supabase && userIdForDb) {
        try {
          const payload = makeDbPayload(userIdForDb, formData, { updated_at: nowIso }) as unknown as Record<string, unknown>
          const { data, error } = await supabase
            .from("habits")
            .update(payload)
            .eq("id", editingHabit.id)
            .eq("user_id", userIdForDb)
            .select()
            .single()

          if (error) throw error
          if (data) {
            savedToSupabase = true
            updatedHabit = {
              ...updatedHabit,
              id: String(data.id),
              user_id: data.user_id as string | null,
              reminder_time: timeToHHMM(data.reminder_time as string | null),
              created_at: typeof data.created_at === "string" ? data.created_at : editingHabit.created_at,
              updated_at: typeof data.updated_at === "string" ? data.updated_at : nowIso,
              __source: "supabase",
            }
          }
        } catch (err) {
          console.warn("Supabase update habit failed; falling back to local.", err)
          if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; saved locally", "warning")
        }
      } else if (supabase && !userIdForDb) {
        showToast("No Supabase session; saved locally", "warning")
      }

      const next = habits.map((h) => (h.id === editingHabit.id ? updatedHabit : h))
      setHabits(next)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(next))
      showToast(savedToSupabase ? "Habit updated in Supabase" : "Habit updated locally", savedToSupabase ? "success" : "warning")
      resetForm()
    } else {
      // Create
      let newHabit: Habit = {
        id: crypto.randomUUID(),
        user_id: userIdForDb, // may be null if no session; remains local-only
        name: formData.name,
        description: formData.description,
        category: formData.category,
        frequency: formData.frequency,
        target_count: Math.max(1, formData.target_count),
        current_streak: 0,
        best_streak: 0,
        total_completions: 0,
        difficulty: formData.difficulty,
        reminder_time: formData.reminder_time || "",
        notes: formData.notes,
        color: formData.color,
        is_active: true,
        created_at: nowIso,
        updated_at: nowIso,
        completions: [],
        __source: userIdForDb ? "supabase" : "local",
      }

      let savedToSupabase = false
      if (supabase && userIdForDb) {
        try {
          const payload = makeDbPayload(userIdForDb, formData, { created_at: nowIso, updated_at: nowIso }) as unknown as Record<string, unknown>
          const { data, error } = await supabase.from("habits").insert([payload]).select().single()
          if (error) throw error
          if (data) {
            savedToSupabase = true
            newHabit = {
              ...newHabit,
              id: String(data.id),
              user_id: data.user_id as string | null,
              reminder_time: timeToHHMM(data.reminder_time as string | null),
              created_at: typeof data.created_at === "string" ? data.created_at : nowIso,
              updated_at: typeof data.updated_at === "string" ? data.updated_at : nowIso,
              __source: "supabase",
            }
          }
        } catch (err) {
          console.warn("Supabase create habit failed; saving locally.", err)
          if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; saved locally", "warning")
        }
      } else if (supabase && !userIdForDb) {
        showToast("No Supabase session; saved locally", "warning")
      }

      const next = [newHabit, ...habits]
      setHabits(next)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(next))
      showToast(savedToSupabase ? "Habit saved to Supabase" : "Habit saved locally", savedToSupabase ? "success" : "warning")

      // Award points for creating habit
      const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + 25 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))

      resetForm()
    }
  }

  const deleteHabit = async (habitId: string) => {
    try {
      let deletedInSupabase = false
      if (supabase && supaUserId) {
        try {
          const { error } = await supabase.from("habits").delete().eq("id", habitId).eq("user_id", supaUserId)
          if (error) throw error
          deletedInSupabase = true
        } catch (err) {
          console.warn("Supabase delete habit failed; deleting locally.", err)
          if (isSupabaseAuthError(err)) showToast("RLS/auth blocked; deleted locally", "warning")
        }
      } else if (supabase && !supaUserId) {
        showToast("No Supabase session; deleted locally", "warning")
      }
      const next = habits.filter((h) => h.id !== habitId)
      setHabits(next)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(next))
      showToast(deletedInSupabase ? "Deleted from Supabase" : "Deleted locally", deletedInSupabase ? "success" : "warning")
    } catch (error) {
      console.error("Error deleting habit:", error)
      showToast("Failed to delete habit", "error")
    }
  }

  const editHabit = (habit: Habit) => {
    setEditingHabit(habit)
    setFormData({
      name: habit.name,
      description: habit.description,
      category: habit.category,
      frequency: habit.frequency,
      target_count: habit.target_count,
      difficulty: habit.difficulty,
      reminder_time: habit.reminder_time || "",
      notes: habit.notes || "",
      color: habit.color,
    })
    setShowAddForm(true)
    showToast(habit.__source === "supabase" ? "Editing Supabase habit" : "Editing local habit", "info")
  }

  // Toggle completion: UI/local only (no completions table provided in schema)
  const toggleHabitCompletion = async (habitId: string, date: string) => {
    try {
      const next = habits.map((habit) => {
        if (habit.id !== habitId) return habit
        const existing = habit.completions.find((c) => c.date === date)
        let completions: HabitCompletion[]
        if (existing) {
          completions = habit.completions.map((c) => (c.date === date ? { ...c, completed: !c.completed } : c))
        } else {
          const newC: HabitCompletion = {
            id: crypto.randomUUID(),
            habit_id: habitId,
            date,
            completed: true,
            created_at: new Date().toISOString(),
          }
          completions = [...habit.completions, newC]
        }

        // recompute streak (simple consecutive days logic)
        const sorted = completions
          .filter((c) => c.completed)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

        let currentStreak = 0
        const today = new Date()
        for (let i = 0; i < sorted.length; i++) {
          const d = new Date(sorted[i].date)
          const daysDiff = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24))
          if (daysDiff === i) currentStreak++
          else break
        }

        const totalCompletions = completions.filter((c) => c.completed).length
        const bestStreak = Math.max(habit.best_streak, currentStreak)

        return {
          ...habit,
          completions,
          current_streak: currentStreak,
          best_streak: bestStreak,
          total_completions: totalCompletions,
          updated_at: new Date().toISOString(),
        }
      })

      setHabits(next)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(next))

      // Award points for completing habit
      const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + 5 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
      showToast("Completion saved locally", "info")
    } catch (error) {
      console.error("Error toggling habit completion:", error)
      showToast("Failed to toggle completion", "error")
    }
  }

  const getHabitCompletionForDate = (habit: Habit, date: string) =>
    habit.completions.find((c) => c.date === date)?.completed || false

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "bg-green-500/20 text-green-400 border-green-500/30"
      case "medium":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      case "hard":
        return "bg-red-500/20 text-red-400 border-red-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  const getCompletionRate = (habit: Habit) => {
    const daysActive = Math.max(
      1,
      Math.floor((new Date().getTime() - new Date(habit.created_at).getTime()) / (1000 * 60 * 60 * 24))
    )
    return Math.round((habit.total_completions / daysActive) * 100)
  }

  const getLast7Days = () => {
    const days: string[] = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      days.push(date.toISOString().split("T")[0])
    }
    return days
  }
  const last7Days = getLast7Days()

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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Habit Tracker</h1>
                <p className="text-gray-400 text-sm">Build positive habits and track your progress</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                <Target className="w-4 h-4 mr-1" />
                {habits.filter((h) => h.is_active).length} active
              </Badge>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                <Flame className="w-4 h-4 mr-1" />
                {Math.max(...habits.map((h) => h.current_streak), 0)} streak
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Statistics */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Target className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{habits.filter((h) => h.is_active).length}</div>
              <div className="text-gray-400 text-sm">Active Habits</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Flame className="w-8 h-8 text-orange-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{Math.max(...habits.map((h) => h.current_streak), 0)}</div>
              <div className="text-gray-400 text-sm">Current Streak</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Award className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{Math.max(...habits.map((h) => h.best_streak), 0)}</div>
              <div className="text-gray-400 text-sm">Best Streak</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <CheckCircle2 className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">
                {habits.reduce((sum, h) => sum + h.total_completions, 0)}
              </div>
              <div className="text-gray-400 text-sm">Total Completions</div>
            </CardContent>
          </Card>
        </div>

        {/* Add Habit Button */}
        <div className="mb-6">
          <Button
            onClick={() => setShowAddForm(true)}
            className="w-full sm:w-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Habit
          </Button>
        </div>

        {/* Add/Edit Habit Form */}
        {showAddForm && (
          <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>{editingHabit ? "Edit Habit" : "Add New Habit"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Habit Name *</Label>
                  <Input
                    placeholder="e.g., Drink 8 glasses of water"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value: any) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      <SelectItem value="health" className="text-white hover:bg-white/10">Health</SelectItem>
                      <SelectItem value="productivity" className="text-white hover:bg-white/10">Productivity</SelectItem>
                      <SelectItem value="personal" className="text-white hover:bg-white/10">Personal</SelectItem>
                      <SelectItem value="fitness" className="text-white hover:bg-white/10">Fitness</SelectItem>
                      <SelectItem value="learning" className="text-white hover:bg-white/10">Learning</SelectItem>
                      <SelectItem value="mindfulness" className="text-white hover:bg-white/10">Mindfulness</SelectItem>
                      <SelectItem value="social" className="text-white hover:bg-white/10">Social</SelectItem>
                      <SelectItem value="other" className="text-white hover:bg-white/10">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Description</Label>
                <Textarea
                  placeholder="Describe your habit and why it's important to you..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Frequency</Label>
                  <Select
                    value={formData.frequency}
                    onValueChange={(value: any) => setFormData({ ...formData, frequency: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      <SelectItem value="daily" className="text-white hover:bg-white/10">Daily</SelectItem>
                      <SelectItem value="weekly" className="text-white hover:bg-white/10">Weekly</SelectItem>
                      <SelectItem value="monthly" className="text-white hover:bg-white/10">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Target Count</Label>
                  <Input
                    type="number"
                    min="1"
                    value={formData.target_count}
                    onChange={(e) => setFormData({ ...formData, target_count: Number.parseInt(e.target.value) || 1 })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Difficulty</Label>
                  <Select
                    value={formData.difficulty}
                    onValueChange={(value: any) => setFormData({ ...formData, difficulty: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      <SelectItem value="easy" className="text-white hover:bg-white/10">Easy</SelectItem>
                      <SelectItem value="medium" className="text-white hover:bg-white/10">Medium</SelectItem>
                      <SelectItem value="hard" className="text-white hover:bg-white/10">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Reminder Time (Optional)</Label>
                  <Input
                    type="time"
                    value={formData.reminder_time}
                    onChange={(e) => setFormData({ ...formData, reminder_time: e.target.value })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Color</Label>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormData({ ...formData, color })}
                        className={`w-8 h-8 rounded-full border-2 ${
                          formData.color === color ? "border-white" : "border-gray-600"
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Choose color ${color}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Notes</Label>
                <Textarea
                  placeholder="Additional notes or motivation..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  rows={2}
                />
              </div>

              <div className="flex gap-4 max-sm:flex-col">
                <Button
                  onClick={addOrUpdateHabit}
                  disabled={!formData.name.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Target className="w-4 h-4 mr-2" />
                  {editingHabit ? "Update Habit" : "Create Habit"}
                </Button>
                <Button onClick={resetForm} variant="outline" className="border-white/20 text-white hover:bg-white/10 bg-transparent">
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Habits List */}
        <div className="space-y-6">
          {habits.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No habits yet</h3>
                <p className="text-gray-400 mb-4">Start building positive habits by creating your first one!</p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Habit
                </Button>
              </CardContent>
            </Card>
          ) : (
            habits.map((habit) => (
              <Card key={habit.id} className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: habit.color }} />
                        <h3 className="text-xl font-bold text-white truncate">{habit.name}</h3>
                        <Badge className={getDifficultyColor(habit.difficulty)}>{habit.difficulty}</Badge>
                        <Badge
                          className={
                            "cursor-default border " +
                            (habit.__source === "supabase"
                              ? "bg-green-500/15 text-green-300 border-green-500/30"
                              : "bg-slate-500/15 text-slate-300 border-slate-500/30")
                          }
                          title={habit.__source === "supabase" ? "Stored in Supabase" : "Stored locally"}
                        >
                          <Info className="w-3 h-3 mr-1" />
                          {habit.__source === "supabase" ? "Supabase" : "Local"}
                        </Badge>
                      </div>

                      <div className="flex items-center flex-wrap gap-3 text-gray-400 text-sm mb-3">
                        <div className="flex items-center space-x-1">
                          <Repeat className="w-4 h-4" />
                          <span className="capitalize">{habit.frequency}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Flame className="w-4 h-4" />
                          <span>{habit.current_streak} day streak</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <TrendingUp className="w-4 h-4" />
                          <span>{getCompletionRate(habit)}% completion</span>
                        </div>
                        {habit.reminder_time && (
                          <div className="flex items-center space-x-1">
                            <Clock className="w-4 h-4" />
                            <span>{habit.reminder_time}</span>
                          </div>
                        )}
                        <Badge className={`border ${categoryClassMap[habit.category]}`}>{habit.category}</Badge>
                      </div>

                      {habit.description && <p className="text-gray-300 mb-4">{habit.description}</p>}
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => editHabit(habit)}
                        className="text-gray-400 hover:text-white p-1"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteHabit(habit.id)}
                        className="text-red-400 hover:text-red-300 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-300 mb-2">
                      <span>Progress</span>
                      <span>{habit.total_completions} completions</span>
                    </div>
                    <Progress value={getCompletionRate(habit)} className="h-2" />
                  </div>

                  {/* Last 7 Days */}
                  <div className="space-y-2">
                    <Label className="text-white text-sm">Last 7 Days</Label>
                    <div className="flex flex-wrap gap-2">
                      {getLast7Days().map((date) => {
                        const isCompleted = getHabitCompletionForDate(habit, date)
                        const isToday = date === new Date().toISOString().split("T")[0]
                        return (
                          <button
                            key={date}
                            onClick={() => toggleHabitCompletion(habit.id, date)}
                            className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-medium transition-colors ${
                              isCompleted
                                ? "bg-green-500 border-green-500 text-white"
                                : isToday
                                ? "border-white/40 text-white hover:bg-white/10"
                                : "border-white/20 text-gray-400 hover:bg-white/5"
                            }`}
                            title={new Date(date).toLocaleDateString()}
                          >
                            {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : new Date(date).getDate()}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {habit.notes && (
                    <div className="mt-4 p-3 bg-white/5 rounded-lg">
                      <p className="text-sm text-gray-300">{habit.notes}</p>
                    </div>
                  )}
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
              ? "bg-green-500/20 text-green-200 border-green-500/30"
              : toast.tone === "warning"
              ? "bg-yellow-500/20 text-yellow-200 border-yellow-500/30"
              : toast.tone === "error"
              ? "bg-red-500/20 text-red-200 border-red-500/30"
              : "bg-white/10 text-white border-white/20")
          }
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}
    </div>
  )
}
