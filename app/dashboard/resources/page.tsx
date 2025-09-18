"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import {
  ArrowLeft,
  Plus,
  Search,
  Edit,
  Trash2,
  ExternalLink,
  Tag,
  FileText,
  Video,
  BookOpen,
  Link as LinkIcon,
  Star,
  Filter,
  X,
} from "lucide-react"

// ──────────────────────────────────────────────────────────────────────────────
// Supabase client
// ──────────────────────────────────────────────────────────────────────────────
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
const supabase =
  SUPABASE_URL &&
  SUPABASE_KEY &&
  !/your-project\.supabase\.co/i.test(SUPABASE_URL)
    ? createClient(SUPABASE_URL, SUPABASE_KEY)
    : null

// ──────────────────────────────────────────────────────────────────────────────
// Types & helpers
// ──────────────────────────────────────────────────────────────────────────────
type ResourceType = "article" | "video" | "book" | "course" | "tool" | "website"
type ResourceCategory =
  | "programming"
  | "design"
  | "business"
  | "personal"
  | "health"
  | "education"
  | "other"

interface Resource {
  id: string
  user_id: string | null
  title: string
  description: string
  url: string
  type: ResourceType
  category: ResourceCategory
  tags: string[]
  rating: number
  notes: string
  created_at: string
}

interface DbResource {
  id?: string
  user_id: string | null
  title: string
  description: string | null
  url: string
  type: ResourceType
  category: ResourceCategory
  tags: string[] | null
  rating: number | null
  notes: string | null
  created_at?: string
}

const TYPES: ResourceType[] = ["article", "video", "book", "course", "tool", "website"]
const CATEGORIES: ResourceCategory[] = [
  "programming",
  "design",
  "business",
  "personal",
  "health",
  "education",
  "other",
]

const ICONS: Record<ResourceType, any> = {
  article: FileText,
  video: Video,
  book: BookOpen,
  course: BookOpen,
  tool: LinkIcon,
  website: LinkIcon,
}

const TYPE_BADGE: Record<ResourceType, string> = {
  article: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  video: "bg-red-500/20 text-red-400 border-red-500/30",
  book: "bg-green-500/20 text-green-400 border-green-500/30",
  course: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  tool: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  website: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
}

const toNull = <T extends string | number | undefined | null>(v: T) =>
  v === "" || v === undefined ? null : (v as any)

const clampRating = (n: number) => Math.min(5, Math.max(1, Math.round(n || 5)))

const makeDbPayload = (userId: string | null, f: FormState): DbResource => ({
  user_id: userId,
  title: f.title.trim(),
  description: toNull(f.description?.trim()),
  url: f.url.trim(),
  type: f.type,
  category: f.category,
  tags: f.tags.length ? f.tags : [],
  rating: clampRating(f.rating),
  notes: toNull(f.notes?.trim()),
})

const fromDbRow = (row: any): Resource => ({
  id: row.id,
  user_id: row.user_id,
  title: row.title,
  description: row.description ?? "",
  url: row.url,
  type: row.type,
  category: row.category,
  tags: Array.isArray(row.tags) ? row.tags : [],
  rating: row.rating ?? 5,
  notes: row.notes ?? "",
  created_at: row.created_at ?? new Date().toISOString(),
})

// ──────────────────────────────────────────────────────────────────────────────
// Inline banner/toast
// ──────────────────────────────────────────────────────────────────────────────
function useBanner() {
  const [banner, setBanner] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const show = (type: "success" | "error", message: string, ms = 2200) => {
    setBanner({ type, message })
    window.setTimeout(() => setBanner(null), ms)
  }
  return { banner, show }
}

// ──────────────────────────────────────────────────────────────────────────────
// Component
// ──────────────────────────────────────────────────────────────────────────────
type FormState = {
  title: string
  description: string
  url: string
  type: ResourceType
  category: ResourceCategory
  rating: number
  notes: string
  tags: string[]
}

const initialForm: FormState = {
  title: "",
  description: "",
  url: "",
  type: "article",
  category: "programming",
  rating: 5,
  notes: "",
  tags: [],
}

