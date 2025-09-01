"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

// Initialize Supabase client
let supabase = null
if (SUPABASE_URL && SUPABASE_KEY && !/your-project\.supabase\.co/i.test(SUPABASE_URL)) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  } catch (e) {
    console.error("Failed to create Supabase client for Habits:", e)
  }
} else {
  console.warn(
    "Supabase environment variables for Habits are not properly configured. Using local storage fallback.",
  )
  if (!SUPABASE_URL) console.warn("NEXT_PUBLIC_SUPABASE_URL is missing for Habits.")
  if (!SUPABASE_KEY) console.warn("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing for Habits.")
  if (SUPABASE_URL && /your-project\.supabase\.co/i.test(SUPABASE_URL))
    console.warn("NEXT_PUBLIC_SUPABASE_URL for Habits is still the placeholder.")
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
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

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
  reminder_time?: string | null
  notes: string | null
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
  completions: HabitCompletion[]
}

interface HabitCompletion {
  id: string
  habit_id: string
  date: string
  completed: boolean
  notes?: string
  created_at: string
}

// Helper to convert empty values to null for DB
const toNull = <T extends string | number | undefined | null>(v: T) => 
  v === "" || v === undefined ? null : v

// Build a DB-safe payload from form data
const makeDbPayload = (userId: string | null, form: {
  name: string
  description: string
  category: Habit["category"]
  frequency: Habit["frequency"]
  target_count: number
  difficulty: Habit["difficulty"]
  reminder_time: string
  notes: string
  color: string
}) => ({
  user_id: userId,
  name: form.name.trim(),
  description: form.description.trim(),
  category: form.category,
  frequency: form.frequency,
  target_count: Math.max(1, form.target_count),
  difficulty: form.difficulty,
  reminder_time: toNull(form.reminder_time),
  notes: toNull(form.notes?.trim()),
  color: form.color,
})

const categories = [
  { value: "health", label: "Health", color: "bg-green-500" },
  { value: "productivity", label: "Productivity", color: "bg-blue-500" },
  { value: "personal", label: "Personal", color: "bg-purple-500" },
  { value: "fitness", label: "Fitness", color: "bg-red-500" },
  { value: "learning", label: "Learning", color: "bg-yellow-500" },
  { value: "mindfulness", label: "Mindfulness", color: "bg-indigo-500" },
  { value: "social", label: "Social", color: "bg-pink-500" },
  { value: "other", label: "Other", color: "bg-gray-500" },
]

