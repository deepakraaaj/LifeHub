"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Plus,
  BookOpen,
  Video,
  FileText,
  Link,
  Search,
  Edit,
  Trash2,
  Star,
  ExternalLink,
  Tag,
  Folder,
  FolderPlus,
  Users,
  ArrowLeft,
} from "lucide-react"
import { useRouter } from "next/navigation"

interface Resource {
  id: string
  title: string
  description: string
  url: string
  type: "article" | "video" | "book" | "course" | "tool" | "website"
  category: "programming" | "design" | "business" | "personal" | "health" | "education" | "other"
  tags: string[]
  rating: number
  notes: string
  dateAdded: string
  groupId?: string
}

interface ResourceGroup {
  id: string
  name: string
  description: string
  color: string
  resourceCount: number
}

const typeIcons = {
  article: FileText,
  video: Video,
  book: BookOpen,
  course: BookOpen,
  tool: Link,
  website: Link,
}

const typeColors = {
  article: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  video: "bg-red-500/20 text-red-400 border-red-500/30",
  book: "bg-green-500/20 text-green-400 border-green-500/30",
  course: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  tool: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  website: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
}

const groupColors = [
  { name: "Blue", value: "bg-blue-500", light: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  { name: "Green", value: "bg-green-500", light: "bg-green-500/20 text-green-400 border-green-500/30" },
  { name: "Purple", value: "bg-purple-500", light: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  { name: "Red", value: "bg-red-500", light: "bg-red-500/20 text-red-400 border-red-500/30" },
  { name: "Orange", value: "bg-orange-500", light: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  { name: "Pink", value: "bg-pink-500", light: "bg-pink-500/20 text-pink-400 border-pink-500/30" },
]

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([])
  const [groups, setGroups] = useState<ResourceGroup[]>([])
  const [filteredResources, setFilteredResources] = useState<Resource[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedType, setSelectedType] = useState<string>("all")
  const [selectedGroup, setSelectedGroup] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false)
  const [editingResource, setEditingResource] = useState<Resource | null>(null)
  const [editingGroup, setEditingGroup] = useState<ResourceGroup | null>(null)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  // Form states
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    url: "",
    type: "article" as Resource["type"],
    category: "programming" as Resource["category"],
    tags: "",
    rating: 5,
    notes: "",
    groupId: "",
  })

  const [groupFormData, setGroupFormData] = useState({
    name: "",
    description: "",
    color: "bg-blue-500",
  })

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadUserData(parsedUser.id)
  }, [router])

  const loadUserData = (userId: string) => {
    // Load resources
    const savedResources = localStorage.getItem(`lifehub_resources_${userId}`)
    if (savedResources) {
      setResources(JSON.parse(savedResources))
    }

    // Load groups
    const savedGroups = localStorage.getItem(`lifehub_resource_groups_${userId}`)
    if (savedGroups) {
      setGroups(JSON.parse(savedGroups))
    }
  }

  // Update filtered resources when filters change
  useEffect(() => {
    let filtered = resources

    if (searchTerm) {
      filtered = filtered.filter(
        (resource) =>
          resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          resource.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          resource.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter((resource) => resource.category === selectedCategory)
    }

    if (selectedType !== "all") {
      filtered = filtered.filter((resource) => resource.type === selectedType)
    }

    if (selectedGroup !== "all") {
      filtered = filtered.filter((resource) => resource.groupId === selectedGroup)
    }

    setFilteredResources(filtered)
  }, [resources, searchTerm, selectedCategory, selectedType, selectedGroup])

  // Update group resource counts
  useEffect(() => {
    const updatedGroups = groups.map((group) => ({
      ...group,
      resourceCount: resources.filter((resource) => resource.groupId === group.id).length,
    }))
    setGroups(updatedGroups)
  }, [resources])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const resourceData: Resource = {
      id: editingResource?.id || crypto.randomUUID(),
      title: formData.title,
      description: formData.description,
      url: formData.url,
      type: formData.type,
      category: formData.category,
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      rating: formData.rating,
      notes: formData.notes,
      groupId: formData.groupId || undefined,
      dateAdded: editingResource?.dateAdded || new Date().toISOString(),
    }

    let updatedResources
    if (editingResource) {
      updatedResources = resources.map((resource) => (resource.id === editingResource.id ? resourceData : resource))
    } else {
      updatedResources = [...resources, resourceData]
    }

    setResources(updatedResources)
    localStorage.setItem(`lifehub_resources_${user.id}`, JSON.stringify(updatedResources))

    // Reset form
    setFormData({
      title: "",
      description: "",
      url: "",
      type: "article",
      category: "programming",
      tags: "",
      rating: 5,
      notes: "",
      groupId: "",
    })
    setEditingResource(null)
    setIsAddDialogOpen(false)
  }

  const handleGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const groupData: ResourceGroup = {
      id: editingGroup?.id || crypto.randomUUID(),
      name: groupFormData.name,
      description: groupFormData.description,
      color: groupFormData.color,
      resourceCount: editingGroup?.resourceCount || 0,
    }

    let updatedGroups
    if (editingGroup) {
      updatedGroups = groups.map((group) => (group.id === editingGroup.id ? groupData : group))
    } else {
      updatedGroups = [...groups, groupData]
    }

    setGroups(updatedGroups)
    localStorage.setItem(`lifehub_resource_groups_${user.id}`, JSON.stringify(updatedGroups))

    // Reset form
    setGroupFormData({
      name: "",
      description: "",
      color: "bg-blue-500",
    })
    setEditingGroup(null)
    setIsGroupDialogOpen(false)
  }

  const handleEdit = (resource: Resource) => {
    setEditingResource(resource)
    setFormData({
      title: resource.title,
      description: resource.description,
      url: resource.url,
      type: resource.type,
      category: resource.category,
      tags: resource.tags.join(", "),
      rating: resource.rating,
      notes: resource.notes,
      groupId: resource.groupId || "",
    })
    setIsAddDialogOpen(true)
  }

  const handleEditGroup = (group: ResourceGroup) => {
    setEditingGroup(group)
    setGroupFormData({
      name: group.name,
      description: group.description,
      color: group.color,
    })
    setIsGroupDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    const updatedResources = resources.filter((resource) => resource.id !== id)
    setResources(updatedResources)
    localStorage.setItem(`lifehub_resources_${user.id}`, JSON.stringify(updatedResources))
  }

  const handleDeleteGroup = (id: string) => {
    // Remove group from resources
    const updatedResources = resources.map((resource) => ({
      ...resource,
      groupId: resource.groupId === id ? undefined : resource.groupId,
    }))
    setResources(updatedResources)
    localStorage.setItem(`lifehub_resources_${user.id}`, JSON.stringify(updatedResources))

    // Remove group
    const updatedGroups = groups.filter((group) => group.id !== id)
    setGroups(updatedGroups)
    localStorage.setItem(`lifehub_resource_groups_${user.id}`, JSON.stringify(updatedGroups))
  }

  const getGroupColor = (groupId?: string) => {
    if (!groupId) return ""
    const group = groups.find((g) => g.id === groupId)
    if (!group) return ""
    const colorConfig = groupColors.find((c) => c.value === group.color)
    return colorConfig?.light || ""
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/dashboard")}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Learning Resources</h1>
                <p className="text-gray-400 text-sm">Curated resources for your learning journey</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <Tabs defaultValue="resources" className="space-y-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="resources" className="text-white data-[state=active]:bg-white/10">
              <BookOpen className="w-4 h-4 mr-2" />
              Resources
            </TabsTrigger>
            <TabsTrigger value="groups" className="text-white data-[state=active]:bg-white/10">
              <Folder className="w-4 h-4 mr-2" />
              Groups
            </TabsTrigger>
          </TabsList>

          <TabsContent value="resources" className="space-y-6">
            {/* Filters and Search */}
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="lg:col-span-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        placeholder="Search resources..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20 text-white">
                      <SelectItem value="all" className="text-white hover:bg-white/10">
                        All Categories
                      </SelectItem>
                      <SelectItem value="programming" className="text-white hover:bg-white/10">
                        Programming
                      </SelectItem>
                      <SelectItem value="design" className="text-white hover:bg-white/10">
                        Design
                      </SelectItem>
                      <SelectItem value="business" className="text-white hover:bg-white/10">
                        Business
                      </SelectItem>
                      <SelectItem value="personal" className="text-white hover:bg-white/10">
                        Personal
                      </SelectItem>
                      <SelectItem value="health" className="text-white hover:bg-white/10">
                        Health
                      </SelectItem>
                      <SelectItem value="education" className="text-white hover:bg-white/10">
                        Education
                      </SelectItem>
                      <SelectItem value="other" className="text-white hover:bg-white/10">
                        Other
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={selectedType} onValueChange={setSelectedType}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20 text-white">
                      <SelectItem value="all" className="text-white hover:bg-white/10">
                        All Types
                      </SelectItem>
                      <SelectItem value="article" className="text-white hover:bg-white/10">
                        Article
                      </SelectItem>
                      <SelectItem value="video" className="text-white hover:bg-white/10">
                        Video
                      </SelectItem>
                      <SelectItem value="book" className="text-white hover:bg-white/10">
                        Book
                      </SelectItem>
                      <SelectItem value="course" className="text-white hover:bg-white/10">
                        Course
                      </SelectItem>
                      <SelectItem value="tool" className="text-white hover:bg-white/10">
                        Tool
                      </SelectItem>
                      <SelectItem value="website" className="text-white hover:bg-white/10">
                        Website
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Group" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20 text-white">
                      <SelectItem value="all" className="text-white hover:bg-white/10">
                        All Groups
                      </SelectItem>
                      {groups.map((group) => (
                        <SelectItem key={group.id} value={group.id} className="text-white hover:bg-white/10">
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Add Resource Button */}
            <div className="flex justify-between items-center">
              <p className="text-gray-400">
                {filteredResources.length} resource{filteredResources.length !== 1 ? "s" : ""} found
              </p>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Resource
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-800 border-white/20 text-white max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>{editingResource ? "Edit Resource" : "Add New Resource"}</DialogTitle>
                    <DialogDescription className="text-gray-400">
                      {editingResource
                        ? "Update the resource details"
                        : "Add a new learning resource to your collection"}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input
                          id="title"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="bg-white/5 border-white/20 text-white"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="url">URL</Label>
                        <Input
                          id="url"
                          type="url"
                          value={formData.url}
                          onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                          className="bg-white/5 border-white/20 text-white"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="bg-white/5 border-white/20 text-white"
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="type">Type</Label>
                        <Select
                          value={formData.type}
                          onValueChange={(value) => setFormData({ ...formData, type: value as Resource["type"] })}
                        >
                          <SelectTrigger className="bg-white/5 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-800 border-white/20 text-white">
                            <SelectItem value="article" className="text-white hover:bg-white/10">
                              Article
                            </SelectItem>
                            <SelectItem value="video" className="text-white hover:bg-white/10">
                              Video
                            </SelectItem>
                            <SelectItem value="book" className="text-white hover:bg-white/10">
                              Book
                            </SelectItem>
                            <SelectItem value="course" className="text-white hover:bg-white/10">
                              Course
                            </SelectItem>
                            <SelectItem value="tool" className="text-white hover:bg-white/10">
                              Tool
                            </SelectItem>
                            <SelectItem value="website" className="text-white hover:bg-white/10">
                              Website
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Select
                          value={formData.category}
                          onValueChange={(value) =>
                            setFormData({ ...formData, category: value as Resource["category"] })
                          }
                        >
                          <SelectTrigger className="bg-white/5 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-800 border-white/20 text-white">
                            <SelectItem value="programming" className="text-white hover:bg-white/10">
                              Programming
                            </SelectItem>
                            <SelectItem value="design" className="text-white hover:bg-white/10">
                              Design
                            </SelectItem>
                            <SelectItem value="business" className="text-white hover:bg-white/10">
                              Business
                            </SelectItem>
                            <SelectItem value="personal" className="text-white hover:bg-white/10">
                              Personal
                            </SelectItem>
                            <SelectItem value="health" className="text-white hover:bg-white/10">
                              Health
                            </SelectItem>
                            <SelectItem value="education" className="text-white hover:bg-white/10">
                              Education
                            </SelectItem>
                            <SelectItem value="other" className="text-white hover:bg-white/10">
                              Other
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="group">Group</Label>
                        <Select
                          value={formData.groupId}
                          onValueChange={(value) => setFormData({ ...formData, groupId: value })}
                        >
                          <SelectTrigger className="bg-white/5 border-white/20 text-white">
                            <SelectValue placeholder="Select group" />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-800 border-white/20 text-white">
                            <SelectItem value="" className="text-white hover:bg-white/10">
                              No Group
                            </SelectItem>
                            {groups.map((group) => (
                              <SelectItem key={group.id} value={group.id} className="text-white hover:bg-white/10">
                                {group.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="tags">Tags (comma-separated)</Label>
                        <Input
                          id="tags"
                          value={formData.tags}
                          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                          className="bg-white/5 border-white/20 text-white"
                          placeholder="react, javascript, tutorial"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="rating">Rating</Label>
                        <Select
                          value={formData.rating.toString()}
                          onValueChange={(value) => setFormData({ ...formData, rating: Number.parseInt(value) })}
                        >
                          <SelectTrigger className="bg-white/5 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-800 border-white/20 text-white">
                            <SelectItem value="5" className="text-white hover:bg-white/10">
                              5 Stars
                            </SelectItem>
                            <SelectItem value="4" className="text-white hover:bg-white/10">
                              4 Stars
                            </SelectItem>
                            <SelectItem value="3" className="text-white hover:bg-white/10">
                              3 Stars
                            </SelectItem>
                            <SelectItem value="2" className="text-white hover:bg-white/10">
                              2 Stars
                            </SelectItem>
                            <SelectItem value="1" className="text-white hover:bg-white/10">
                              1 Star
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="bg-white/5 border-white/20 text-white"
                        rows={3}
                        placeholder="Personal notes about this resource..."
                      />
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsAddDialogOpen(false)
                          setEditingResource(null)
                          setFormData({
                            title: "",
                            description: "",
                            url: "",
                            type: "article",
                            category: "programming",
                            tags: "",
                            rating: 5,
                            notes: "",
                            groupId: "",
                          })
                        }}
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                      >
                        {editingResource ? "Update" : "Add"} Resource
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Resources Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResources.map((resource) => {
                const IconComponent = typeIcons[resource.type]
                return (
                  <Card
                    key={resource.id}
                    className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-colors"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-2">
                          <IconComponent className="w-5 h-5 text-purple-400" />
                          <Badge className={typeColors[resource.type]}>{resource.type}</Badge>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(resource)}
                            className="h-8 w-8 p-0 text-gray-400 hover:text-white"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(resource.id)}
                            className="h-8 w-8 p-0 text-gray-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <CardTitle className="text-white text-lg">{resource.title}</CardTitle>
                      <CardDescription className="text-gray-400">{resource.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {resource.groupId && (
                        <Badge className={getGroupColor(resource.groupId)}>
                          <Folder className="w-3 h-3 mr-1" />
                          {groups.find((g) => g.id === resource.groupId)?.name}
                        </Badge>
                      )}

                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${i < resource.rating ? "text-yellow-400 fill-current" : "text-gray-600"}`}
                            />
                          ))}
                        </div>
                        <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">{resource.category}</Badge>
                      </div>

                      {resource.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {resource.tags.map((tag, index) => (
                            <Badge key={index} variant="outline" className="text-xs border-white/20 text-gray-400">
                              <Tag className="w-3 h-3 mr-1" />
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {resource.notes && (
                        <div className="bg-white/5 rounded-lg p-3">
                          <p className="text-sm text-gray-300">{resource.notes}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs text-gray-500">
                          Added {new Date(resource.dateAdded).toLocaleDateString()}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(resource.url, "_blank")}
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

            {filteredResources.length === 0 && (
              <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardContent className="text-center py-12">
                  <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">No resources found</h3>
                  <p className="text-gray-400 mb-4">
                    {searchTerm || selectedCategory !== "all" || selectedType !== "all" || selectedGroup !== "all"
                      ? "Try adjusting your filters or search terms"
                      : "Start building your resource collection"}
                  </p>
                  <Button
                    onClick={() => setIsAddDialogOpen(true)}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Resource
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="groups" className="space-y-6">
            {/* Add Group Button */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-white">Resource Groups</h2>
                <p className="text-gray-400">Organize your resources into groups</p>
              </div>
              <Dialog open={isGroupDialogOpen} onOpenChange={setIsGroupDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
                    <FolderPlus className="w-4 h-4 mr-2" />
                    Create Group
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-800 border-white/20 text-white">
                  <DialogHeader>
                    <DialogTitle>{editingGroup ? "Edit Group" : "Create New Group"}</DialogTitle>
                    <DialogDescription className="text-gray-400">
                      {editingGroup ? "Update the group details" : "Create a new group to organize your resources"}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleGroupSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="group-name">Group Name</Label>
                      <Input
                        id="group-name"
                        value={groupFormData.name}
                        onChange={(e) => setGroupFormData({ ...groupFormData, name: e.target.value })}
                        className="bg-white/5 border-white/20 text-white"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="group-description">Description</Label>
                      <Textarea
                        id="group-description"
                        value={groupFormData.description}
                        onChange={(e) => setGroupFormData({ ...groupFormData, description: e.target.value })}
                        className="bg-white/5 border-white/20 text-white"
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Color</Label>
                      <div className="flex flex-wrap gap-2">
                        {groupColors.map((color) => (
                          <button
                            key={color.value}
                            type="button"
                            onClick={() => setGroupFormData({ ...groupFormData, color: color.value })}
                            className={`w-8 h-8 rounded-full ${color.value} ${
                              groupFormData.color === color.value
                                ? "ring-2 ring-white ring-offset-2 ring-offset-slate-800"
                                : ""
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsGroupDialogOpen(false)
                          setEditingGroup(null)
                          setGroupFormData({
                            name: "",
                            description: "",
                            color: "bg-blue-500",
                          })
                        }}
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                      >
                        {editingGroup ? "Update" : "Create"} Group
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Groups Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {groups.map((group) => {
                const colorConfig = groupColors.find((c) => c.value === group.color)
                return (
                  <Card
                    key={group.id}
                    className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-colors"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-4 h-4 rounded-full ${group.color}`} />
                          <div>
                            <CardTitle className="text-white text-lg">{group.name}</CardTitle>
                            <CardDescription className="text-gray-400">{group.description}</CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditGroup(group)}
                            className="h-8 w-8 p-0 text-gray-400 hover:text-white"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteGroup(group.id)}
                            className="h-8 w-8 p-0 text-gray-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-400">
                            {group.resourceCount} resource{group.resourceCount !== 1 ? "s" : ""}
                          </span>
                        </div>
                        <Badge className={colorConfig?.light || "bg-gray-500/20 text-gray-400 border-gray-500/30"}>
                          {colorConfig?.name || "Custom"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {groups.length === 0 && (
              <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardContent className="text-center py-12">
                  <Folder className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">No groups created</h3>
                  <p className="text-gray-400 mb-4">Create groups to organize your resources better</p>
                  <Button
                    onClick={() => setIsGroupDialogOpen(true)}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  >
                    <FolderPlus className="w-4 h-4 mr-2" />
                    Create Your First Group
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
