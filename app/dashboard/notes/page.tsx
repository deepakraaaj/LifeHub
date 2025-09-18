"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowLeft,
  FileText,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Star,
  Pin,
  Tag,
  Calendar,
  Clock,
  Save,
  X,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

// -----------------------------------------------------------------------------
// Supabase env + client
// -----------------------------------------------------------------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

// only create client if the URL is real (not the placeholder)
const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

// -----------------------------------------------------------------------------
// DB schema-aligned payload (matches your `public.notes` table exactly)
// -----------------------------------------------------------------------------
interface DbNotePayload {
  id?: string
  user_id: string | null
  title: string
  content: string
  category: string | null
  tags: string[] | null
  is_favorite: boolean
  created_at?: string
  updated_at?: string
}

// -----------------------------------------------------------------------------
// Rich UI type (includes UI-only fields stored locally)
// -----------------------------------------------------------------------------
interface Note {
  id: string
  user_id: string
  title: string
  content: string
  category: string
  tags: string[]
  // UI-only fields (NOT in DB):
  priority: "low" | "medium" | "high"
  status: "active" | "archived" | "pinned"
  color: string
  reminder_date?: string

  // In DB:
  is_favorite: boolean
  created_at: string
  updated_at: string
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
const toNull = (v: string | string[] | null | undefined) => (v === "" || v === undefined ? null : v)

const categories = [
  "Personal",
  "Work",
  "Study",
  "Ideas",
  "Recipes",
  "Travel Plans",
  "Shopping Lists",
  "Meeting Notes",
  "Book Notes",
  "Quotes",
  "Goals",
  "Health",
  "Finance",
  "Family",
  "Projects",
  "Others",
]

const colors = [
  "#8b5cf6",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#6366f1",
]

const initialForm = {
  title: "",
  content: "",
  category: "",
  tags: [] as string[],
  priority: "medium" as const, // UI-only
  color: "#8b5cf6" as const, // UI-only
  reminder_date: "", // UI-only
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)