const colors = [
  "#ef4444", // red
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#06b6d4", // cyan
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#ec4899", // pink
]

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])
  const router = useRouter()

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
    loadHabits(parsedUser.id)
  }, [router])

  const loadHabits = async (userId: string) => {
    try {
      const localHabits = JSON.parse(localStorage.getItem(`lifehub_habits_${userId}`) || "[]")
      setHabits(localHabits)
    } catch (error) {
      console.error("Error loading habits:", error)
      setHabits([])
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

    const habitData: Habit = {
      id: editingHabit?.id || crypto.randomUUID(),
      ...makeDbPayload(user.id, formData),
      current_streak: editingHabit?.current_streak || 0,
      best_streak: editingHabit?.best_streak || 0,
      total_completions: editingHabit?.total_completions || 0,
      is_active: true,
      created_at: editingHabit?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completions: editingHabit?.completions || [],
    }

    try {
      let updatedHabits
      if (editingHabit) {
        updatedHabits = habits.map((h) => (h.id === editingHabit.id ? habitData : h))
      } else {
        updatedHabits = [habitData, ...habits]
      }

      setHabits(updatedHabits)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(updatedHabits))

      resetForm()

      // Award points for creating habit
      if (!editingHabit) {
        const updatedUser = { ...user, lifePoints: user.lifePoints + 25 }
        localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
      }
    } catch (error) {
      console.error("Error saving habit:", error)
    }
  }

  const deleteHabit = async (habitId: string) => {
    try {
      const updatedHabits = habits.filter((h) => h.id !== habitId)
      setHabits(updatedHabits)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(updatedHabits))
    } catch (error) {
      console.error("Error deleting habit:", error)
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
  }

  const toggleHabitCompletion = async (habitId: string, date: string) => {
    try {
      const updatedHabits = habits.map((habit) => {
        if (habit.id === habitId) {
          const existingCompletion = habit.completions.find((c) => c.date === date)
          let updatedCompletions

          if (existingCompletion) {
            // Toggle existing completion
            updatedCompletions = habit.completions.map((c) => (c.date === date ? { ...c, completed: !c.completed } : c))
          } else {
            // Add new completion
            const newCompletion: HabitCompletion = {
              id: crypto.randomUUID(),
              habit_id: habitId,
              date: date,
              completed: true,
              created_at: new Date().toISOString(),
            }
            updatedCompletions = [...habit.completions, newCompletion]
          }

          // Calculate streak
          const sortedCompletions = updatedCompletions
            .filter((c) => c.completed)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

          let currentStreak = 0
          const today = new Date()
          for (let i = 0; i < sortedCompletions.length; i++) {
            const completionDate = new Date(sortedCompletions[i].date)
            const daysDiff = Math.floor((today.getTime() - completionDate.getTime()) / (1000 * 60 * 60 * 24))
            if (daysDiff === i) {
              currentStreak++
            } else {
              break
            }
          }

          const totalCompletions = updatedCompletions.filter((c) => c.completed).length
          const bestStreak = Math.max(habit.best_streak, currentStreak)

          return {
            ...habit,
            completions: updatedCompletions,
            current_streak: currentStreak,
            best_streak: bestStreak,
            total_completions: totalCompletions,
            updated_at: new Date().toISOString(),
          }
        }
        return habit
      })

      setHabits(updatedHabits)
      localStorage.setItem(`lifehub_habits_${user.id}`, JSON.stringify(updatedHabits))

      // Award points for completing habit
      const updatedUser = { ...user, lifePoints: user.lifePoints + 5 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
    } catch (error) {
      console.error("Error toggling habit completion:", error)
    }
  }

  const getHabitCompletionForDate = (habit: Habit, date: string) => {
    return habit.completions.find((c) => c.date === date)?.completed || false
  }

  const getCategoryColor = (category: string) => {
    return categories.find((c) => c.value === category)?.color || "bg-gray-500"
  }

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
    const daysActive = Math.floor((new Date().getTime() - new Date(habit.created_at).getTime()) / (1000 * 60 * 60 * 24))
    return daysActive > 0 ? Math.round((habit.total_completions / Math.max(daysActive, 1)) * 100) : 0
  }

  // Generate last 7 days for habit tracking
  const getLast7Days = () => {
    const days = []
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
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
                      {categories.map((category) => (
                        <SelectItem
                          key={category.value}
                          value={category.value}
                          className="text-white hover:bg-white/10"
                        >
                          {category.label}
                        </SelectItem>
                      ))}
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
                      <SelectItem value="daily" className="text-white hover:bg-white/10">
                        Daily
                      </SelectItem>
                      <SelectItem value="weekly" className="text-white hover:bg-white/10">
                        Weekly
                      </SelectItem>
                      <SelectItem value="monthly" className="text-white hover:bg-white/10">
                        Monthly
                      </SelectItem>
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
                      <SelectItem value="easy" className="text-white hover:bg-white/10">
                        Easy
                      </SelectItem>
                      <SelectItem value="medium" className="text-white hover:bg-white/10">
                        Medium
                      </SelectItem>
                      <SelectItem value="hard" className="text-white hover:bg-white/10">
                        Hard
                      </SelectItem>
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

              <div className="flex space-x-4">
                <Button
                  onClick={addOrUpdateHabit}
                  disabled={!formData.name.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Target className="w-4 h-4 mr-2" />
                  {editingHabit ? "Update Habit" : "Create Habit"}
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
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: habit.color }} />
                        <h3 className="text-xl font-bold text-white">{habit.name}</h3>
                        <Badge className={getDifficultyColor(habit.difficulty)}>{habit.difficulty}</Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-gray-400 text-sm mb-3">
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
                          <span>{getCompletionRate(habit)}% completion rate</span>
                        </div>
                        {habit.reminder_time && (
                          <div className="flex items-center space-x-1">
                            <Clock className="w-4 h-4" />
                            <span>{habit.reminder_time}</span>
                          </div>
                        )}
                      </div>
                      <Badge
                        className={`${getCategoryColor(habit.category)}/20 text-white border-${getCategoryColor(habit.category)}/30`}
                      >
                        {categories.find((c) => c.value === habit.category)?.label}
                      </Badge>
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

                  {habit.description && <p className="text-gray-300 mb-4">{habit.description}</p>}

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
                    <div className="flex space-x-2">
                      {last7Days.map((date) => {
                        const isCompleted = getHabitCompletionForDate(habit, date)
                        const isToday = date === new Date().toISOString().split("T")[0]
                        return (
                          <button
                            key={date}
                            onClick={() => toggleHabitCompletion(habit.id, date)}
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-medium transition-colors ${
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
    </div>
  )
}
