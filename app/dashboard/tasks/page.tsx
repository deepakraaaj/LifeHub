"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/components/ui/use-toast"
import {
  Calendar,
  Clock,
  Edit,
  Trash2,
  Undo2,
  CheckCircle2,
  Tag,
  Filter as FilterIcon,
  Plus,
  Bell,
  Repeat,
  MapPin,
  User,
  Paperclip,
  FileText,
  ArrowLeft,
  AlertTriangle,
} from "lucide-react"
import { createClient } from "@supabase/supabase-js"

// -------------------- Supabase --------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

// -------------------- Types --------------------
interface SubTask {
  id: string
  title: string
  completed: boolean
  created_at: string
}
interface Task {
  id: string
  user_id: string
  title: string
  description: string | null
  priority: "low" | "medium" | "high"
  category: string | null
  due_date: string | null // date-only for UI
  due_time?: string // HH:MM
  completed: boolean | null
  created_at: string
  updated_at?: string
  estimated_hours?: number
  actual_hours?: number
  completion_percentage?: number
  tags?: string[]
  assigned_to?: string
  project?: string
  location?: string
  reminder_date?: string
  reminder_time?: string
  notes?: string
  attachments?: string[]
  subtasks?: SubTask[]
  completed_at?: string
  recurring?: boolean
  recurring_pattern?: "daily" | "weekly" | "monthly" | "yearly"
  recurring_interval?: number
  status?: "todo" | "in_progress" | "review" | "completed" | "cancelled"
  details?: any
}

// -------------------- UI helpers --------------------
const priorityBadge = (p?: Task["priority"]) => {
  const map: Record<string, string> = {
    low: "bg-green-500/15 text-green-300 border-green-500/30",
    medium: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
    high: "bg-red-500/15 text-red-300 border-red-500/30",
  }
  return map[p || "medium"]
}
const statusBadge = (s?: Task["status"]) => {
  const map: Record<string, string> = {
    todo: "bg-gray-500/15 text-gray-300 border-gray-500/30",
    in_progress: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    review: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    completed: "bg-green-500/15 text-green-300 border-green-500/30",
    cancelled: "bg-red-500/15 text-red-300 border-red-500/30",
  }
  return map[s || "todo"]
}

// Palette tokens
const pageBg = "min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900"
const gradientPanel =
  "rounded-2xl border border-white/15 bg-gradient-to-r from-[#3b0f68]/40 via-[#3b0f68]/25 to-[#271049]/40"
const softButton =
  "px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-white/90 hover:bg-white/10 data-[active=true]:bg-white data-[active=true]:text-slate-900"
const pill = "rounded-xl border border-white/15 bg-white/5 text-white/80"