export default function ResourcesPage() {
  const router = useRouter()
  const { banner, show } = useBanner()

  const [user, setUser] = useState<{ id: string } | null>(null)
  const [resources, setResources] = useState<Resource[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // UI control
  const [showAddForm, setShowAddForm] = useState(false)
  const [editing, setEditing] = useState<Resource | null>(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [filterCategory, setFilterCategory] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("created")

  // Form
  const [form, setForm] = useState<FormState>({ ...initialForm })
  const [newTag, setNewTag] = useState("")

  useEffect(() => {
    if (!supabase) {
      console.error("Supabase is not configured.")
      return
    }
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsed = JSON.parse(userData)
    setUser(parsed)
    loadResources(parsed.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadResources = async (userId: string) => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase!
        .from("resources")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
      if (error) throw error
      setResources((data ?? []).map(fromDbRow))
    } catch (err: any) {
      console.error("Error loading resources:", err?.message || err)
      show("error", "Failed to load resources")
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setForm({ ...initialForm })
    setNewTag("")
    setShowAddForm(false)
    setEditing(null)
  }

  const editResource = (r: Resource) => {
    setEditing(r)
    setForm({
      title: r.title,
      description: r.description,
      url: r.url,
      type: r.type,
      category: r.category,
      rating: clampRating(r.rating),
      notes: r.notes,
      tags: r.tags ?? [],
    })
    setShowAddForm(true)
  }

  const addTag = () => {
    const t = newTag.trim()
    if (!t || form.tags.includes(t)) return
    setForm((f) => ({ ...f, tags: [...f.tags, t] }))
    setNewTag("")
  }
  const removeTag = (t: string) => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))

  const addOrUpdate = async () => {
    if (!user || !form.title.trim() || !form.url.trim()) return
    try {
      const payload = makeDbPayload(user.id, form)

      if (editing) {
        const { error } = await supabase!
          .from("resources")
          .update(payload)
          .eq("id", editing.id)
          .eq("user_id", user.id)
        if (error) throw error

        // Update UI (no extra fetch needed)
        const updated: Resource = {
          ...editing,
          ...form,
          rating: clampRating(form.rating),
          description: form.description,
          notes: form.notes,
          tags: form.tags,
        }
        setResources((list) => list.map((r) => (r.id === editing.id ? updated : r)))
        show("success", "Resource updated")
      } else {
        const { data, error } = await supabase!
          .from("resources")
          .insert([payload])
          .select()
          .single()
        if (error) throw error

        const inserted = fromDbRow(data)
        setResources((list) => [inserted, ...list])
        show("success", "Resource added")
      }
      resetForm()
    } catch (err: any) {
      console.error("Save failed:", err?.message || err)
      show("error", "Save failed")
    }
  }

  const deleteResource = async (id: string) => {
    if (!user) return
    try {
      const { error } = await supabase!.from("resources").delete().eq("id", id).eq("user_id", user.id)
      if (error) throw error
      setResources((list) => list.filter((r) => r.id !== id))
      show("success", "Resource deleted")
    } catch (err: any) {
      console.error("Delete failed:", err?.message || err)
      show("error", "Delete failed")
    }
  }

  const filteredResources = useMemo(() => {
    let list = resources
    // search
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase()
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q)),
      )
    }
    // filters
    if (filterType !== "all") list = list.filter((r) => r.type === filterType)
    if (filterCategory !== "all") list = list.filter((r) => r.category === filterCategory)

    // sort
    if (sortBy === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title))
    else if (sortBy === "created") list = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))

    return list
  }, [resources, searchTerm, filterType, filterCategory, sortBy])

  const total = resources.length
  const articles = resources.filter((r) => r.type === "article").length
  const videos = resources.filter((r) => r.type === "video").length

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Banner */}
      {banner && (
        <div
          className={`fixed top-4 right-4 z-[60] rounded-lg px-4 py-2 border ${
            banner.type === "success"
              ? "bg-green-500/10 border-green-500/30 text-green-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          {banner.message}
        </div>
      )}

      {/* Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Learning Resources</h1>
                <p className="text-gray-400 text-sm">Save links, notes and keep them organized</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center space-x-2">
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                <FileText className="w-4 h-4 mr-1" />
                {total} total
              </Badge>
              <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                <Video className="w-4 h-4 mr-1" />
                {videos} videos
              </Badge>
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                <FileText className="w-4 h-4 mr-1" />
                {articles} articles
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Filters + Add */}
        <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search resources..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="all" className="text-white hover:bg-white/10">
                      All Types
                    </SelectItem>
                    {TYPES.map((t) => (
                      <SelectItem key={t} value={t} className="text-white hover:bg-white/10">
                        {t[0].toUpperCase() + t.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-44 bg-white/5 border-white/20 text-white">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="all" className="text-white hover:bg-white/10">
                      All Categories
                    </SelectItem>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="text-white hover:bg-white/10">
                        {c[0].toUpperCase() + c.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    <SelectItem value="created" className="text-white hover:bg-white/10">
                      Newest First
                    </SelectItem>
                    <SelectItem value="title" className="text-white hover:bg-white/10">
                      Title A–Z
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Resource
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Add/Edit Form (inline like Notes) */}
        {showAddForm && (
          <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>{editing ? "Edit Resource" : "Add New Resource"}</span>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Title *</Label>
                  <Input
                    placeholder="e.g., React Docs — Hooks"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">URL *</Label>
                  <Input
                    placeholder="https://…"
                    type="url"
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Description</Label>
                <Textarea
                  rows={3}
                  placeholder="What is this about?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Type</Label>
                  <Select value={form.type} onValueChange={(v: ResourceType) => setForm({ ...form, type: v })}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {TYPES.map((t) => (
                        <SelectItem key={t} value={t} className="text-white hover:bg-white/10">
                          {t[0].toUpperCase() + t.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-white">Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(v: ResourceCategory) => setForm({ ...form, category: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c} className="text-white hover:bg-white/10">
                          {c[0].toUpperCase() + c.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-white">Rating</Label>
                  <Select
                    value={String(form.rating)}
                    onValueChange={(v) => setForm({ ...form, rating: clampRating(Number(v)) })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <SelectItem key={n} value={String(n)} className="text-white hover:bg-white/10">
                          {n} Star{n > 1 ? "s" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label className="text-white">Tags</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.tags.map((t) => (
                    <Badge key={t} className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                      {t}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTag(t)}
                        className="ml-1 p-0 h-auto text-blue-400 hover:text-blue-300"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a tag"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addTag()
                      }
                    }}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                  <Button type="button" onClick={addTag} className="bg-white/10 hover:bg-white/20 text-white">
                    <Tag className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white">Notes</Label>
                <Textarea
                  rows={3}
                  placeholder="Personal notes, key takeaways…"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <div className="flex gap-4">
                <Button
                  onClick={addOrUpdate}
                  disabled={!form.title.trim() || !form.url.trim()}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  {editing ? "Update Resource" : "Save Resource"}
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

        {/* Resource Grid */}
        <div className="space-y-6">
          {filteredResources.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-12 text-center">
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No resources found</h3>
                <p className="text-gray-400 mb-4">
                  {searchTerm || filterType !== "all" || filterCategory !== "all"
                    ? "Try adjusting your search or filters."
                    : "Start by adding your first resource!"}
                </p>
                <Button
                  onClick={() => setShowAddForm(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Resource
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResources.map((r) => {
                const Icon = ICONS[r.type]
                return (
                  <Card
                    key={r.id}
                    className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300"
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Icon className="w-5 h-5 text-purple-400" />
                          <Badge className={TYPE_BADGE[r.type]}>{r.type}</Badge>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => editResource(r)}
                            className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 p-1"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteResource(r.id)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <h3 className="text-lg font-semibold text-white mb-1">{r.title}</h3>

                      {r.description && <p className="text-sm text-gray-300 mb-3 line-clamp-3">{r.description}</p>}

                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${i < clampRating(r.rating) ? "text-yellow-400 fill-current" : "text-gray-600"}`}
                            />
                          ))}
                        </div>
                        <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">
                          {r.category}
                        </Badge>
                      </div>

                      {r.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {r.tags.map((t, i) => (
                            <Badge key={`${t}-${i}`} variant="outline" className="text-xs border-white/20 text-gray-400">
                              <Tag className="w-3 h-3 mr-1" />
                              {t}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {r.notes && (
                        <div className="bg-white/5 rounded-lg p-3 mb-3">
                          <p className="text-sm text-gray-300">{r.notes}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Added {new Date(r.created_at).toLocaleDateString()}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(r.url, "_blank")}
                          className="border-white/20 text-white hover:bg-white/10"
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Open
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
