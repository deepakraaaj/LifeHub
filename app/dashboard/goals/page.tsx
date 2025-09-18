"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowLeft, Target, Plus, Edit, Trash2, Calendar, Award, CheckCircle } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

// -----------------------------------------------------------------------------
// Supabase env + client
// -----------------------------------------------------------------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

// -----------------------------------------------------------------------------
// Types — UI vs DB
// -----------------------------------------------------------------------------
// DB schema (from your SQL):
// id, user_id, title, description, category, target_date (date), status,
// progress (int), notes, created_at, updated_at

// What we persist to DB
interface DbGoalPayload {
  id?: string
  user_id: string | null
  title: string
  description: string | null
  category: string | null
  target_date: string | null // YYYY-MM-DD or null
  status: "not_started" | "in_progress" | "completed" | "paused"
  progress: number | null
  notes: string | null
  created_at?: string
  updated_at?: string
}

// Rich UI type (keeps extra fields locally that aren't in DB schema)
interface Goal {
  id: string
  user_id: string
  title: string
  description: string
  category: string
  // UI extras not in DB: target, unit, priority
  target: number // local-only (NOT stored in DB unless you extend schema)
  current: number // mirrors DB.progress
  unit: string // local-only
  deadline: string // mirrors DB.target_date (YYYY-MM-DD)
  status: "active" | "completed" | "paused" | "not_started" // allow not_started for mapping
  priority: string // allow any string for flexibility
  created_at: string
  notes?: string
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
const toNull = (v: string | number | null | undefined) => (v === "" || v === undefined ? null : v)

const mapUiStatusToDb = (s: Goal["status"]): DbGoalPayload["status"] =>
  s === "active" ? "in_progress" : s // "completed" & "paused" pass through

const mapDbStatusToUi = (s: DbGoalPayload["status"]): Goal["status"] => {
  if (s === "in_progress") return "active"
  if (s === "not_started") return "not_started"
  return s as Goal["status"]
}

const categories = [
  "Health & Fitness",
  "Career & Education",
  "Family & Relationships",
  "Spiritual Growth",
  "Financial Goals",
  "Personal Development",
  "Community Service",
  "Travel & Culture",
  "Hobbies & Skills",
  "Home & Lifestyle",
]

const initialForm = {
  title: "",
  description: "",
  category: "",
  target: "",
  unit: "",
  deadline: "",
  priority: "medium" as const,
  notes: "",
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [formData, setFormData] = useState({ ...initialForm })

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsed = JSON.parse(userData)
    setUser(parsed)
    loadGoals(parsed.id)
  }, [router])

  // ---------------------------------------------------------------------------
  // Load
  // ---------------------------------------------------------------------------
  const loadGoals = async (userId: string) => {
    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("goals")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
          if (error) throw error
          if (data) {
            const transformed: Goal[] = data.map((row: any) => ({
              id: row.id,
              user_id: row.user_id,
              title: row.title,
              description: row.description ?? "",
              category: row.category ?? "",
              target: 1, // local-only default; DB has no target column
              current: typeof row.progress === "number" ? row.progress : 0,
              unit: "", // local-only
              deadline: row.target_date ?? "",
              status: mapDbStatusToUi((row.status as DbGoalPayload["status"]) ?? "not_started"),
              priority: "medium", // local-only default
              created_at: row.created_at ?? new Date().toISOString(),
              notes: row.notes ?? "",
            }))
            // Overlay any richer local copies (target/unit/priority) if present
            const local = JSON.parse(localStorage.getItem(`lifehub_goals_${userId}`) || "[]") as Goal[]
            const merged = transformed.map((g) => local.find((l) => l.id === g.id) ?? g)
            setGoals(merged)
            return
          }
        } catch (err) {
          console.warn("Supabase loadGoals failed, using local storage", err)
        }
      }
      const localGoals = JSON.parse(localStorage.getItem(`lifehub_goals_${userId}`) || "[]") as Goal[]
      setGoals(localGoals)
    } catch (e) {
      console.error("Error loading goals:", e)
    } finally {
      setIsLoading(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Form helpers
  // ---------------------------------------------------------------------------
  const resetForm = () => {
    setFormData({ ...initialForm })
    setShowAddForm(false)
    setEditingGoal(null)
  }

  const updateFormData = (field: keyof typeof initialForm, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  // Build DB payload from form
  const makeDbPayload = (uid: string | null, base?: Partial<DbGoalPayload>): DbGoalPayload => ({
    user_id: uid,
    title: formData.title,
    description: toNull(formData.description) as string | null,
    category: toNull(formData.category) as string | null,
    target_date: toNull(formData.deadline) as string | null, // date or null — avoids 22007
    status: mapUiStatusToDb(editingGoal ? editingGoal.status : "active"), // default to in_progress on create
    progress: Number.parseInt(String(formData.target)) ? 0 : 0, // start at 0
    notes: toNull(formData.notes) as string | null,
    ...(base ?? {}),
  })

  // ---------------------------------------------------------------------------
  // Create
  // ---------------------------------------------------------------------------
  const addGoal = async () => {
    if (!formData.title.trim() || !user) return

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      user_id: user.id,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      target: Number.parseInt(String(formData.target)) || 1,
      current: 0,
      unit: formData.unit,
      deadline: formData.deadline,
      status: "active",
      priority: formData.priority,
      created_at: new Date().toISOString(),
      notes: formData.notes,
    }

    try {
      if (supabase) {
        try {
          const payload = makeDbPayload(user.id)
          const { data, error } = await supabase.from("goals").insert([payload]).select()
          if (error) throw error
          if (data && data[0]) {
            // Use DB id/timestamps
            newGoal.id = data[0].id
            newGoal.created_at = data[0].created_at ?? newGoal.created_at
          }
        } catch (err) {
          console.warn("Supabase addGoal failed, storing locally", err)
        }
      }

      const updatedGoals = [newGoal, ...goals]
      setGoals(updatedGoals)
      localStorage.setItem(`lifehub_goals_${user.id}`, JSON.stringify(updatedGoals))

      // Award points
      const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + 50 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
      resetForm()
    } catch (error) {
      console.error("Error adding goal:", error)
    }
  }

  // ---------------------------------------------------------------------------
  // Update
  // ---------------------------------------------------------------------------
  const updateGoal = async () => {
    if (!editingGoal || !formData.title.trim() || !user) return

    const updatedGoal: Goal = {
      ...editingGoal,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      target: Number.parseInt(String(formData.target)) || editingGoal.target,
      unit: formData.unit,
      deadline: formData.deadline,
      priority: formData.priority,
      notes: formData.notes,
    }

    try {
      if (supabase) {
        try {
          const payload: Partial<DbGoalPayload> = {
            title: updatedGoal.title,
            description: toNull(updatedGoal.description) as string | null,
            category: toNull(updatedGoal.category) as string | null,
            target_date: toNull(updatedGoal.deadline) as string | null,
            status: mapUiStatusToDb(updatedGoal.status),
            // progress remains as-is (we don't change here)
            updated_at: new Date().toISOString(),
            notes: toNull(updatedGoal.notes) as string | null,
          }
          const { error } = await supabase.from("goals").update(payload).eq("id", editingGoal.id)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase updateGoal failed, using local fallback", err)
        }
      }

      const updatedGoals = goals.map((g) => (g.id === editingGoal.id ? updatedGoal : g))
      setGoals(updatedGoals)
      localStorage.setItem(`lifehub_goals_${user.id}`, JSON.stringify(updatedGoals))
      resetForm()
    } catch (error) {
      console.error("Error updating goal:", error)
    }
  }

  // ---------------------------------------------------------------------------
  // Delete
  // ---------------------------------------------------------------------------
  const deleteGoal = async (goalId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("goals").delete().eq("id", goalId)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase deleteGoal failed, using local fallback", err)
        }
      }

      const updatedGoals = goals.filter((g) => g.id !== goalId)
      setGoals(updatedGoals)
      localStorage.setItem(`lifehub_goals_${user.id}`, JSON.stringify(updatedGoals))
    } catch (error) {
      console.error("Error deleting goal:", error)
    }
  }

  // ---------------------------------------------------------------------------
  // Progress
  // ---------------------------------------------------------------------------
  const updateProgress = async (goalId: string, newProgress: number) => {
    const goal = goals.find((g) => g.id === goalId)
    if (!goal) return

    const clamped = Math.max(0, Math.min(newProgress, goal.target))
    const nextStatus: Goal["status"] = clamped >= goal.target ? "completed" : goal.status

    const updatedGoal: Goal = { ...goal, current: clamped, status: nextStatus }

    try {
      if (supabase) {
        try {
          const payload: Partial<DbGoalPayload> = {
            progress: clamped,
            status: mapUiStatusToDb(nextStatus),
            updated_at: new Date().toISOString(),
          }
          const { error } = await supabase.from("goals").update(payload).eq("id", goalId)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase updateProgress failed, using local fallback", err)
        }
      }

      const updatedGoals = goals.map((g) => (g.id === goalId ? updatedGoal : g))
      setGoals(updatedGoals)
      localStorage.setItem(`lifehub_goals_${user.id}`, JSON.stringify(updatedGoals))

      if (nextStatus === "completed" && goal.status !== "completed") {
        const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + 100 }
        localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
      }
    } catch (error) {
      console.error("Error updating progress:", error)
    }
  }

  // ---------------------------------------------------------------------------
  // Edit
  // ---------------------------------------------------------------------------
  const editGoal = (goal: Goal) => {
    setEditingGoal(goal)
    setFormData({
      title: goal.title,
      description: goal.description,
      category: goal.category,
      target: String(goal.target),
      unit: goal.unit,
      deadline: goal.deadline,
      priority: goal.priority,
      notes: goal.notes || "",
    })
    setShowAddForm(true)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500/20 text-red-400 border-red-500/30"
      case "medium":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      case "low":
        return "bg-green-500/20 text-green-400 border-green-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  const getStatusColor = (status: Goal["status"]) => {
    switch (status) {
      case "completed":
        return "bg-green-500/20 text-green-400 border-green-500/30"
      case "active":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30"
      case "paused":
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  // Filters
  const filteredGoals = goals.filter((goal) => {
    const matchesCategory = filterCategory === "all" || goal.category === filterCategory
    const matchesStatus = filterStatus === "all" || goal.status === (filterStatus as Goal["status"])
    return matchesCategory && matchesStatus
  })

  const usedCategories = Array.from(new Set(goals.map((g) => g.category).filter(Boolean)))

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
              <h1 className="text-xl sm:text-2xl font-bold text-white">Life Goals</h1>
              <p className="text-gray-400 text-sm">Set and achieve your dreams</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
              <Award className="w-4 h-4 mr-1" />
              {goals.filter((g) => g.status === "completed").length} completed
            </Badge>
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
              <Target className="w-4 h-4 mr-1" />
              {goals.filter((g) => g.status === "active").length} active
            </Badge>
          </div>
        </div>
      </div>
    </header>

    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Filters & Add Button */}
      <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
        <CardContent className="p-4 flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex flex-wrap gap-4 flex-1">
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/20">
                <SelectItem value="all" className="text-white hover:bg-white/10">
                  All Categories
                </SelectItem>
                {usedCategories.map((c) => (
                  <SelectItem key={c} value={c} className="text-white hover:bg-white/10">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/20">
                <SelectItem value="all" className="text-white hover:bg-white/10">All</SelectItem>
                <SelectItem value="active" className="text-white hover:bg-white/10">Active</SelectItem>
                <SelectItem value="completed" className="text-white hover:bg-white/10">Completed</SelectItem>
                <SelectItem value="paused" className="text-white hover:bg-white/10">Paused</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={() => setShowAddForm(true)}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Goal
          </Button>
        </CardContent>
      </Card>

      {/* Add/Edit Goal Form */}
      {showAddForm && (
        <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <span>{editingGoal ? "Edit Goal" : "Add New Goal"}</span>
              <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                ✕
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Title + Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-white">Goal Title *</Label>
                <Input
                  placeholder="e.g., Learn Tamil Literature"
                  value={formData.title}
                  onChange={(e) => updateFormData("title", e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-white">Category</Label>
                <Select value={formData.category} onValueChange={(v) => updateFormData("category", v)}>
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    {categories.map((c) => (
                      <SelectItem key={c} value={c} className="text-white hover:bg-white/10">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-white">Description</Label>
              <Textarea
                placeholder="Describe your goal in detail..."
                value={formData.description}
                onChange={(e) => updateFormData("description", e.target.value)}
                className="min-h-32 bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
              />
            </div>

            {/* Target + Unit + Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-white">Target *</Label>
                <Input
                  type="number"
                  placeholder="e.g., 10"
                  value={formData.target}
                  onChange={(e) => updateFormData("target", e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-white">Unit</Label>
                <Input
                  placeholder="e.g., books, kg, hours"
                  value={formData.unit}
                  onChange={(e) => updateFormData("unit", e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-white">Priority</Label>
                <Select value={formData.priority} onValueChange={(v: any) => updateFormData("priority", v)}>
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="low" className="text-white hover:bg-white/10">Low</SelectItem>
                    <SelectItem value="medium" className="text-white hover:bg-white/10">Medium</SelectItem>
                    <SelectItem value="high" className="text-white hover:bg-white/10">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Deadline */}
            <div className="space-y-2">
              <Label className="text-white">Deadline</Label>
              <Input
                type="date"
                value={formData.deadline}
                onChange={(e) => updateFormData("deadline", e.target.value)}
                className="bg-white/5 border-white/20 text-white"
              />
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label className="text-white">Notes</Label>
              <Textarea
                placeholder="Additional notes or motivation..."
                value={formData.notes}
                onChange={(e) => updateFormData("notes", e.target.value)}
                className="min-h-24 bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-4 max-sm:flex-col">
              <Button
                onClick={editingGoal ? updateGoal : addGoal}
                disabled={!formData.title.trim() || !formData.target}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {editingGoal ? "Update Goal" : "Save Goal"}
              </Button>
              <Button
                onClick={resetForm}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Goals List */}
      <div className="space-y-6">
        {filteredGoals.length === 0 ? (
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-12 text-center">
              <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No goals found</h3>
              <p className="text-gray-400 mb-4">
                {filterCategory !== "all" || filterStatus !== "all"
                  ? "Try adjusting your filters or create a new goal."
                  : "Start your journey by setting your first goal."}
              </p>
              <Button
                onClick={() => setShowAddForm(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" /> Create Your First Goal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGoals.map((goal) => (
              <Card
                key={goal.id}
                className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300"
                style={{ borderLeftColor: goal.status === "completed" ? "#10b981" : "#8b5cf6", borderLeftWidth: "4px" }}
              >
                <CardContent className="p-6 space-y-4">
                  {/* Title & Actions */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-2">{goal.title}</h3>
                      <div className="flex flex-wrap gap-2 mb-3">
                        <Badge className={getPriorityColor(goal.priority)}>{goal.priority}</Badge>
                        <Badge className={getStatusColor(goal.status)}>{goal.status}</Badge>
                      </div>
                      {goal.description && (
                        <p className="text-gray-300 text-sm mb-2 whitespace-pre-wrap break-words">
                          {goal.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                        {goal.category && <span>📂 {goal.category}</span>}
                        {goal.deadline && (
                          <span className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" /> {new Date(goal.deadline).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => editGoal(goal)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 p-1">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteGoal(goal.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-1">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-medium">Progress</span>
                      <span className="text-gray-400 text-sm">
                        {goal.current} / {goal.target} {goal.unit}
                      </span>
                    </div>
                    <Progress value={(goal.current / Math.max(1, goal.target)) * 100} className="h-2" />
                    <div className="flex flex-wrap gap-2 items-center">
                      <Button
                        size="sm"
                        onClick={() => updateProgress(goal.id, goal.current - 1)}
                        disabled={goal.current <= 0}
                        className="bg-white/10 hover:bg-white/20 text-white"
                      >
                        -1
                      </Button>
                      <Input
                        type="number"
                        value={goal.current}
                        onChange={(e) => updateProgress(goal.id, Number.parseInt(e.target.value) || 0)}
                        className="w-20 bg-white/5 border-white/20 text-white text-center"
                        min={0}
                        max={goal.target}
                      />
                      <Button
                        size="sm"
                        onClick={() => updateProgress(goal.id, goal.current + 1)}
                        disabled={goal.current >= goal.target}
                        className="bg-white/10 hover:bg-white/20 text-white"
                      >
                        +1
                      </Button>
                      {goal.status !== "completed" && goal.current < goal.target && (
                        <Button
                          size="sm"
                          onClick={() => updateProgress(goal.id, goal.target)}
                          className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" /> Complete
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Notes */}
                  {goal.notes && (
                    <div className="p-3 bg-white/5 rounded-lg">
                      <p className="text-gray-300 text-sm whitespace-pre-wrap break-words">{goal.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
)

}
