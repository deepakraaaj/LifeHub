"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Trash2, Heart, Calendar, Filter, Sparkles } from "lucide-react"

interface GratitudeEntry {
  id: string
  title: string
  description: string
  category: string
  mood: string
  date: string
  createdAt: string
}

interface GratitudeListProps {
  entries: GratitudeEntry[]
  onDelete: (id: string) => void
}

const moodEmojis = {
  grateful: "🙏",
  happy: "😊",
  peaceful: "😌",
  excited: "🤩",
  content: "😌",
  blessed: "🙌",
}

const categoryColors = {
  Personal: "bg-purple-100 text-purple-800",
  Family: "bg-pink-100 text-pink-800",
  Friends: "bg-blue-100 text-blue-800",
  Health: "bg-green-100 text-green-800",
  Work: "bg-orange-100 text-orange-800",
  Nature: "bg-emerald-100 text-emerald-800",
  Achievements: "bg-yellow-100 text-yellow-800",
  Experiences: "bg-indigo-100 text-indigo-800",
}

export function GratitudeList({ entries, onDelete }: GratitudeListProps) {
  const [categoryFilter, setCategoryFilter] = useState("all")

  const filteredEntries = entries.filter((entry) => categoryFilter === "all" || entry.category === categoryFilter)

  const categories = Array.from(new Set(entries.map((entry) => entry.category))).filter(Boolean)

  const thisWeekEntries = entries.filter((entry) => {
    const entryDate = new Date(entry.date)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return entryDate >= weekAgo
  }).length

  if (entries.length === 0) {
    return (
      <Card className="text-center py-12 bg-gradient-to-br from-pink-50 to-purple-50 border-pink-200">
        <CardContent>
          <Heart className="w-16 h-16 mx-auto text-pink-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Start Your Gratitude Journey</h3>
          <p className="text-gray-600 mb-4">Take a moment each day to reflect on what you're grateful for.</p>
          <div className="text-sm text-gray-500">
            <Sparkles className="w-4 h-4 inline mr-1" />
            Research shows gratitude improves mental health and life satisfaction
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-r from-pink-50 to-purple-50 border-pink-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-pink-600">{entries.length}</div>
            <div className="text-sm text-gray-600">Total Entries</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{thisWeekEntries}</div>
            <div className="text-sm text-gray-600">This Week</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{categories.length}</div>
            <div className="text-sm text-gray-600">Categories</div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center space-x-4">
        <Filter className="w-4 h-4 text-gray-500" />
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Entries */}
      <div className="space-y-4">
        {filteredEntries.map((entry) => (
          <Card key={entry.id} className="hover:shadow-md transition-shadow bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{entry.title}</h3>
                    {entry.mood && <span className="text-lg">{moodEmojis[entry.mood as keyof typeof moodEmojis]}</span>}
                  </div>

                  {entry.description && <p className="text-gray-700 mb-3 leading-relaxed">{entry.description}</p>}

                  <div className="flex items-center space-x-3 text-sm">
                    <div className="flex items-center space-x-1 text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(entry.date).toLocaleDateString()}</span>
                    </div>

                    {entry.category && (
                      <Badge
                        className={
                          categoryColors[entry.category as keyof typeof categoryColors] || "bg-gray-100 text-gray-800"
                        }
                      >
                        {entry.category}
                      </Badge>
                    )}
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(entry.id)}
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
