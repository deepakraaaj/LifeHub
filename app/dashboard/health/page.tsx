"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowLeft,
  Heart,
  Utensils,
  Zap,
  Droplets,
  Target,
  Apple,
  Coffee,
  Salad,
  Save,
  Trash2,
  Activity,
  Scale,
  Plus,
  X,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

interface HealthRecord {
  id: string
  user_id: string
  date: string
  type: "meal" | "exercise" | "water" | "weight" | "mood"
  title: string
  description?: string
  calories?: number
  sugar_grams?: number
  water_ml?: number
  weight_kg?: number
  exercise_minutes?: number
  mood_score?: number
  is_junk_food?: boolean
  meal_type?: "breakfast" | "lunch" | "dinner" | "snack"
  created_at: string
}

interface DietPlan {
  id: string
  name: string
  description: string
  daily_calories: number
  meals: {
    breakfast: string[]
    lunch: string[]
    dinner: string[]
    snacks: string[]
  }
}

export default function HealthPage() {
  const [records, setRecords] = useState<HealthRecord[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [activeTab, setActiveTab] = useState("overview")
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])

  // Form fields
  const [formData, setFormData] = useState({
    type: "meal" as "meal" | "exercise" | "water" | "weight" | "mood",
    title: "",
    description: "",
    calories: "",
    sugar_grams: "",
    water_ml: "",
    weight_kg: "",
    exercise_minutes: "",
    mood_score: "5",
    is_junk_food: false,
    meal_type: "breakfast" as "breakfast" | "lunch" | "dinner" | "snack",
  })

  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  // Diet plans
  const [dietPlans, setDietPlans] = useState<DietPlan[]>([
    {
      id: "south_indian_traditional",
      name: "Traditional South Indian",
      description: "Authentic South Indian meals with rice, sambar, and vegetables",
      daily_calories: 2000,
      meals: {
        breakfast: [
          "Idli with Sambar & Chutney",
          "Dosa with Potato Curry",
          "Upma with Coconut Chutney",
          "Poha with Curry Leaves",
        ],
        lunch: ["Rice with Sambar & Rasam", "Curd Rice with Pickle", "Vegetable Biryani", "Rice with Dal & Vegetables"],
        dinner: ["Chapati with Vegetable Curry", "Rice with Sambar", "Dosa with Chutney", "Vegetable Pulao"],
        snacks: ["Murukku", "Banana Chips", "Coconut Laddu", "Filter Coffee with Biscuits"],
      },
    },
    {
      id: "south_indian_healthy",
      name: "Healthy South Indian",
      description: "Nutritious South Indian diet with millets and balanced nutrition",
      daily_calories: 1800,
      meals: {
        breakfast: ["Ragi Dosa with Chutney", "Oats Upma", "Quinoa Idli", "Millet Porridge"],
        lunch: ["Brown Rice with Sambar", "Millet Rice with Dal", "Vegetable Salad with Sprouts", "Quinoa Biryani"],
        dinner: ["Ragi Roti with Curry", "Vegetable Soup", "Steamed Vegetables with Rice", "Millet Khichdi"],
        snacks: ["Roasted Groundnuts", "Fresh Coconut Water", "Steamed Sundal", "Herbal Tea"],
      },
    },
    {
      id: "south_indian_weight_loss",
      name: "South Indian Weight Loss",
      description: "Low-calorie South Indian meals for weight management",
      daily_calories: 1500,
      meals: {
        breakfast: ["Vegetable Poha", "Ragi Porridge", "Moong Dal Dosa", "Vegetable Upma"],
        lunch: ["Small portion Rice with Sambar", "Vegetable Salad", "Buttermilk", "Steamed Vegetables"],
        dinner: ["Ragi Roti with Dal", "Vegetable Soup", "Steamed Idli (2 pieces)", "Vegetable Curry"],
        snacks: ["Cucumber Slices", "Buttermilk", "Roasted Chana", "Green Tea"],
      },
    },
  ])

  const [showAddDietPlan, setShowAddDietPlan] = useState(false)
  const [newDietPlan, setNewDietPlan] = useState({
    name: "",
    description: "",
    daily_calories: 2000,
    breakfast: [""],
    lunch: [""],
    dinner: [""],
    snacks: [""],
  })

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadHealthRecords(parsedUser.id)
  }, [router])

  const loadHealthRecords = async (userId: string) => {
    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("health_records")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })

          if (error) throw error
          if (data) {
            setRecords(data)
            return
          }
        } catch (err) {
          console.warn("Supabase loadHealthRecords failed, using local storage")
        }
      }
      const localRecords = JSON.parse(localStorage.getItem(`lifehub_health_${userId}`) || "[]")
      setRecords(localRecords)
    } catch (error) {
      console.error("Error loading health records:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      type: "meal",
      title: "",
      description: "",
      calories: "",
      sugar_grams: "",
      water_ml: "",
      weight_kg: "",
      exercise_minutes: "",
      mood_score: "5",
      is_junk_food: false,
      meal_type: "breakfast",
    })
    setShowAddForm(false)
  }

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const addRecord = async () => {
    if (!formData.title.trim() || !user) return

    const newRecord: HealthRecord = {
      id: crypto.randomUUID(),
      user_id: user.id,
      date: selectedDate,
      type: formData.type,
      title: formData.title,
      description: formData.description,
      calories: formData.calories ? Number.parseInt(formData.calories) : undefined,
      sugar_grams: formData.sugar_grams ? Number.parseInt(formData.sugar_grams) : undefined,
      water_ml: formData.water_ml ? Number.parseInt(formData.water_ml) : undefined,
      weight_kg: formData.weight_kg ? Number.parseFloat(formData.weight_kg) : undefined,
      exercise_minutes: formData.exercise_minutes ? Number.parseInt(formData.exercise_minutes) : undefined,
      mood_score: formData.mood_score ? Number.parseInt(formData.mood_score) : undefined,
      is_junk_food: formData.is_junk_food,
      meal_type: formData.type === "meal" ? formData.meal_type : undefined,
      created_at: new Date().toISOString(),
    }

    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("health_records").insert([newRecord])
          if (error) throw error
        } catch (err) {
          console.warn("Supabase addRecord failed, storing locally")
          const updatedRecords = [newRecord, ...records]
          setRecords(updatedRecords)
          localStorage.setItem(`lifehub_health_${user.id}`, JSON.stringify(updatedRecords))
        }
      } else {
        const updatedRecords = [newRecord, ...records]
        setRecords(updatedRecords)
        localStorage.setItem(`lifehub_health_${user.id}`, JSON.stringify(updatedRecords))
      }

      setRecords([newRecord, ...records])
      resetForm()

      // Award points
      const pointsMap = { meal: 10, exercise: 15, water: 5, weight: 10, mood: 5 }
      const points = pointsMap[formData.type] || 10
      const updatedUser = { ...user, lifePoints: user.lifePoints + points }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
    } catch (error) {
      console.error("Error adding health record:", error)
    }
  }

  const deleteRecord = async (recordId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("health_records").delete().eq("id", recordId)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase deleteRecord failed, using local fallback")
        }
      } else {
        const updatedRecords = records.filter((r) => r.id !== recordId)
        localStorage.setItem(`lifehub_health_${user.id}`, JSON.stringify(updatedRecords))
      }

      setRecords(records.filter((r) => r.id !== recordId))
    } catch (error) {
      console.error("Error deleting health record:", error)
    }
  }

  const addDietPlan = () => {
    if (!newDietPlan.name.trim()) return

    const dietPlan: DietPlan = {
      id: crypto.randomUUID(),
      name: newDietPlan.name,
      description: newDietPlan.description,
      daily_calories: newDietPlan.daily_calories,
      meals: {
        breakfast: newDietPlan.breakfast.filter((item) => item.trim() !== ""),
        lunch: newDietPlan.lunch.filter((item) => item.trim() !== ""),
        dinner: newDietPlan.dinner.filter((item) => item.trim() !== ""),
        snacks: newDietPlan.snacks.filter((item) => item.trim() !== ""),
      },
    }

    const updatedPlans = [...dietPlans, dietPlan]
    setDietPlans(updatedPlans)
    localStorage.setItem(`lifehub_diet_plans_${user.id}`, JSON.stringify(updatedPlans))

    setNewDietPlan({
      name: "",
      description: "",
      daily_calories: 2000,
      breakfast: [""],
      lunch: [""],
      dinner: [""],
      snacks: [""],
    })
    setShowAddDietPlan(false)
  }

  const updateMealItem = (mealType: string, index: number, value: string) => {
    setNewDietPlan((prev) => ({
      ...prev,
      [mealType]: prev[mealType as keyof typeof prev].map((item: string, i: number) => (i === index ? value : item)),
    }))
  }

  const addMealItem = (mealType: string) => {
    setNewDietPlan((prev) => ({
      ...prev,
      [mealType]: [...prev[mealType as keyof typeof prev], ""],
    }))
  }

  const removeMealItem = (mealType: string, index: number) => {
    setNewDietPlan((prev) => ({
      ...prev,
      [mealType]: prev[mealType as keyof typeof prev].filter((_: string, i: number) => i !== index),
    }))
  }

  // Calculate daily stats
  const todayRecords = records.filter((r) => r.date === selectedDate)
  const todayCalories = todayRecords.reduce((sum, r) => sum + (r.calories || 0), 0)
  const todaySugar = todayRecords.reduce((sum, r) => sum + (r.sugar_grams || 0), 0)
  const todayWater = todayRecords.reduce((sum, r) => sum + (r.water_ml || 0), 0)
  const todayExercise = todayRecords.reduce((sum, r) => sum + (r.exercise_minutes || 0), 0)
  const junkFoodCount = todayRecords.filter((r) => r.is_junk_food).length
  const isNoJunkDay = junkFoodCount === 0 && todayRecords.some((r) => r.type === "meal")

  const calorieGoal = 2000
  const sugarGoal = 50
  const waterGoal = 2000
  const exerciseGoal = 30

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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Health Tracker</h1>
                <p className="text-gray-400 text-sm">AI-powered wellness & nutrition tracking</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                <Heart className="w-4 h-4 mr-1" />
                {todayCalories} cal today
              </Badge>
              {isNoJunkDay && (
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                  <Zap className="w-4 h-4 mr-1" />
                  No Junk Day!
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Date Selector */}
        <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Label className="text-white">Tracking Date:</Label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-auto bg-white/5 border-white/20 text-white"
              />
            </div>
          </CardContent>
        </Card>

        {/* Daily Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 sm:p-6 text-center">
              <Utensils className="w-8 h-8 text-orange-400 mx-auto mb-2" />
              <div className="text-xl sm:text-2xl font-bold text-white">{todayCalories}</div>
              <div className="text-gray-400 text-xs sm:text-sm">Calories</div>
              <Progress value={(todayCalories / calorieGoal) * 100} className="h-1 mt-2" />
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 sm:p-6 text-center">
              <Droplets className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <div className="text-xl sm:text-2xl font-bold text-white">{todayWater}ml</div>
              <div className="text-gray-400 text-xs sm:text-sm">Water</div>
              <Progress value={(todayWater / waterGoal) * 100} className="h-1 mt-2" />
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 sm:p-6 text-center">
              <Activity className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <div className="text-xl sm:text-2xl font-bold text-white">{todayExercise}min</div>
              <div className="text-gray-400 text-xs sm:text-sm">Exercise</div>
              <Progress value={(todayExercise / exerciseGoal) * 100} className="h-1 mt-2" />
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 sm:p-6 text-center">
              <Apple className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <div className="text-xl sm:text-2xl font-bold text-white">{todaySugar}g</div>
              <div className="text-gray-400 text-xs sm:text-sm">Sugar</div>
              <Progress value={(todaySugar / sugarGoal) * 100} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white/5 border border-white/10">
            <TabsTrigger value="overview" className="text-white data-[state=active]:bg-white/20">
              Overview
            </TabsTrigger>
            <TabsTrigger value="diet-plans" className="text-white data-[state=active]:bg-white/20">
              Diet Plans
            </TabsTrigger>
            <TabsTrigger value="tracking" className="text-white data-[state=active]:bg-white/20">
              Add Entry
            </TabsTrigger>
            <TabsTrigger value="history" className="text-white data-[state=active]:bg-white/20">
              History
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weekly Progress */}
              <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Weekly Progress</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Average Calories</span>
                      <span className="text-white">{Math.round(todayCalories * 0.9)}/day</span>
                    </div>
                    <Progress value={75} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Exercise Days</span>
                      <span className="text-white">5/7 days</span>
                    </div>
                    <Progress value={71} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">No Junk Days</span>
                      <span className="text-white">4/7 days</span>
                    </div>
                    <Progress value={57} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              {/* Health Goals */}
              <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Health Goals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Target className="w-5 h-5 text-green-400" />
                      <span className="text-white">Lose 5kg</span>
                    </div>
                    <Badge className="bg-green-500/20 text-green-400">On Track</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Droplets className="w-5 h-5 text-blue-400" />
                      <span className="text-white">Drink 2L daily</span>
                    </div>
                    <Badge className="bg-blue-500/20 text-blue-400">Achieved</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Activity className="w-5 h-5 text-purple-400" />
                      <span className="text-white">Exercise 30min daily</span>
                    </div>
                    <Badge className="bg-yellow-500/20 text-yellow-400">In Progress</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Diet Plans Tab */}
          <TabsContent value="diet-plans" className="space-y-6">
            <div className="mb-6">
              <Button
                onClick={() => setShowAddDietPlan(!showAddDietPlan)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Custom Diet Plan
              </Button>
            </div>

            {showAddDietPlan && (
              <Card className="mb-6 bg-white/5 backdrop-blur-md border border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Create Custom Diet Plan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-white">Plan Name</Label>
                      <Input
                        placeholder="e.g., My Custom South Indian Plan"
                        value={newDietPlan.name}
                        onChange={(e) => setNewDietPlan((prev) => ({ ...prev, name: e.target.value }))}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-white">Daily Calories</Label>
                      <Input
                        type="number"
                        placeholder="2000"
                        value={newDietPlan.daily_calories}
                        onChange={(e) =>
                          setNewDietPlan((prev) => ({
                            ...prev,
                            daily_calories: Number.parseInt(e.target.value) || 2000,
                          }))
                        }
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-white">Description</Label>
                    <Input
                      placeholder="Describe your diet plan..."
                      value={newDietPlan.description}
                      onChange={(e) => setNewDietPlan((prev) => ({ ...prev, description: e.target.value }))}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>

                  {["breakfast", "lunch", "dinner", "snacks"].map((mealType) => (
                    <div key={mealType} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-white capitalize">{mealType}</Label>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => addMealItem(mealType)}
                          className="bg-white/10 hover:bg-white/20 text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                      {newDietPlan[mealType as keyof typeof newDietPlan].map((item: string, index: number) => (
                        <div key={index} className="flex space-x-2">
                          <Input
                            placeholder={`${mealType} item...`}
                            value={item}
                            onChange={(e) => updateMealItem(mealType, index, e.target.value)}
                            className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => removeMealItem(mealType, index)}
                            className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ))}

                  <div className="flex space-x-4">
                    <Button
                      onClick={addDietPlan}
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                    >
                      Save Diet Plan
                    </Button>
                    <Button
                      onClick={() => setShowAddDietPlan(false)}
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {dietPlans.map((plan) => (
                <Card key={plan.id} className="bg-white/5 backdrop-blur-md border border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white">{plan.name}</CardTitle>
                    <p className="text-gray-400 text-sm">{plan.description}</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Daily Calories:</span>
                      <span className="text-white font-semibold">{plan.daily_calories}</span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-white font-medium mb-2 flex items-center">
                          <Coffee className="w-4 h-4 mr-2" />
                          Breakfast
                        </h4>
                        <ul className="space-y-1">
                          {plan.meals.breakfast.slice(0, 2).map((meal, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {meal}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-white font-medium mb-2 flex items-center">
                          <Utensils className="w-4 h-4 mr-2" />
                          Lunch
                        </h4>
                        <ul className="space-y-1">
                          {plan.meals.lunch.slice(0, 2).map((meal, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {meal}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-white font-medium mb-2 flex items-center">
                          <Salad className="w-4 h-4 mr-2" />
                          Dinner
                        </h4>
                        <ul className="space-y-1">
                          {plan.meals.dinner.slice(0, 2).map((meal, index) => (
                            <li key={index} className="text-gray-300 text-sm">
                              • {meal}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white">
                      Start This Plan
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Add Entry Tab */}
          <TabsContent value="tracking" className="space-y-6">
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Add Health Entry</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    addRecord()
                  }}
                  className="space-y-6"
                >
                  {/* Entry Type */}
                  <div className="space-y-2">
                    <Label className="text-white">Entry Type</Label>
                    <Select value={formData.type} onValueChange={(value: any) => updateFormData("type", value)}>
                      <SelectTrigger className="bg-white/5 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-white/20">
                        <SelectItem value="meal" className="text-white hover:bg-white/10">
                          🍽️ Meal
                        </SelectItem>
                        <SelectItem value="exercise" className="text-white hover:bg-white/10">
                          🏃 Exercise
                        </SelectItem>
                        <SelectItem value="water" className="text-white hover:bg-white/10">
                          💧 Water
                        </SelectItem>
                        <SelectItem value="weight" className="text-white hover:bg-white/10">
                          ⚖️ Weight
                        </SelectItem>
                        <SelectItem value="mood" className="text-white hover:bg-white/10">
                          😊 Mood
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Title */}
                  <div className="space-y-2">
                    <Label className="text-white">
                      {formData.type === "meal"
                        ? "Food/Meal Name"
                        : formData.type === "exercise"
                          ? "Exercise Type"
                          : formData.type === "water"
                            ? "Water Intake"
                            : formData.type === "weight"
                              ? "Weight Entry"
                              : "Mood Entry"}{" "}
                      *
                    </Label>
                    <div className="flex space-x-2">
                      <Input
                        placeholder={
                          formData.type === "meal"
                            ? "e.g., Grilled chicken salad"
                            : formData.type === "exercise"
                              ? "e.g., Running, Yoga, Gym"
                              : formData.type === "water"
                                ? "e.g., Morning water"
                                : formData.type === "weight"
                                  ? "e.g., Morning weigh-in"
                                  : "e.g., Feeling great today"
                        }
                        value={formData.title}
                        onChange={(e) => updateFormData("title", e.target.value)}
                        className="flex-1 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                        required
                      />
                    </div>
                  </div>

                  {/* Conditional Fields */}
                  {formData.type === "meal" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-white">Meal Type</Label>
                          <Select
                            value={formData.meal_type}
                            onValueChange={(value: any) => updateFormData("meal_type", value)}
                          >
                            <SelectTrigger className="bg-white/5 border-white/20 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-800 border-white/20">
                              <SelectItem value="breakfast" className="text-white hover:bg-white/10">
                                Breakfast
                              </SelectItem>
                              <SelectItem value="lunch" className="text-white hover:bg-white/10">
                                Lunch
                              </SelectItem>
                              <SelectItem value="dinner" className="text-white hover:bg-white/10">
                                Dinner
                              </SelectItem>
                              <SelectItem value="snack" className="text-white hover:bg-white/10">
                                Snack
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white">Calories</Label>
                          <Input
                            type="number"
                            placeholder="e.g., 350"
                            value={formData.calories}
                            onChange={(e) => updateFormData("calories", e.target.value)}
                            className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-white">Sugar (grams)</Label>
                          <Input
                            type="number"
                            placeholder="e.g., 15"
                            value={formData.sugar_grams}
                            onChange={(e) => updateFormData("sugar_grams", e.target.value)}
                            className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white">Junk Food?</Label>
                          <div className="flex items-center space-x-4 pt-2">
                            <Button
                              type="button"
                              variant={formData.is_junk_food ? "default" : "outline"}
                              size="sm"
                              onClick={() => updateFormData("is_junk_food", true)}
                              className={
                                formData.is_junk_food
                                  ? "bg-red-500 hover:bg-red-600 text-white"
                                  : "border-white/20 text-white hover:bg-white/10"
                              }
                            >
                              Yes
                            </Button>
                            <Button
                              type="button"
                              variant={!formData.is_junk_food ? "default" : "outline"}
                              size="sm"
                              onClick={() => updateFormData("is_junk_food", false)}
                              className={
                                !formData.is_junk_food
                                  ? "bg-green-500 hover:bg-green-600 text-white"
                                  : "border-white/20 text-white hover:bg-white/10"
                              }
                            >
                              No
                            </Button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {formData.type === "exercise" && (
                    <div className="space-y-2">
                      <Label className="text-white">Duration (minutes)</Label>
                      <Input
                        type="number"
                        placeholder="e.g., 30"
                        value={formData.exercise_minutes}
                        onChange={(e) => updateFormData("exercise_minutes", e.target.value)}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                    </div>
                  )}

                  {formData.type === "water" && (
                    <div className="space-y-2">
                      <Label className="text-white">Amount (ml)</Label>
                      <Input
                        type="number"
                        placeholder="e.g., 500"
                        value={formData.water_ml}
                        onChange={(e) => updateFormData("water_ml", e.target.value)}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                    </div>
                  )}

                  {formData.type === "weight" && (
                    <div className="space-y-2">
                      <Label className="text-white">Weight (kg)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="e.g., 70.5"
                        value={formData.weight_kg}
                        onChange={(e) => updateFormData("weight_kg", e.target.value)}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                    </div>
                  )}

                  {formData.type === "mood" && (
                    <div className="space-y-2">
                      <Label className="text-white">Mood Score (1-10)</Label>
                      <Select
                        value={formData.mood_score}
                        onValueChange={(value) => updateFormData("mood_score", value)}
                      >
                        <SelectTrigger className="bg-white/5 border-white/20 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-white/20">
                          {Array.from({ length: 10 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()} className="text-white hover:bg-white/10">
                              {i + 1} - {i < 3 ? "Poor" : i < 6 ? "Fair" : i < 8 ? "Good" : "Excellent"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Description */}
                  <div className="space-y-2">
                    <Label className="text-white">Notes (Optional)</Label>
                    <Textarea
                      placeholder="Any additional notes..."
                      value={formData.description}
                      onChange={(e) => updateFormData("description", e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400 min-h-20"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-4">
                    <Button
                      type="submit"
                      disabled={!formData.title.trim()}
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Add Entry
                    </Button>
                    <Button
                      type="button"
                      onClick={resetForm}
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      Clear
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <div className="space-y-4">
              {todayRecords.length === 0 ? (
                <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                  <CardContent className="p-12 text-center">
                    <Heart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No entries for this date</h3>
                    <p className="text-gray-400">Start tracking your health journey by adding your first entry.</p>
                  </CardContent>
                </Card>
              ) : (
                todayRecords.map((record) => (
                  <Card key={record.id} className="bg-white/5 backdrop-blur-md border border-white/10">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          {record.type === "meal" && <Utensils className="w-5 h-5 text-orange-400" />}
                          {record.type === "exercise" && <Activity className="w-5 h-5 text-green-400" />}
                          {record.type === "water" && <Droplets className="w-5 h-5 text-blue-400" />}
                          {record.type === "weight" && <Scale className="w-5 h-5 text-purple-400" />}
                          {record.type === "mood" && <Heart className="w-5 h-5 text-pink-400" />}
                          <div>
                            <h3 className="text-white font-medium">{record.title}</h3>
                            <span className="text-gray-400 text-sm capitalize">
                              {record.type} {record.meal_type && `• ${record.meal_type}`}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {record.is_junk_food && (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Junk Food</Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteRecord(record.id)}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      {record.description && <p className="text-gray-300 mb-4">{record.description}</p>}

                      <div className="flex flex-wrap gap-4 text-sm">
                        {record.calories && (
                          <div className="flex items-center space-x-1">
                            <span className="text-gray-400">Calories:</span>
                            <span className="text-white font-medium">{record.calories}</span>
                          </div>
                        )}
                        {record.sugar_grams && (
                          <div className="flex items-center space-x-1">
                            <span className="text-gray-400">Sugar:</span>
                            <span className="text-white font-medium">{record.sugar_grams}g</span>
                          </div>
                        )}
                        {record.water_ml && (
                          <div className="flex items-center space-x-1">
                            <span className="text-gray-400">Water:</span>
                            <span className="text-white font-medium">{record.water_ml}ml</span>
                          </div>
                        )}
                        {record.exercise_minutes && (
                          <div className="flex items-center space-x-1">
                            <span className="text-gray-400">Duration:</span>
                            <span className="text-white font-medium">{record.exercise_minutes}min</span>
                          </div>
                        )}
                        {record.weight_kg && (
                          <div className="flex items-center space-x-1">
                            <span className="text-gray-400">Weight:</span>
                            <span className="text-white font-medium">{record.weight_kg}kg</span>
                          </div>
                        )}
                        {record.mood_score && (
                          <div className="flex items-center space-x-1">
                            <span className="text-gray-400">Mood:</span>
                            <span className="text-white font-medium">{record.mood_score}/10</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
