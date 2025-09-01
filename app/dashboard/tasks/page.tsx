"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import {
  ArrowLeft,
  Plus,
  Calendar,
  Clock,
  Flag,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Target,
  Filter,
  X,
  Edit,
  Save,
  User,
  Tag,
  FileText,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

// --- ENV + Supabase client ---------------------------------------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

// only create client if the URL is real (not the placeholder)
const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

// --- Types -------------------------------------------------------------------
interface Task {
  id: string
  user_id: string
  title: string
  description: string
  priority: "low" | "medium" | "high" | "urgent"
  category: string
  due_date: string // ISO date-only string in UI form, DB stores timestamptz
  due_time: string // HH:MM in UI only (NOT persisted to DB schema shown)
  estimated_hours: number
  actual_hours: number
  completed: boolean
  completion_percentage: number
  tags: string[]
  assigned_to: string
  project: string
  location: string
  reminder_date: string
  reminder_time: string
  notes: string
  attachments: string[]
  subtasks: SubTask[]
  created_at: string
  updated_at: string
  completed_at?: string
  recurring: boolean
  recurring_pattern: "daily" | "weekly" | "monthly" | "yearly" | "custom"
  recurring_interval: number
  status: "todo" | "in_progress" | "review" | "completed" | "cancelled"
}

interface SubTask {
  id: string
  title: string
  completed: boolean
  created_at: string
}

// DB payload type based on your provided schema
// public.tasks: id, user_id, title, description, completed, priority, category, due_date, created_at, updated_at
interface DbTaskPayload {
  id?: string
  user_id: string | null
  title: string
  description: string | null
  completed: boolean | null
  priority: "low" | "medium" | "high" // clamp if UI has "urgent"
  category: string | null
  due_date: string | null // ISO string for timestamptz
  created_at?: string
  updated_at?: string
}