  const [activeTab, setActiveTab] = useState("all") // all | pinned | favorites | archived
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [sortBy, setSortBy] = useState("updated") // updated | created | title

  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [formData, setFormData] = useState({ ...initialForm })
  const [newTag, setNewTag] = useState("")

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadNotes(parsedUser.id)
  }, [router])

  // ---------------------------------------------------------------------------
  // Load
  // ---------------------------------------------------------------------------
  const loadNotes = async (userId: string) => {
    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("notes")
            .select("*")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })

          if (error) throw error
          if (data) {
            const dbNotes: Note[] = data.map((row: any) => ({
              id: row.id,
              user_id: row.user_id,
              title: row.title,
              content: row.content,
              category: row.category ?? "",
              tags: Array.isArray(row.tags) ? row.tags : [],
              // UI-only defaults (will be overlaid by local copy if present)
              priority: "medium",
              status: "active",
              color: "#8b5cf6",
              reminder_date: undefined,
              is_favorite: !!row.is_favorite,
              created_at: row.created_at ?? new Date().toISOString(),
              updated_at: row.updated_at ?? new Date().toISOString(),
            }))
            const local = JSON.parse(localStorage.getItem(`lifehub_notes_${userId}`) || "[]") as Note[]
            const merged = dbNotes.map((n) => {
              const l = local.find((x) => x.id === n.id)
              return l ? { ...n, ...l, is_favorite: n.is_favorite } : n
            })
            setNotes(merged)
            return
          }
        } catch (err) {
          console.warn("Supabase loadNotes failed, using local storage", err)
        }
      }
      const localNotes = JSON.parse(localStorage.getItem(`lifehub_notes_${userId}`) || "[]") as Note[]
      setNotes(localNotes)
    } catch (e) {
      console.error("Error loading notes:", e)
    } finally {
      setIsLoading(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Form helpers
  // ---------------------------------------------------------------------------
  const resetForm = () => {
    setFormData({ ...initialForm })
    setNewTag("")
    setShowAddForm(false)
    setEditingNote(null)
  }

  const updateFormData = (field: keyof typeof initialForm, value: any) => setFormData((p) => ({ ...p, [field]: value }))

  const addTag = () => {
    const tag = newTag.trim()
    if (!tag || formData.tags.includes(tag)) return
    setFormData((p) => ({ ...p, tags: [...p.tags, tag] }))
    setNewTag("")
  }
  const removeTag = (tag: string) => setFormData((p) => ({ ...p, tags: p.tags.filter((t) => t !== tag) }))

  const makeDbPayload = (uid: string | null, base?: Partial<DbNotePayload>): DbNotePayload => ({
    user_id: uid,
    title: formData.title,
    content: formData.content,
    category: toNull(formData.category) as string | null,
    tags: (formData.tags ?? []).filter((t) => t.trim() !== ""),
    is_favorite: editingNote ? editingNote.is_favorite : false,
    ...(base ?? {}),
  })

  // ---------------------------------------------------------------------------
  // Create / Update / Delete
  // ---------------------------------------------------------------------------
  const saveNote = async () => {
    if (!formData.title.trim() || !formData.content.trim() || !user) return

    const nowIso = new Date().toISOString()

    if (editingNote) {
      // Update existing
      let updated: Note = {
        ...editingNote,
        title: formData.title,
        content: formData.content,
        category: formData.category,
        tags: formData.tags,
        priority: formData.priority,
        color: formData.color,
        reminder_date: formData.reminder_date || undefined,
        updated_at: nowIso,
      }

      try {
        if (supabase) {
          try {
            const dbUpdate: Partial<DbNotePayload> = {
              title: updated.title,
              content: updated.content,
              category: toNull(updated.category) as string | null,
              tags: updated.tags,
              is_favorite: updated.is_favorite,
              updated_at: nowIso,
            }
            const { data, error } = await supabase
              .from("notes")
              .update(dbUpdate)
              .eq("id", editingNote.id)
              .eq("user_id", user.id)
              .select()
              .single()
            if (error) throw error
            if (data) {
              // reflect authoritative DB timestamps/fields
              updated = {
                ...updated,
                id: data.id,
                user_id: data.user_id,
                is_favorite: !!data.is_favorite,
                created_at: data.created_at ?? updated.created_at,
                updated_at: data.updated_at ?? nowIso,
              }
            }
          } catch (err) {
            console.warn("Supabase updateNote failed, using local fallback", err)
          }
        }
        const next = notes.map((n) => (n.id === editingNote.id ? updated : n))
        setNotes(next)
        localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
        resetForm()
      } catch (e) {
        console.error("Error updating note:", e)
      }
    } else {
      // Create new
      let newNote: Note = {
        id: crypto.randomUUID(),
        user_id: user.id,
        title: formData.title,
        content: formData.content,
        category: formData.category,
        tags: formData.tags,
        priority: formData.priority,
        status: "active",
        color: formData.color,
        reminder_date: formData.reminder_date || undefined,
        is_favorite: false,
        created_at: nowIso,
        updated_at: nowIso,
      }

      try {
        if (supabase) {
          try {
            const payload = makeDbPayload(user.id, { created_at: nowIso, updated_at: nowIso })
            const { data, error } = await supabase.from("notes").insert([payload]).select().single()
            if (error) throw error
            if (data) {
              newNote = {
                ...newNote,
                id: data.id,
                user_id: data.user_id,
                is_favorite: !!data.is_favorite,
                created_at: data.created_at ?? nowIso,
                updated_at: data.updated_at ?? nowIso,
              }
            }
          } catch (err) {
            console.warn("Supabase addNote failed, storing locally", err)
          }
        }
        const next = [newNote, ...notes]
        setNotes(next)
        localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
        resetForm()
      } catch (e) {
        console.error("Error adding note:", e)
      }
    }
  }

  const deleteNote = async (noteId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("notes").delete().eq("id", noteId).eq("user_id", user.id)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase deleteNote failed, using local fallback", err)
        }
      }
      const next = notes.filter((n) => n.id !== noteId)
      setNotes(next)
      if (user) localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
    } catch (e) {
      console.error("Error deleting note:", e)
    }
  }

  // ---------------------------------------------------------------------------
  // Quick actions (favorite / pin / archive)
  // ---------------------------------------------------------------------------
  const toggleFavorite = async (noteId: string) => {
    const note = notes.find((n) => n.id === noteId)
    if (!note) return
    let updated: Note = { ...note, is_favorite: !note.is_favorite, updated_at: new Date().toISOString() }

    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("notes")
            .update({ is_favorite: updated.is_favorite, updated_at: updated.updated_at })
            .eq("id", noteId)
            .eq("user_id", user.id)
            .select()
            .single()
          if (error) throw error
          if (data) {
            updated = { ...updated, updated_at: data.updated_at ?? updated.updated_at }
          }
        } catch (err) {
          console.warn("Supabase toggleFavorite failed, using local fallback", err)
        }
      }
      const next = notes.map((n) => (n.id === noteId ? updated : n))
      setNotes(next)
      if (user) localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
    } catch (e) {
      console.error("Error toggling favorite:", e)
    }
  }

  const togglePin = (noteId: string) => {
    const note = notes.find((n) => n.id === noteId)
    if (!note) return
    const updated: Note = { ...note, status: note.status === "pinned" ? "active" : "pinned", updated_at: new Date().toISOString() }
    const next = notes.map((n) => (n.id === noteId ? updated : n))
    setNotes(next)
    if (user) localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
  }

  const archiveNote = (noteId: string) => {
    const note = notes.find((n) => n.id === noteId)
    if (!note) return
    const updated: Note = { ...note, status: "archived", updated_at: new Date().toISOString() }
    const next = notes.map((n) => (n.id === noteId ? updated : n))
    setNotes(next)
    if (user) localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
  }

  const unarchiveNote = (noteId: string) => {
    const note = notes.find((n) => n.id === noteId)
    if (!note) return
    const updated: Note = { ...note, status: "active", updated_at: new Date().toISOString() }
    const next = notes.map((n) => (n.id === noteId ? updated : n))
    setNotes(next)
    if (user) localStorage.setItem(`lifehub_notes_${user.id}`, JSON.stringify(next))
  }

  // ---------------------------------------------------------------------------
  // Derived UI state
  // ---------------------------------------------------------------------------
  const filteredNotes = notes
    .filter((note) => {
      const q = searchTerm.toLowerCase()
      const matchesSearch =
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q))

      const matchesCategory = filterCategory === "all" || note.category === filterCategory
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "pinned" && note.status === "pinned") ||
        (activeTab === "favorites" && note.is_favorite) ||
        (activeTab === "archived" && note.status === "archived")

      return matchesSearch && matchesCategory && matchesTab
    })
    .sort((a, b) => {
      if (sortBy === "created") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      if (sortBy === "updated") return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      if (sortBy === "title") return a.title.localeCompare(b.title)
      return 0
    })

  const usedCategories = Array.from(new Set(notes.map((n) => n.category).filter(Boolean)))

  const totalNotes = notes.length
  const favoritesCount = notes.filter((n) => n.is_favorite).length
  const today = new Date()
  const todayKey = today.toDateString()
  const updatedToday = notes.filter((n) => new Date(n.updated_at).toDateString() === todayKey).length
  const categoryCount = usedCategories.length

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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Notes</h1>
                <p className="text-gray-400 text-sm">Capture your thoughts and ideas</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                <FileText className="w-4 h-4 mr-1" />
                {totalNotes} notes
              </Badge>
              <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                <Star className="w-4 h-4 mr-1" />
                {favoritesCount} favorites
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Statistics (mirrors Tasks design, now more responsive) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <FileText className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{totalNotes}</div>
              <div className="text-gray-400 text-sm">Total Notes</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Star className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{favoritesCount}</div>
              <div className="text-gray-400 text-sm">Favorites</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Clock className="w-8 h-8 text-orange-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{updatedToday}</div>
              <div className="text-gray-400 text-sm">Updated Today</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Tag className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{categoryCount}</div>
              <div className="text-gray-400 text-sm">Categories</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters & Add Button */}
        <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <div className="flex flex-wrap gap-2 items-center w-full max-sm:flex-col">
                <div className="relative flex-1 min-w-[220px] w-full">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search notes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>

                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                    <Filter className="w-4 h-4 mr-2" />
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

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                    <Clock className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="updated" className="text-white hover:bg-white/10">
                      Last Updated
                    </SelectItem>
                    <SelectItem value="created" className="text-white hover:bg-white/10">
                      Date Created
                    </SelectItem>
                    <SelectItem value="title" className="text-white hover:bg-white/10">
                      Title A–Z
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="ml-auto max-sm:w-full">
                  <TabsList className="bg-white/5 border border-white/10 max-sm:grid max-sm:grid-cols-4 max-sm:w-full">
                    <TabsTrigger value="all" className="text-white data-[state=active]:bg-white/20">All</TabsTrigger>
                    <TabsTrigger value="pinned" className="text-white data-[state=active]:bg-white/20">Pinned</TabsTrigger>
                    <TabsTrigger value="favorites" className="text-white data-[state=active]:bg-white/20">Favorites</TabsTrigger>
                    <TabsTrigger value="archived" className="text-white data-[state=active]:bg-white/20">Archived</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <Button
                onClick={() => setShowAddForm(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 mr-2" /> Add Note
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add/Edit Note Form — inline Card */}
        {showAddForm && (
          <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>{editingNote ? "Edit Note" : "Add New Note"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Title *</Label>
                  <Input
                    placeholder="Enter note title..."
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
                <Label className="text-white">Content *</Label>
                <Textarea
                  placeholder="Write your note content here..."
                  value={formData.content}
                  onChange={(e) => updateFormData("content", e.target.value)}
                  className="min-h-32 bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Priority (local)</Label>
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
                <div className="space-y-2">
                  <Label className="text-white">Color (local)</Label>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => updateFormData("color", color)}
                        className={`w-8 h-8 rounded-full border-2 ${formData.color === color ? "border-white" : "border-gray-600"}`}
                        style={{ backgroundColor: color }}
                        aria-label={`Choose color ${color}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Reminder (local)</Label>
                  <Input
                    type="datetime-local"
                    value={formData.reminder_date}
                    onChange={(e) => updateFormData("reminder_date", e.target.value)}
                    className="bg-white/5 border-white/20 text-white"
                  />
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label className="text-white">Tags</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.tags.map((tag) => (
                    <Badge key={tag} className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                      {tag}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTag(tag)}
                        className="ml-1 p-0 h-auto text-purple-400 hover:text-purple-300"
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

              <div className="flex gap-4 max-sm:flex-col">
                <Button
                  onClick={saveNote}
                  disabled={!formData.title.trim() || !formData.content.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Save className="w-4 h-4 mr-2" /> {editingNote ? "Update Note" : "Save Note"}
                </Button>
                <Button onClick={resetForm} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notes Grid (Cards) */}
        <div className="space-y-6">
          {filteredNotes.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No notes found</h3>
                <p className="text-gray-400 mb-4">
                  {searchTerm || filterCategory !== "all" || activeTab !== "all"
                    ? "Try adjusting your search or filters."
                    : "Start capturing your thoughts by creating your first note."}
                </p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" /> Create Your First Note
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNotes.map((note) => (
                <Card
                  key={note.id}
                  className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300"
                  style={{ borderLeftColor: note.color, borderLeftWidth: "4px" }}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-lg font-semibold text-white line-clamp-1">{note.title}</h3>
                          {note.status === "pinned" && <Pin className="w-4 h-4 text-yellow-400" />}
                          {note.is_favorite && <Star className="w-4 h-4 text-yellow-400 fill-current" />}
                        </div>
                        <div className="flex items-center space-x-2 mb-3">
                          {note.category && (
                            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">{note.category}</Badge>
                          )}
                          <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">{note.priority}</Badge>
                        </div>
                        <p className="text-gray-300 text-sm mb-4 line-clamp-3">{note.content}</p>

                        {note.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-4">
                            {note.tags.map((tag, index) => (
                              <Badge key={index} className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs">
                                <Tag className="w-3 h-3 mr-1" />
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between text-xs text-gray-400">
                          <span className="flex items-center">
                            <Calendar className="w-3 h-3 mr-1" /> {new Date(note.updated_at).toLocaleDateString()}
                          </span>
                          {note.reminder_date && (
                            <span className="flex items-center text-yellow-400">
                              <Clock className="w-3 h-3 mr-1" /> Reminder set
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 ml-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleFavorite(note.id)}
                          className={`p-1 ${note.is_favorite ? "text-yellow-400" : "text-gray-400 hover:text-yellow-400"}`}
                          aria-label="Toggle favorite"
                        >
                          <Star className={`w-4 h-4 ${note.is_favorite ? "fill-current" : ""}`} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePin(note.id)}
                          className={`p-1 ${note.status === "pinned" ? "text-yellow-400" : "text-gray-400 hover:text-yellow-400"}`}
                          aria-label="Toggle pin"
                        >
                          <Pin className="w-4 h-4" />
                        </Button>
                        {note.status !== "archived" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => archiveNote(note.id)}
                            className="text-gray-400 hover:text-white p-1"
                          >
                            Archive
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => unarchiveNote(note.id)}
                            className="text-gray-400 hover:text-white p-1"
                          >
                            Unarchive
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingNote(note)
                            setFormData({
                              title: note.title,
                              content: note.content,
                              category: note.category,
                              tags: note.tags,
                              priority: note.priority,
                              color: note.color,
                              reminder_date: note.reminder_date || "",
                            })
                            setShowAddForm(true)
                          }}
                          className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 p-1"
                          aria-label="Edit note"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteNote(note.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-1"
                          aria-label="Delete note"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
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
