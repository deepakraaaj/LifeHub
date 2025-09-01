"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { X, Heart } from "lucide-react"

interface GratitudeModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (entry: {
    title: string
    description: string
    category: string
    mood: string
    date: string
  }) => void
}

const categories = ["Personal", "Family", "Friends", "Health", "Work", "Nature", "Achievements", "Experiences"]

const moods = [
  { value: "grateful", label: "Grateful 🙏", color: "text-purple-600" },
  { value: "happy", label: "Happy 😊", color: "text-yellow-600" },
  { value: "peaceful", label: "Peaceful 😌", color: "text-blue-600" },
  { value: "excited", label: "Excited 🤩", color: "text-orange-600" },
  { value: "content", label: "Content 😌", color: "text-green-600" },
  { value: "blessed", label: "Blessed 🙌", color: "text-pink-600" },
]

export function GratitudeModal({ isOpen, onClose, onSave }: GratitudeModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    mood: "",
    date: new Date().toISOString().split("T")[0],
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) return

    onSave(formData)
    setFormData({
      title: "",
      description: "",
      category: "",
      mood: "",
      date: new Date().toISOString().split("T")[0],
    })
    onClose()
  }

  if (!isOpen) return null

  return (
    <Card className="bg-white/95 backdrop-blur-md border border-white/20">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2 text-gray-900">
            <Heart className="w-5 h-5 text-pink-500" />
            <span>Add Gratitude Entry</span>
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-gray-700">
              What are you grateful for? *
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="I'm grateful for..."
              className="border-gray-200 focus:border-pink-400"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-gray-700">
              Tell us more
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe why this means so much to you..."
              className="border-gray-200 focus:border-pink-400 min-h-20"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-gray-700">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger className="border-gray-200 focus:border-pink-400">
                  <SelectValue placeholder="Choose category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-gray-700">How do you feel?</Label>
              <Select value={formData.mood} onValueChange={(value) => setFormData({ ...formData, mood: value })}>
                <SelectTrigger className="border-gray-200 focus:border-pink-400">
                  <SelectValue placeholder="Your mood" />
                </SelectTrigger>
                <SelectContent>
                  {moods.map((mood) => (
                    <SelectItem key={mood.value} value={mood.value}>
                      <span className={mood.color}>{mood.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date" className="text-gray-700">
              Date
            </Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="border-gray-200 focus:border-pink-400"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <Button
              type="submit"
              className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
            >
              Save Gratitude
            </Button>
            <Button type="button" variant="outline" onClick={onClose} className="border-gray-200 bg-transparent">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