const priorities = [
  { value: "low", label: "Low", color: "bg-green-500/20 text-green-400 border-green-500/30", icon: Flag },
  { value: "medium", label: "Medium", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30", icon: Clock },
  { value: "high", label: "High", color: "bg-orange-500/20 text-orange-400 border-orange-500/30", icon: AlertCircle },
  { value: "urgent", label: "Urgent", color: "bg-red-500/20 text-red-400 border-red-500/30", icon: AlertCircle },
] as const

const categories = [
  "Personal",
  "Work",
  "Health",
  "Finance",
  "Learning",
  "Home",
  "Travel",
  "Social",
  "Shopping",
  "Family",
  "Fitness",
  "Career",
  "Hobbies",
  "Maintenance",
  "Planning",
]

const statuses = [
  { value: "todo", label: "To Do", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
  { value: "in_progress", label: "In Progress", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  { value: "review", label: "Review", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  { value: "completed", label: "Completed", color: "bg-green-500/20 text-green-400 border-green-500/30" },
  { value: "cancelled", label: "Cancelled", color: "bg-red-500/20 text-red-400 border-red-500/30" },
] as const

// --- Helpers -----------------------------------------------------------------
const toNull = <T extends string | number | undefined | null>(v: T) => (v === "" || v === undefined ? null : v)

const buildDueTimestamp = (date?: string, time?: string) => {
  if (!date) return null
  const hhmm = time && time.trim() !== "" ? time : "00:00"
  const dt = new Date(`${date}T${hhmm}:00`)
  return isNaN(dt.getTime()) ? null : dt.toISOString()
}

// The DB schema only allows low|medium|high; clamp urgent->high to avoid CHECK violation
const normalizePriorityForDB = (p: Task["priority"]): DbTaskPayload["priority"] => (p === "urgent" ? "high" : p)

const makeDbPayload = (
  userId: string | null,
  form: typeof initialForm,
  existing?: Partial<Task>
): DbTaskPayload => {
  return {
    user_id: userId,
    title: form.title,
    description: toNull(form.description),
    completed: form.status === "completed",
    priority: normalizePriorityForDB(form.priority),
    category: toNull(form.category),
    due_date: buildDueTimestamp(form.due_date, form.due_time),
    // created_at/updated_at can be left to defaults on insert; we'll always send updated_at on update
    ...(existing?.id ? { updated_at: new Date().toISOString() } : {}),
  }
}

const initialForm = {
  title: "",
  description: "",
  priority: "medium" as "low" | "medium" | "high" | "urgent",
  category: "",
  due_date: "",
  due_time: "",
  estimated_hours: 1,
  tags: [] as string[],
  assigned_to: "",
  project: "",
  location: "",
  reminder_date: "",
  reminder_time: "",
  notes: "",
  recurring: false,
  recurring_pattern: "weekly" as "daily" | "weekly" | "monthly" | "yearly" | "custom",
  recurring_interval: 1,
  status: "todo" as "todo" | "in_progress" | "review" | "completed" | "cancelled",
  subtasks: [] as SubTask[],
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [formData, setFormData] = useState({ ...initialForm })
  const [newTag, setNewTag] = useState("")
  const [newSubtask, setNewSubtask] = useState("")

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadTasks(parsedUser.id)
  }, [router])

  const loadTasks = async (userId: string) => {
    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("tasks")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })

          if (error) throw error
          if (data) {
            // Adapt rows (DB has fewer columns). Fill UI fields with defaults.
            const transformed: Task[] = data.map((row: any) => ({
              id: row.id,
              user_id: row.user_id,
              title: row.title,
              description: row.description ?? "",
              priority: (row.priority as Task["priority"]) ?? "medium",
              category: row.category ?? "",
              // split timestamptz back into date string (YYYY-MM-DD) and keep time separately in UI only
              due_date: row.due_date ? new Date(row.due_date).toISOString().split("T")[0] : "",
              due_time: row.due_date ? new Date(row.due_date).toISOString().slice(11, 16) : "",
              estimated_hours: 1,
              actual_hours: 0,
              completed: !!row.completed,
              completion_percentage: row.completed ? 100 : 0,
              tags: [],
              assigned_to: "",
              project: "",
              location: "",
              reminder_date: "",
              reminder_time: "",
              notes: "",
              attachments: [],
              subtasks: [],
              created_at: row.created_at ?? new Date().toISOString(),
              updated_at: row.updated_at ?? new Date().toISOString(),
              completed_at: row.completed ? row.updated_at ?? new Date().toISOString() : undefined,
              recurring: false,
              recurring_pattern: "weekly",
              recurring_interval: 1,
              status: row.completed ? "completed" : "todo",
            }))
            setTasks(transformed)
            return
          }
        } catch (err) {
          console.warn("Supabase loadTasks failed, using local storage", err)
        }
      }
      const localTasks = JSON.parse(localStorage.getItem(`lifehub_tasks_${userId}`) || "[]")
      setTasks(localTasks)
    } catch (error) {
      console.error("Error loading tasks:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({ ...initialForm })
    setNewTag("")
    setNewSubtask("")
    setShowAddForm(false)
    setEditingTask(null)
  }

  const loadTaskForEdit = (task: Task) => {
    setFormData({
      title: task.title,
      description: task.description,
      priority: task.priority,
      category: task.category,
      due_date: task.due_date,
      due_time: task.due_time,
      estimated_hours: task.estimated_hours,
      tags: task.tags || [],
      assigned_to: task.assigned_to,
      project: task.project,
      location: task.location,
      reminder_date: task.reminder_date,
      reminder_time: task.reminder_time,
      notes: task.notes,
      recurring: task.recurring,
      recurring_pattern: task.recurring_pattern,
      recurring_interval: task.recurring_interval,
      status: task.status,
      subtasks: task.subtasks || [],
    })
    setEditingTask(task)
    setShowAddForm(true)
  }

  const addOrUpdateTask = async () => {
    if (!formData.title.trim() || !user) return

    // Build the full UI Task (for local storage + UI list)
    const baseTaskData: Omit<Task, "id" | "created_at"> = {
      user_id: user.id,
      title: formData.title,
      description: formData.description,
      priority: formData.priority,
      category: formData.category,
      due_date: formData.due_date,
      due_time: formData.due_time,
      estimated_hours: formData.estimated_hours,
      actual_hours: 0,
      completed: formData.status === "completed",
      completion_percentage: formData.status === "completed" ? 100 : 0,
      tags: formData.tags,
      assigned_to: formData.assigned_to,
      project: formData.project,
      location: formData.location,
      reminder_date: formData.reminder_date,
      reminder_time: formData.reminder_time,
      notes: formData.notes,
      attachments: [],
      subtasks: formData.subtasks,
      recurring: formData.recurring,
      recurring_pattern: formData.recurring_pattern,
      recurring_interval: formData.recurring_interval,
      status: formData.status,
      updated_at: new Date().toISOString(),
      completed_at: formData.status === "completed" ? new Date().toISOString() : undefined,
    }

    try {
      if (editingTask) {
        // Update existing task
        const updatedTask: Task = {
          ...editingTask,
          ...baseTaskData,
        }

        // Send only DB columns to Supabase (avoid empty string for timestamptz)
        if (supabase) {
          try {
            const payload: DbTaskPayload = makeDbPayload(user.id, formData, { id: editingTask.id })
            const { error } = await supabase.from("tasks").update(payload).eq("id", editingTask.id)
            if (error) throw error
          } catch (err) {
            console.warn("Supabase updateTask failed, using local fallback", err)
          }
        }

        const updatedTasks = tasks.map((t) => (t.id === editingTask.id ? updatedTask : t))
        setTasks(updatedTasks)
        localStorage.setItem(`lifehub_tasks_${user.id}`, JSON.stringify(updatedTasks))
      } else {
        // Add new task
        const newTask: Task = {
          id: crypto.randomUUID(),
          ...baseTaskData,
          created_at: new Date().toISOString(),
        }

        if (supabase) {
          try {
            // Insert minimal payload aligned to DB schema
            const payload: DbTaskPayload = makeDbPayload(user.id, formData)
            const { data, error } = await supabase.from("tasks").insert([payload]).select()
            if (error) throw error
            if (data && data[0]) {
              // Merge DB-generated fields back to UI task where possible
              const dbRow = data[0]
              newTask.id = dbRow.id
              newTask.created_at = dbRow.created_at ?? newTask.created_at
              newTask.updated_at = dbRow.updated_at ?? newTask.updated_at
            }
          } catch (err) {
            console.warn("Supabase addTask failed, storing locally", err)
          }
        }

        const updatedTasks = [newTask, ...tasks]
        setTasks(updatedTasks)
        localStorage.setItem(`lifehub_tasks_${user.id}`, JSON.stringify(updatedTasks))

        // Award points for creating task
        const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + 10 }
        localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
      }

      resetForm()
    } catch (error) {
      console.error("Error saving task:", error)
    }
  }

  const toggleTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    const newStatus: Task["status"] = task.completed ? "todo" : "completed"

    const updatedTask: Task = {
      ...task,
      completed: !task.completed,
      status: newStatus,
      completion_percentage: !task.completed ? 100 : 0,
      completed_at: !task.completed ? new Date().toISOString() : undefined,
      updated_at: new Date().toISOString(),
    }

    try {
      if (supabase) {
        try {
          // Only send columns that exist in DB
          const payload: Partial<DbTaskPayload> = {
            completed: updatedTask.completed,
            priority: normalizePriorityForDB(updatedTask.priority),
            // keep due_date as-is from DB (we don't recompute here)
            // updated_at will be set
            updated_at: updatedTask.updated_at,
            title: updatedTask.title,
            description: toNull(updatedTask.description),
            category: toNull(updatedTask.category),
          }
          const { error } = await supabase.from("tasks").update(payload).eq("id", taskId)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase toggleTask failed, using local fallback", err)
        }
      }

      const updatedTasks = tasks.map((t) => (t.id === taskId ? updatedTask : t))
      setTasks(updatedTasks)
      localStorage.setItem(`lifehub_tasks_${user.id}`, JSON.stringify(updatedTasks))

      // Award points for completing task
      if (!task.completed && updatedTask.completed && user) {
        const points =
          task.priority === "urgent" ? 30 : task.priority === "high" ? 20 : task.priority === "medium" ? 15 : 10
        const updatedUser = { ...user, lifePoints: (user.lifePoints ?? 0) + points }
        localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
      }
    } catch (error) {
      console.error("Error toggling task:", error)
    }
  }

  const deleteTask = async (taskId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("tasks").delete().eq("id", taskId)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase deleteTask failed, using local fallback", err)
        }
      }

      const updatedTasks = tasks.filter((t) => t.id !== taskId)
      setTasks(updatedTasks)
      localStorage.setItem(`lifehub_tasks_${user.id}`, JSON.stringify(updatedTasks))
    } catch (error) {
      console.error("Error deleting task:", error)
    }
  }

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, newTag.trim()] })
      setNewTag("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    setFormData({ ...formData, tags: formData.tags.filter((tag) => tag !== tagToRemove) })
  }

  const addSubtask = () => {
    if (newSubtask.trim()) {
      const subtask: SubTask = {
        id: crypto.randomUUID(),
        title: newSubtask.trim(),
        completed: false,
        created_at: new Date().toISOString(),
      }
      setFormData({ ...formData, subtasks: [...formData.subtasks, subtask] })
      setNewSubtask("")
    }
  }

  const removeSubtask = (subtaskId: string) => {
    setFormData({ ...formData, subtasks: formData.subtasks.filter((st) => st.id !== subtaskId) })
  }

  const toggleSubtask = (subtaskId: string) => {
    setFormData({
      ...formData,
      subtasks: formData.subtasks.map((st) => (st.id === subtaskId ? { ...st, completed: !st.completed } : st)),
    })
  }

  const filteredTasks = tasks.filter((task) => {
    const statusMatch =
      filter === "all" || (filter === "pending" && !task.completed) || (filter === "completed" && task.completed)

    const categoryMatch = categoryFilter === "all" || task.category === categoryFilter
    const priorityMatch = priorityFilter === "all" || task.priority === priorityFilter
    const statusFilterMatch = statusFilter === "all" || task.status === statusFilter

    return statusMatch && categoryMatch && priorityMatch && statusFilterMatch
  })

  const completedTasks = tasks.filter((task) => task.completed).length
  const totalTasks = tasks.length
  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  const overdueTasks = tasks.filter((task) => {
    if (!task.due_date) return false
    const due = new Date(`${task.due_date}T${task.due_time || "00:00"}:00`)
    const now = new Date()
    return !task.completed && due.getTime() < now.getTime()
  }).length

  const todayTasks = tasks.filter((task) => {
    if (!task.due_date) return false
    const todayISO = new Date().toISOString().split("T")[0]
    return task.due_date === todayISO && !task.completed
  }).length

  const getPriorityData = (priority: string) => {
    return priorities.find((p) => p.value === priority) || priorities[1]
  }

  const getStatusData = (status: string) => {
    return statuses.find((s) => s.value === status) || statuses[0]
  }

  const isOverdue = (dueDate: string, completed: boolean, time?: string) => {
    if (!dueDate) return false
    const dt = new Date(`${dueDate}T${time || "00:00"}:00`)
    return !completed && dt.getTime() < Date.now()
  }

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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Task Manager</h1>
                <p className="text-gray-400 text-sm">Organize and track your tasks efficiently</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                <Target className="w-4 h-4 mr-1" />
                {totalTasks} tasks
              </Badge>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                <CheckCircle2 className="w-4 h-4 mr-1" />
                {completedTasks} done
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
              <div className="text-2xl font-bold text-white">{totalTasks}</div>
              <div className="text-gray-400 text-sm">Total Tasks</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <CheckCircle2 className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{completedTasks}</div>
              <div className="text-gray-400 text-sm">Completed</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Calendar className="w-8 h-8 text-orange-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{todayTasks}</div>
              <div className="text-gray-400 text-sm">Due Today</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{overdueTasks}</div>
              <div className="text-gray-400 text-sm">Overdue</div>
            </CardContent>
          </Card>
        </div>

        {/* Progress */}
        <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Overall Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-300">
                <span>Completion Rate</span>
                <span>{completionRate.toFixed(1)}%</span>
              </div>
              <Progress value={completionRate} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Filters and Add Button */}
        <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={filter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter("all")}
                  className={filter === "all" ? "" : "border-white/20 text-white hover:bg-white/10"}
                >
                  All
                </Button>
                <Button
                  variant={filter === "pending" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter("pending")}
                  className={filter === "pending" ? "" : "border-white/20 text-white hover:bg-white/10"}
                >
                  Pending
                </Button>
                <Button
                  variant={filter === "completed" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter("completed")}
                  className={filter === "completed" ? "" : "border-white/20 text-white hover:bg-white/10"}
                >
                  Completed
                </Button>

                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="all" className="text-white hover:bg-white/10">
                      All Categories
                    </SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category} className="text-white hover:bg-white/10">
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-32 bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="all" className="text-white hover:bg-white/10">
                      All Priority
                    </SelectItem>
                    {priorities.map((priority) => (
                      <SelectItem key={priority.value} value={priority.value} className="text-white hover:bg-white/10">
                        {priority.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="all" className="text-white hover:bg-white/10">
                      All Status
                    </SelectItem>
                    {statuses.map((status) => (
                      <SelectItem key={status.value} value={status.value} className="text-white hover:bg-white/10">
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={() => setShowAddForm(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Task
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add/Edit Task Form */}
        {showAddForm && (
          <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>{editingTask ? "Edit Task" : "Add New Task"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Task Title *</Label>
                  <Input
                    placeholder="What needs to be done?"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Category</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {categories.map((category) => (
                        <SelectItem key={category} value={category} className="text-white hover:bg-white/10">
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Description</Label>
                <Textarea
                  placeholder="Add more details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  rows={3}
                />
              </div>

              {/* Priority and Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Priority</Label>
                  <Select value={formData.priority} onValueChange={(value: any) => setFormData({ ...formData, priority: value })}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {priorities.map((priority) => (
                        <SelectItem key={priority.value} value={priority.value} className="text-white hover:bg-white/10">
                          {priority.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Status</Label>
                  <Select value={formData.status} onValueChange={(value: any) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {statuses.map((status) => (
                        <SelectItem key={status.value} value={status.value} className="text-white hover:bg-white/10">
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Estimated Hours</Label>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={formData.estimated_hours}
                    onChange={(e) => setFormData({ ...formData, estimated_hours: Number.parseFloat(e.target.value) || 1 })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>

              {/* Due Date and Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Due Date</Label>
                  <Input
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Due Time</Label>
                  <Input
                    type="time"
                    value={formData.due_time}
                    onChange={(e) => setFormData({ ...formData, due_time: e.target.value })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>

              {/* Additional Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Assigned To</Label>
                  <Input
                    placeholder="Person responsible"
                    value={formData.assigned_to}
                    onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Project</Label>
                  <Input
                    placeholder="Related project"
                    value={formData.project}
                    onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Location</Label>
                <Input
                  placeholder="Where will this task be done?"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              {/* Reminder */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Reminder Date</Label>
                  <Input
                    type="date"
                    value={formData.reminder_date}
                    onChange={(e) => setFormData({ ...formData, reminder_date: e.target.value })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Reminder Time</Label>
                  <Input
                    type="time"
                    value={formData.reminder_time}
                    onChange={(e) => setFormData({ ...formData, reminder_time: e.target.value })}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label className="text-white">Tags</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.tags.map((tag) => (
                    <Badge key={tag} className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                      {tag}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTag(tag)}
                        className="ml-1 p-0 h-auto text-blue-400 hover:text-blue-300"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
                <div className="flex space-x-2">
                  <Input
                    placeholder="Add a tag"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                  <Button type="button" onClick={addTag} className="bg-white/10 hover:bg-white/20 text-white">
                    <Tag className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Subtasks */}
              <div className="space-y-2">
                <Label className="text-white">Subtasks</Label>
                <div className="space-y-2">
                  {formData.subtasks.map((subtask) => (
                    <div key={subtask.id} className="flex items-center space-x-2">
                      <Checkbox
                        checked={subtask.completed}
                        onCheckedChange={() => toggleSubtask(subtask.id)}
                        className="border-white/30"
                      />
                      <span className={`flex-1 text-white ${subtask.completed ? "line-through opacity-60" : ""}`}>
                        {subtask.title}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => removeSubtask(subtask.id)}
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-400 p-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex space-x-2">
                  <Input
                    placeholder="Add a subtask"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSubtask())}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                  <Button type="button" onClick={addSubtask} className="bg-white/10 hover:bg-white/20 text-white">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Recurring */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={formData.recurring}
                    onCheckedChange={(checked) => setFormData({ ...formData, recurring: !!checked })}
                    className="border-white/30"
                  />
                  <Label className="text-white">Recurring Task</Label>
                </div>
                {formData.recurring && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-white">Pattern</Label>
                      <Select
                        value={formData.recurring_pattern}
                        onValueChange={(value: any) => setFormData({ ...formData, recurring_pattern: value })}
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
                          <SelectItem value="yearly" className="text-white hover:bg-white/10">
                            Yearly
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-white">Interval</Label>
                      <Input
                        type="number"
                        min={1}
                        value={formData.recurring_interval}
                        onChange={(e) => setFormData({ ...formData, recurring_interval: Number.parseInt(e.target.value) || 1 })}
                        className="bg-white/5 border-white/20 text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-white">Notes</Label>
                <Textarea
                  placeholder="Additional notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  rows={3}
                />
              </div>

              <div className="flex space-x-4">
                <Button
                  onClick={addOrUpdateTask}
                  disabled={!formData.title.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingTask ? "Update Task" : "Save Task"}
                </Button>
                <Button onClick={resetForm} variant="outline" className="border-white/20 text-white hover:bg-white/10 bg-transparent">
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Task List */}
        <div className="space-y-4">
          {filteredTasks.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No tasks found</h3>
                <p className="text-gray-400 mb-4">
                  {filter === "all"
                    ? "Add your first task to get started!"
                    : filter === "completed"
                    ? "No completed tasks yet."
                    : "No pending tasks. Great job!"}
                </p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Task
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredTasks.map((task) => {
              const priorityData = getPriorityData(task.priority)
              const statusData = getStatusData(task.status)
              const PriorityIcon = priorityData.icon

              return (
                <Card
                  key={task.id}
                  className={`bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300 ${
                    task.completed
                      ? "opacity-75"
                      : isOverdue(task.due_date, task.completed, task.due_time)
                      ? "border-red-500/50 bg-red-500/5"
                      : ""
                  }`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Checkbox
                        checked={task.completed}
                        onCheckedChange={() => toggleTask(task.id)}
                        className="mt-1 border-white/30 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className={`font-semibold text-lg ${task.completed ? "line-through text-gray-400" : "text-white"}`}>
                                {task.title}
                              </h3>
                              {task.project && (
                                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs">
                                  {task.project}
                                </Badge>
                              )}
                            </div>

                            {task.description && (
                              <p className={`text-sm mb-3 ${task.completed ? "text-gray-500" : "text-gray-300"}`}>
                                {task.description}
                              </p>
                            )}

                            {/* Subtasks Progress */}
                            {task.subtasks && task.subtasks.length > 0 && (
                              <div className="mb-3">
                                <div className="flex items-center space-x-2 text-sm text-gray-400">
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>
                                    {task.subtasks.filter((st) => st.completed).length} / {task.subtasks.length} subtasks
                                  </span>
                                </div>
                                <Progress
                                  value={(task.subtasks.filter((st) => st.completed).length / task.subtasks.length) * 100}
                                  className="h-1 mt-1"
                                />
                              </div>
                            )}

                            <div className="flex items-center gap-4 mt-3 text-sm flex-wrap">
                              {task.due_date && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span
                                    className={
                                      isOverdue(task.due_date, task.completed, task.due_time)
                                        ? "text-red-400 font-medium"
                                        : "text-gray-400"
                                    }
                                  >
                                    {new Date(`${task.due_date}T${task.due_time || "00:00"}:00`).toLocaleString()}
                                  </span>
                                  {isOverdue(task.due_date, task.completed, task.due_time) && (
                                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30 ml-1">Overdue</Badge>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center gap-1">
                                <PriorityIcon className="w-4 h-4" />
                                <Badge className={priorityData.color}>{priorityData.label}</Badge>
                              </div>

                              <Badge className={statusData.color}>{statusData.label}</Badge>

                              {task.category && (
                                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">{task.category}</Badge>
                              )}

                              {task.estimated_hours > 0 && (
                                <div className="flex items-center gap-1 text-gray-400">
                                  <Clock className="w-4 h-4" />
                                  <span>{task.estimated_hours}h</span>
                                </div>
                              )}

                              {task.assigned_to && (
                                <div className="flex items-center gap-1 text-gray-400">
                                  <User className="w-4 h-4" />
                                  <span>{task.assigned_to}</span>
                                </div>
                              )}
                            </div>

                            {/* Tags */}
                            {task.tags && task.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {task.tags.map((tag) => (
                                  <Badge key={tag} className="bg-gray-500/20 text-gray-400 border-gray-500/30 text-xs">
                                    #{tag}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {task.notes && (
                              <div className="mt-3 p-2 bg-white/5 rounded text-sm text-gray-300">
                                <FileText className="w-4 h-4 inline mr-1" />
                                {task.notes}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => loadTaskForEdit(task)}
                              className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 p-1"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteTask(task.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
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