// -------------------- Component --------------------
export default function TasksPage() {
  const { toast } = useToast()
  const router = useRouter()

  const [tasks, setTasks] = useState<Task[]>([])
  const [user, setUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Schema feature flag
  const [hasDetails, setHasDetails] = useState<boolean>(false)
  const [checkedDetails, setCheckedDetails] = useState<boolean>(false)

  // Filters
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  // Add/Edit
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)

  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium" as "low" | "medium" | "high",
    category: "",
    due_date: "",
    due_time: "",
    estimated_hours: 1,
    actual_hours: 0,
    tags: [] as string[],
    assigned_to: "",
    project: "",
    location: "",
    reminder_date: "",
    reminder_time: "",
    notes: "",
    attachments: [] as string[],
    subtasks: [] as SubTask[],
    recurring: false,
    recurring_pattern: "weekly" as "daily" | "weekly" | "monthly" | "yearly",
    recurring_interval: 1,
    status: "todo" as "todo" | "in_progress" | "review" | "completed" | "cancelled",
  })
  const [newTag, setNewTag] = useState("")
  const [newSubtask, setNewSubtask] = useState("")
  const [newAttachment, setNewAttachment] = useState("")

  // -------------------- helpers --------------------
  const ensureDb = () => {
    if (!supabase) {
      toast({
        variant: "destructive",
        title: "Database not connected",
        description: "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      })
      return false
    }
    return true
  }
  const toISO = (date?: string, time?: string) => {
    if (!date) return null
    const hhmm = time && time.trim() !== "" ? time : "00:00"
    const dt = new Date(`${date}T${hhmm}:00`)
    return isNaN(dt.getTime()) ? null : dt.toISOString()
  }
  const fromISOToParts = (iso?: string | null) => {
    if (!iso) return { date: "", time: "" }
    const d = new Date(iso)
    return { date: d.toISOString().split("T")[0], time: d.toISOString().slice(11, 16) }
  }

  // Detect details column (non-crashing, non-overlay)
  const detectDetailsColumn = async () => {
    if (!ensureDb()) {
      setCheckedDetails(true)
      return
    }
    try {
      const probe = await supabase.from("tasks").select("details").limit(1)
      if (probe.error) {
        setHasDetails(false)
        setCheckedDetails(true)
        // Use warn to avoid Next error overlay
        console.warn("[Schema] tasks.details missing. Advanced fields will not persist until you add the column.")
        return
      }
      setHasDetails(true)
      setCheckedDetails(true)
    } catch (err: any) {
      console.warn("[Schema probe error]", err?.message ?? err)
      setHasDetails(false)
      setCheckedDetails(true)
    }
  }

  const loadTasks = async (userId: string) => {
    setIsLoading(true)
    if (!ensureDb()) {
      setIsLoading(false)
      return
    }
    try {
      const columns = `
        id,user_id,title,description,completed,priority,category,due_date,created_at,updated_at,
        due_time,estimated_hours,actual_hours,completion_percentage,tags,assigned_to,project,location,
        reminder_date,reminder_time,notes,attachments,subtasks,recurring,recurring_pattern,recurring_interval,
        status,details
      `
      const { data, error } = await supabase
        .from("tasks")
        .select(columns)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) throw error

      const mapped: Task[] = (data || []).map((row: any) => {
        const details = (row.details ?? {}) as any
        const parts = fromISOToParts(row.due_date)
        return {
          id: row.id,
          user_id: row.user_id,
          title: row.title,
          description: row.description ?? details.description ?? "",
          priority: row.priority ?? details.priority ?? "medium",
          category: row.category ?? details.category ?? "",
          due_date: parts.date,
          due_time: row.due_time ?? details.due_time ?? parts.time,
          completed: row.completed ?? details.completed ?? false,
          created_at: row.created_at,
          updated_at: row.updated_at,
          estimated_hours: row.estimated_hours ?? details.estimated_hours ?? 1,
          actual_hours: row.actual_hours ?? details.actual_hours ?? 0,
          completion_percentage: row.completion_percentage ?? details.completion_percentage ?? (row.completed ? 100 : 0),
          tags: row.tags ?? details.tags ?? [],
          assigned_to: row.assigned_to ?? details.assigned_to ?? "",
          project: row.project ?? details.project ?? "",
          location: row.location ?? details.location ?? "",
          reminder_date: row.reminder_date ?? details.reminder_date ?? "",
          reminder_time: row.reminder_time ?? details.reminder_time ?? "",
          notes: row.notes ?? details.notes ?? "",
          attachments: row.attachments ?? details.attachments ?? [],
          subtasks: row.subtasks ?? details.subtasks ?? [],
          recurring: row.recurring ?? details.recurring ?? false,
          recurring_pattern: row.recurring_pattern ?? details.recurring_pattern ?? "weekly",
          recurring_interval: row.recurring_interval ?? details.recurring_interval ?? 1,
          status: row.status ?? details.status ?? (row.completed ? "completed" : "todo"),
          details: row.details,
        } as Task
      })
      setTasks(mapped)
    } catch (err: any) {
      console.warn("[DB:loadTasks]", err?.message ?? err)
      try {
        console.warn("[DB:loadTasks:raw]", JSON.stringify(err, null, 2))
      } catch {}
      toast({ variant: "destructive", title: "Failed to load tasks" })
    } finally {
      setIsLoading(false)
    }
  }

  const saveTask = async () => {
    if (!user || !form.title.trim()) return
    if (!ensureDb()) return

    const dueIso = toISO(form.due_date, form.due_time)

    // Always set both top-level and details fields
    const payload = {
      user_id: user.id,
      title: form.title,
      description: form.description || null,
      completed: form.status === "completed",
      priority: form.priority,
      category: form.category || null,
      due_date: dueIso || null,
      due_time: form.due_time || null,
      estimated_hours: form.estimated_hours,
      actual_hours: form.actual_hours,
      completion_percentage: form.subtasks.length
        ? Math.round((form.subtasks.filter((s) => s.completed).length / form.subtasks.length) * 100)
        : form.status === "completed"
        ? 100
        : 0,
      tags: form.tags,
      assigned_to: form.assigned_to,
      project: form.project,
      location: form.location,
      reminder_date: form.reminder_date || null,
      reminder_time: form.reminder_time || null,
      notes: form.notes || null,
      attachments: form.attachments,
      subtasks: form.subtasks,
      recurring: form.recurring,
      recurring_pattern: form.recurring_pattern,
      recurring_interval: form.recurring_interval,
      status: form.status,
      details: {
        ...form,
        completion_percentage: form.subtasks.length
          ? Math.round((form.subtasks.filter((s) => s.completed).length / form.subtasks.length) * 100)
          : form.status === "completed"
          ? 100
          : 0,
      },
    }

    try {
      if (editing) {
        const { error } = await supabase
          .from("tasks")
          .update(payload)
          .eq("id", editing.id)
        if (error) throw error
        toast({ title: hasDetails ? "Task updated" : "Task updated (core fields)" })
        if (!hasDetails)
          toast({
            variant: "destructive",
            title: "Advanced fields weren’t saved",
            description: "Add `details JSONB` to persist tags, subtasks, etc.",
          })
      } else {
        const { error } = await supabase.from("tasks").insert([payload])
        if (error) throw error
        toast({ title: hasDetails ? "Task created" : "Task created (core fields)" })
        if (!hasDetails)
          toast({
            variant: "destructive",
            title: "Advanced fields weren’t saved",
            description: "Add `details JSONB` to persist tags, subtasks, etc.",
          })
      }
      setShowAdd(false)
      setEditing(null)
      resetForm()
      await loadTasks(user.id)
    } catch (err: any) {
      console.warn("[DB:saveTask]", err?.message ?? err)
      try {
        console.warn("[DB:saveTask:raw]", JSON.stringify(err, null, 2))
      } catch {}
      toast({ variant: "destructive", title: "Failed to save task" })
    }
  }

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      priority: "medium",
      category: "",
      due_date: "",
      due_time: "",
      estimated_hours: 1,
      actual_hours: 0,
      tags: [],
      assigned_to: "",
      project: "",
      location: "",
      reminder_date: "",
      reminder_time: "",
      notes: "",
      attachments: [],
      subtasks: [],
      recurring: false,
      recurring_pattern: "weekly",
      recurring_interval: 1,
      status: "todo",
    })
    setNewTag("")
    setNewSubtask("")
    setNewAttachment("")
  }

  const startEdit = (t: Task) => {
    setEditing(t)
    setForm({
      title: t.title,
      description: t.description || "",
      priority: t.priority || "medium",
      category: t.category || "",
      due_date: t.due_date || "",
      due_time: t.due_time || "",
      estimated_hours: t.estimated_hours ?? 1,
      actual_hours: t.actual_hours ?? 0,
      tags: t.tags ?? [],
      assigned_to: t.assigned_to ?? "",
      project: t.project ?? "",
      location: t.location ?? "",
      reminder_date: t.reminder_date ?? "",
      reminder_time: t.reminder_time ?? "",
      notes: t.notes ?? "",
      attachments: t.attachments ?? [],
      subtasks: t.subtasks ?? [],
      recurring: t.recurring ?? false,
      recurring_pattern: t.recurring_pattern ?? "weekly",
      recurring_interval: t.recurring_interval ?? 1,
      status: t.status ?? (t.completed ? "completed" : "todo"),
    })
    setShowAdd(true)
  }

  const toggleComplete = async (task: Task, makeCompleted: boolean) => {
    if (!user || !ensureDb()) return
    try {
      // If details not present, still flip the core completed flag.
      const payload = hasDetails
        ? { completed: makeCompleted, details: { ...(task.details || {}), status: makeCompleted ? "completed" : "todo" } }
        : { completed: makeCompleted }

      const { error } = await supabase.from("tasks").update(payload).eq("id", task.id)
      if (error) throw error
      await loadTasks(user.id)
      toast({ title: makeCompleted ? "Task completed" : "Completion undone" })
      if (!hasDetails)
        toast({
          variant: "destructive",
          title: "Advanced status not tracked",
          description: "Add `details JSONB` to track status history/percent.",
        })
    } catch (err: any) {
      console.warn("[DB:toggleComplete]", err?.message ?? err)
      try {
        console.warn("[DB:toggleComplete:raw]", JSON.stringify(err, null, 2))
      } catch {}
      toast({ variant: "destructive", title: "Failed to update task" })
    }
  }

  const deleteTask = async (task: Task) => {
    if (!user || !ensureDb()) return
    try {
      const { error } = await supabase.from("tasks").delete().eq("id", task.id)
      if (error) throw error
      await loadTasks(user.id)
      toast({ title: "Task deleted" })
    } catch (err: any) {
      console.warn("[DB:deleteTask]", err?.message ?? err)
      try {
        console.warn("[DB:deleteTask:raw]", JSON.stringify(err, null, 2))
      } catch {}
      toast({ variant: "destructive", title: "Failed to delete task" })
    }
  }

  // -------------------- Effects --------------------
  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsed = JSON.parse(userData)
    setUser(parsed)

    ;(async () => {
      await detectDetailsColumn()
      await loadTasks(parsed.id)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  // -------------------- Derived stats --------------------
  const completedCount = tasks.filter((t) => !!t.completed).length
  const totalCount = tasks.length
  
  const completionRate = totalCount ? (completedCount / totalCount) * 100 : 0
  const overdueCount = tasks.filter((t) => {
    if (!t.due_date) return false
    const dt = new Date(`${t.due_date}T${t.due_time || "00:00"}:00`)
    return !t.completed && dt.getTime() < Date.now()
  }).length
  const todayCount = tasks.filter((t) => {
    if (!t.due_date) return false
    const todayISO = new Date().toISOString().split("T")[0]
    return t.due_date === todayISO && !t.completed
  }).length

  // -------------------- Filtering --------------------
  const filtered = useMemo(() => {
    return tasks.filter((t: Task) => {
      const statusMatch = filter === "all" || (filter === "pending" && !t.completed) || (filter === "completed" && !!t.completed)
      const categoryMatch = categoryFilter === "all" || (t.category || "") === categoryFilter
      const priorityMatch = priorityFilter === "all" || (t.priority || "medium") === priorityFilter
      const statusFilterMatch = statusFilter === "all" || (statusFilter === "completed" ? !!t.completed : !t.completed)
      return statusMatch && categoryMatch && priorityMatch && statusFilterMatch
    })
  }, [tasks, filter, categoryFilter, priorityFilter, statusFilter])

  // -------------------- Render --------------------
  return (
    <div className={pageBg}>
      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur border-b border-white/10 bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="inline-flex">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-white font-bold text-2xl">Task Manager</h1>
              <p className="text-white/60 text-sm">Organize and track your tasks efficiently</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge className="bg-blue-500/15 text-blue-300 border-blue-500/30">{totalCount} tasks</Badge>
            <Badge className="bg-green-500/15 text-green-300 border-green-500/30">{completedCount} done</Badge>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Inline schema banner (shows only if details missing) */}
        {checkedDetails && !hasDetails && (
          <div className="rounded-2xl border border-yellow-400/30 bg-yellow-500/10 text-yellow-200 px-4 py-3 mb-6 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            <div className="text-sm leading-relaxed">
              <div className="font-semibold">Advanced fields won’t be saved until you add <code>tasks.details</code>.</div>
              <div className="opacity-90">
                Run this once in Supabase SQL:
                <br />
                <code>alter table public.tasks add column if not exists details jsonb default '&#123;&#125;'::jsonb;</code>
              </div>
            </div>
          </div>
        )}

        {/* Stat tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{totalCount}</div>
              <div className="text-gray-400 text-sm">Total Tasks</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{completedCount}</div>
              <div className="text-gray-400 text-sm">Completed</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{todayCount}</div>
              <div className="text-gray-400 text-sm">Due Today</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{overdueCount}</div>
              <div className="text-gray-400 text-sm">Overdue</div>
            </CardContent>
          </Card>
        </div>

        {/* Overall Progress */}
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

        {/* Filters ribbon */}
        <div className={`p-3 mb-6 ${gradientPanel}`}>
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <Button className={softButton} data-active={filter === "all"} onClick={() => setFilter("all")}>
                All
              </Button>
              <Button className={softButton} data-active={filter === "pending"} onClick={() => setFilter("pending")}>
                Pending
              </Button>
              <Button className={softButton} data-active={filter === "completed"} onClick={() => setFilter("completed")}>
                Completed
              </Button>

              <div className={`flex items-center gap-2 px-2 ${pill}`}>
                <FilterIcon className="w-4 h-4 opacity-80" />
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="bg-transparent border-none focus:ring-0 text-white/80 p-0">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Personal">Personal</SelectItem>
                    <SelectItem value="Work">Work</SelectItem>
                    <SelectItem value="Ideas">Ideas</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className={pill}>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="bg-transparent border-none focus:ring-0 text-white/80 px-3">
                    <SelectValue placeholder="All Priority" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="low">low</SelectItem>
                    <SelectItem value="medium">medium</SelectItem>
                    <SelectItem value="high">high</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className={pill}>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-transparent border-none focus:ring-0 text-white/80 px-3">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                onClick={() => {
                  setShowAdd((v) => !v)
                  if (!showAdd) {
                    setEditing(null)
                    resetForm()
                  }
                }}
              >
                <Plus className="w-4 h-4 mr-2" /> Add Task
              </Button>
            </div>
          </div>
        </div>

        {/* Add/Edit form */}
        {showAdd && (
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 space-y-4 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">Title *</Label>
                <Input
                  className="bg-white/5 border-white/10 text-white"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-white/80">Category</Label>
                <Input
                  className="bg-white/5 border-white/10 text-white"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label className="text-white/80">Description</Label>
              <Input
                className="bg-white/5 border-white/10 text-white"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-white/80">Priority</Label>
                <Select value={form.priority} onValueChange={(v: any) => setForm({ ...form, priority: v })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="low">low</SelectItem>
                    <SelectItem value="medium">medium</SelectItem>
                    <SelectItem value="high">high</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-white/80">Status</Label>
                <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-white/80">Due date</Label>
                <Input
                  type="date"
                  className="bg-white/5 border-white/10 text-white"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-white/80">Due time</Label>
                <Input
                  type="time"
                  className="bg-white/5 border-white/10 text-white"
                  value={form.due_time}
                  onChange={(e) => setForm({ ...form, due_time: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-white/80">Estimated hours</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  className="bg-white/5 border-white/10 text-white"
                  value={form.estimated_hours}
                  onChange={(e) => setForm({ ...form, estimated_hours: Number.parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div>
                <Label className="text-white/80">Actual hours</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  className="bg-white/5 border-white/10 text-white"
                  value={form.actual_hours}
                  onChange={(e) => setForm({ ...form, actual_hours: Number.parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div>
                <Label className="text-white/80">Assigned to</Label>
                <Input
                  className="bg-white/5 border-white/10 text-white"
                  value={form.assigned_to}
                  onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-white/80">Project</Label>
                <Input
                  className="bg-white/5 border-white/10 text-white"
                  value={form.project}
                  onChange={(e) => setForm({ ...form, project: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-white/80">Location</Label>
                <Input
                  className="bg-white/5 border-white/10 text-white"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-white/80">Reminder date</Label>
                <Input
                  type="date"
                  className="bg-white/5 border-white/10 text-white"
                  value={form.reminder_date}
                  onChange={(e) => setForm({ ...form, reminder_date: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-white/80">Reminder time</Label>
                <Input
                  type="time"
                  className="bg-white/5 border-white/10 text-white"
                  value={form.reminder_time}
                  onChange={(e) => setForm({ ...form, reminder_time: e.target.value })}
                />
              </div>
            </div>

            {/* Tags + Attachments + Subtasks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-white/80">Tags</Label>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {form.tags.map((t) => (
                    <Badge key={t} className="bg-blue-500/15 text-blue-300 border-blue-500/30">
                      {t}
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2 mt-2">
                  <Input
                    className="bg-white/5 border-white/10 text-white"
                    placeholder="Add tag"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        if (newTag.trim()) {
                          setForm({ ...form, tags: [...form.tags, newTag.trim()] })
                          setNewTag("")
                        }
                      }
                    }}
                  />
                  <Button
                    type="button"
                    className="bg-white/10 text-white"
                    onClick={() => {
                      if (newTag.trim()) {
                        setForm({ ...form, tags: [...form.tags, newTag.trim()] })
                        setNewTag("")
                      }
                    }}
                  >
                    <Tag className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-white/80">Attachments (URLs)</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.attachments.map((a) => (
                    <Badge key={a} className="bg-white/10 text-white/80 border-white/20">
                      {a}
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2 mt-2">
                  <Input
                    className="bg-white/5 border-white/10 text-white"
                    placeholder="https://…"
                    value={newAttachment}
                    onChange={(e) => setNewAttachment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        if (newAttachment.trim()) {
                          setForm({ ...form, attachments: [...form.attachments, newAttachment.trim()] })
                          setNewAttachment("")
                        }
                      }
                    }}
                  />
                  <Button
                    className="bg-white/10 text-white"
                    onClick={() => {
                      if (newAttachment.trim()) {
                        setForm({ ...form, attachments: [...form.attachments, newAttachment.trim()] })
                        setNewAttachment("")
                      }
                    }}
                  >
                    <Paperclip className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-white/80">Subtasks</Label>
                <div className="space-y-2 mt-2 max-h-40 overflow-auto pr-1">
                  {form.subtasks.map((st) => (
                    <div key={st.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={st.completed}
                        onCheckedChange={() =>
                          setForm({
                            ...form,
                            subtasks: form.subtasks.map((s) => (s.id === st.id ? { ...s, completed: !s.completed } : s)),
                          })
                        }
                      />
                      <span className={`text-white/90 ${st.completed ? "line-through opacity-60" : ""}`}>{st.title}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-300"
                        onClick={() => setForm({ ...form, subtasks: form.subtasks.filter((s) => s.id !== st.id) })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-2">
                  <Input
                    className="bg-white/5 border-white/10 text-white"
                    placeholder="Add subtask"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        if (newSubtask.trim()) {
                          setForm({
                            ...form,
                            subtasks: [
                              ...form.subtasks,
                              { id: crypto.randomUUID(), title: newSubtask.trim(), completed: false, created_at: new Date().toISOString() },
                            ],
                          })
                          setNewSubtask("")
                        }
                      }
                    }}
                  />
                  <Button
                    className="bg-white/10 text-white"
                    onClick={() => {
                      if (newSubtask.trim()) {
                        setForm({
                          ...form,
                          subtasks: [
                            ...form.subtasks,
                            { id: crypto.randomUUID(), title: newSubtask.trim(), completed: false, created_at: new Date().toISOString() },
                          ],
                        })
                        setNewSubtask("")
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Recurring */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Checkbox checked={form.recurring} onCheckedChange={(v) => setForm({ ...form, recurring: !!v })} />
                <Label className="text-white/80">Recurring task</Label>
              </div>
              {form.recurring && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-white/80">Pattern</Label>
                    <Select value={form.recurring_pattern} onValueChange={(v: any) => setForm({ ...form, recurring_pattern: v })}>
                      <SelectTrigger className="bg-white/5 border-white/10 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-white/10 text-white">
                        <SelectItem value="daily">daily</SelectItem>
                        <SelectItem value="weekly">weekly</SelectItem>
                        <SelectItem value="monthly">monthly</SelectItem>
                        <SelectItem value="yearly">yearly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-white/80">Interval</Label>
                    <Input
                      type="number"
                      min={1}
                      className="bg-white/5 border-white/10 text-white"
                      value={form.recurring_interval}
                      onChange={(e) => setForm({ ...form, recurring_interval: Number.parseInt(e.target.value) || 1 })}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <Label className="text-white/80">Notes</Label>
              <Input
                className="bg-white/5 border-white/10 text-white"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                className="text-white/80 hover:bg-white/10"
                onClick={() => {
                  setShowAdd(false)
                  setEditing(null)
                  resetForm()
                }}
              >
                Cancel
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                onClick={saveTask}
              >
                {editing ? "Update Task" : "Save Task"}
              </Button>
            </div>
          </div>
        )}

        {/* Cards grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {!isLoading &&
            filtered.map((task: Task) => {
              const subDone = (task.subtasks || []).filter((s) => s.completed).length
              const subTotal = (task.subtasks || []).length
              const progress = task.completed
                ? 100
                : subTotal
                ? Math.round((subDone / subTotal) * 100)
                : task.completion_percentage || 0

              return (
                <Card
                  key={task.id}
                  className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300"
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <h2 className={`text-lg font-semibold ${task.completed ? "line-through text-gray-400" : "text-white"}`}>
                          {task.title}
                        </h2>
                        {task.project && (
                          <Badge className="bg-purple-500/15 text-purple-300 border-purple-500/30">{task.project}</Badge>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {task.completed ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleComplete(task, false)}
                            className="text-yellow-300 hover:bg-yellow-500/20"
                            title="Undo complete"
                          >
                            <Undo2 className="w-4 h-4" />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleComplete(task, true)}
                            className="text-green-300 hover:bg-green-500/20"
                            title="Mark complete"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-blue-300 hover:bg-blue-500/20"
                          onClick={() => startEdit(task)}
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteTask(task)}
                          className="text-red-300 hover:bg-red-500/20"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {task.description && <p className="text-sm text-gray-300">{task.description}</p>}

                    {/* badges row */}
                    <div className="flex flex-wrap gap-2">
                      {task.category && (
                        <Badge className="bg-blue-500/15 text-blue-300 border-blue-500/30">{task.category}</Badge>
                      )}
                      <Badge className={priorityBadge(task.priority)}>{task.priority}</Badge>
                      <Badge className={statusBadge(task.status)}>{task.status}</Badge>
                      {task.assigned_to && (
                        <Badge className="bg-white/10 text-white/80 border-white/20">
                          <User className="w-3 h-3 mr-1" />
                          {task.assigned_to}
                        </Badge>
                      )}
                      {task.location && (
                        <Badge className="bg-white/10 text-white/80 border-white/20">
                          <MapPin className="w-3 h-3 mr-1" />
                          {task.location}
                        </Badge>
                      )}
                      {task.recurring && (
                        <Badge className="bg-pink-500/15 text-pink-300 border-pink-500/30">
                          <Repeat className="w-3 h-3 mr-1" />
                          {task.recurring_pattern}/{task.recurring_interval}
                        </Badge>
                      )}
                    </div>

                    {/* details grid */}
                    <div className="grid grid-cols-2 gap-3 text-sm text-gray-300">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />{" "}
                        {task.due_date ? new Date(`${task.due_date}T${task.due_time || "00:00"}:00`).toLocaleString() : "No due"}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" /> {task.estimated_hours ?? 0}h est · {task.actual_hours ?? 0}h actual
                      </div>
                      {(task.reminder_date || task.reminder_time) && (
                        <div className="flex items-center gap-2 col-span-2">
                          <Bell className="w-4 h-4" /> Reminder: {task.reminder_date || "—"}{" "}
                          {task.reminder_time ? `@ ${task.reminder_time}` : ""}
                        </div>
                      )}
                    </div>

                    {/* Progress */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="h-1.5" />
                    </div>

                    {/* tags */}
                    {task.tags && task.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {task.tags.map((t) => (
                          <Badge key={t} className="bg-gray-500/15 text-gray-200 border-gray-500/30">
                            #{t}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {/* subtasks */}
                    {task.subtasks && task.subtasks.length > 0 && (
                      <div className="text-sm text-gray-300">
                        <div className="mb-1">
                          Subtasks: {subDone} / {subTotal}
                        </div>
                        <div className="space-y-1 max-h-32 overflow-auto pr-1">
                          {task.subtasks.map((st) => (
                            <div key={st.id} className="flex items-center gap-2">
                              <Checkbox checked={st.completed} disabled />
                              <span className={`${st.completed ? "line-through opacity-60" : ""}`}>{st.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* attachments */}
                    {task.attachments && task.attachments.length > 0 && (
                      <div className="text-sm text-gray-300">
                        <div className="flex items-center gap-2 mb-1">
                          <Paperclip className="w-4 h-4" /> Attachments
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {task.attachments.map((a) => (
                            <Badge key={a} className="bg-white/10 text-white/80 border-white/20">
                              {a}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* notes */}
                    {task.notes && (
                      <div className="text-sm text-gray-200/90 bg-white/5 border border-white/10 rounded-xl p-3">
                        <FileText className="inline w-4 h-4 mr-2" />
                        {task.notes}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}

          {isLoading && <div className="col-span-full text-center text-white/70">Loading…</div>}
          {!isLoading && filtered.length === 0 && <div className="col-span-full text-center text-white/70">No tasks match your filters.</div>}
        </div>
      </div>
    </div>
  )
}
