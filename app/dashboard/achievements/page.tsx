"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowLeft,
  Trophy,
  Star,
  Target,
  Heart,
  BookOpen,
  MapPin,
  Zap,
  Award,
  Crown,
  Medal,
  Gift,
  Calendar,
  TrendingUp,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  category: string
  points: number
  unlocked: boolean
  unlockedAt?: string
  progress: number
  maxProgress: number
  rarity: "common" | "rare" | "epic" | "legendary"
}

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [activeTab, setActiveTab] = useState("all")
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    initializeAchievements(parsedUser)
  }, [router])

  const getIcon = (iconName: string) => {
    const icons: { [key: string]: any } = {
      Star,
      Calendar,
      Crown,
      Target,
      Trophy,
      Award,
      Heart,
      Zap,
      Medal,
      BookOpen,
      Gift,
      MapPin,
    }
    return icons[iconName] || Star
  }

  const initializeAchievements = (userData: any) => {
    const defaultAchievements: Achievement[] = [
      // Journey Milestones
      {
        id: "first_steps",
        title: "First Steps",
        description: "Welcome to LifeHub! Complete your profile setup",
        icon: "Star",
        category: "milestones",
        points: 50,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        progress: 1,
        maxProgress: 1,
        rarity: "common",
      },
      {
        id: "week_warrior",
        title: "Week Warrior",
        description: "Use LifeHub for 7 consecutive days",
        icon: "Calendar",
        category: "milestones",
        points: 100,
        unlocked: false,
        progress: 3,
        maxProgress: 7,
        rarity: "common",
      },
      {
        id: "month_master",
        title: "Month Master",
        description: "Use LifeHub for 30 consecutive days",
        icon: "Crown",
        category: "milestones",
        points: 500,
        unlocked: false,
        progress: 3,
        maxProgress: 30,
        rarity: "epic",
      },

      // Goal Achievements
      {
        id: "goal_setter",
        title: "Goal Setter",
        description: "Create your first life goal",
        icon: "Target",
        category: "goals",
        points: 75,
        unlocked: false,
        progress: 0,
        maxProgress: 1,
        rarity: "common",
      },
      {
        id: "goal_achiever",
        title: "Goal Achiever",
        description: "Complete your first goal",
        icon: "Trophy",
        category: "goals",
        points: 200,
        unlocked: false,
        progress: 0,
        maxProgress: 1,
        rarity: "rare",
      },
      {
        id: "dream_chaser",
        title: "Dream Chaser",
        description: "Complete 10 goals",
        icon: "Award",
        category: "goals",
        points: 1000,
        unlocked: false,
        progress: 0,
        maxProgress: 10,
        rarity: "legendary",
      },

      // Health & Wellness
      {
        id: "health_conscious",
        title: "Health Conscious",
        description: "Log your first health entry",
        icon: "Heart",
        category: "health",
        points: 50,
        unlocked: false,
        progress: 0,
        maxProgress: 1,
        rarity: "common",
      },
      {
        id: "fitness_enthusiast",
        title: "Fitness Enthusiast",
        description: "Log 30 exercise sessions",
        icon: "Zap",
        category: "health",
        points: 300,
        unlocked: false,
        progress: 0,
        maxProgress: 30,
        rarity: "rare",
      },
      {
        id: "wellness_guru",
        title: "Wellness Guru",
        description: "Maintain health tracking for 100 days",
        icon: "Medal",
        category: "health",
        points: 750,
        unlocked: false,
        progress: 0,
        maxProgress: 100,
        rarity: "epic",
      },

      // Learning & Growth
      {
        id: "knowledge_seeker",
        title: "Knowledge Seeker",
        description: "Add your first learning resource",
        icon: "BookOpen",
        category: "learning",
        points: 50,
        unlocked: false,
        progress: 0,
        maxProgress: 1,
        rarity: "common",
      },
      {
        id: "tamil_scholar",
        title: "Tamil Scholar",
        description: "Add 10 Tamil language resources",
        icon: "BookOpen",
        category: "learning",
        points: 200,
        unlocked: false,
        progress: 0,
        maxProgress: 10,
        rarity: "rare",
      },
      {
        id: "culture_keeper",
        title: "Culture Keeper",
        description: "Add 20 South Indian culture resources",
        icon: "Gift",
        category: "learning",
        points: 400,
        unlocked: false,
        progress: 0,
        maxProgress: 20,
        rarity: "epic",
      },

      // Travel & Exploration
      {
        id: "wanderlust",
        title: "Wanderlust",
        description: "Log your first travel experience",
        icon: "MapPin",
        category: "travel",
        points: 75,
        unlocked: false,
        progress: 0,
        maxProgress: 1,
        rarity: "common",
      },
      {
        id: "south_explorer",
        title: "South India Explorer",
        description: "Visit all 5 South Indian states",
        icon: "Crown",
        category: "travel",
        points: 500,
        unlocked: false,
        progress: 0,
        maxProgress: 5,
        rarity: "epic",
      },
      {
        id: "temple_hopper",
        title: "Temple Hopper",
        description: "Visit 25 temples across South India",
        icon: "Award",
        category: "travel",
        points: 750,
        unlocked: false,
        progress: 0,
        maxProgress: 25,
        rarity: "legendary",
      },

      // Personal Development
      {
        id: "reflective_soul",
        title: "Reflective Soul",
        description: "Write your first journal entry",
        icon: "BookOpen",
        category: "personal",
        points: 50,
        unlocked: false,
        progress: 0,
        maxProgress: 1,
        rarity: "common",
      },
      {
        id: "gratitude_heart",
        title: "Gratitude Heart",
        description: "Practice gratitude for 30 days",
        icon: "Heart",
        category: "personal",
        points: 300,
        unlocked: false,
        progress: 0,
        maxProgress: 30,
        rarity: "rare",
      },
      {
        id: "life_philosopher",
        title: "Life Philosopher",
        description: "Write 100 journal entries",
        icon: "Crown",
        category: "personal",
        points: 1000,
        unlocked: false,
        progress: 0,
        maxProgress: 100,
        rarity: "legendary",
      },
    ]

    // Load saved achievements or use defaults
    const savedAchievements = localStorage.getItem(`lifehub_achievements_${userData.id}`)
    if (savedAchievements) {
      setAchievements(JSON.parse(savedAchievements))
    } else {
      setAchievements(defaultAchievements)
      localStorage.setItem(`lifehub_achievements_${userData.id}`, JSON.stringify(defaultAchievements))
    }
  }

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case "common":
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
      case "rare":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30"
      case "epic":
        return "bg-purple-500/20 text-purple-400 border-purple-500/30"
      case "legendary":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  const getRarityGlow = (rarity: string) => {
    switch (rarity) {
      case "rare":
        return "shadow-blue-500/20"
      case "epic":
        return "shadow-purple-500/20"
      case "legendary":
        return "shadow-yellow-500/20"
      default:
        return ""
    }
  }

  const categories = [
    { id: "all", name: "All Achievements", icon: "Trophy" },
    { id: "milestones", name: "Milestones", icon: "Star" },
    { id: "goals", name: "Goals", icon: "Target" },
    { id: "health", name: "Health", icon: "Heart" },
    { id: "learning", name: "Learning", icon: "BookOpen" },
    { id: "travel", name: "Travel", icon: "MapPin" },
    { id: "personal", name: "Personal", icon: "Award" },
  ]

  const filteredAchievements = achievements.filter(
    (achievement) => activeTab === "all" || achievement.category === activeTab,
  )

  const unlockedCount = achievements.filter((a) => a.unlocked).length
  const totalPoints = achievements.filter((a) => a.unlocked).reduce((sum, a) => sum + a.points, 0)
  const completionRate = Math.round((unlockedCount / achievements.length) * 100)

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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Achievements</h1>
                <p className="text-gray-400 text-sm">Track your progress and celebrate wins</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                <Trophy className="w-4 h-4 mr-1" />
                {totalPoints} points
              </Badge>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                <TrendingUp className="w-4 h-4 mr-1" />
                {completionRate}% complete
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-6 text-center">
              <Trophy className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{unlockedCount}</div>
              <div className="text-gray-400 text-sm">Unlocked</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-6 text-center">
              <Star className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{totalPoints}</div>
              <div className="text-gray-400 text-sm">Total Points</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-6 text-center">
              <Target className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{completionRate}%</div>
              <div className="text-gray-400 text-sm">Completion</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-6 text-center">
              <Award className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">
                {achievements.filter((a) => a.rarity === "legendary" && a.unlocked).length}
              </div>
              <div className="text-gray-400 text-sm">Legendary</div>
            </CardContent>
          </Card>
        </div>

        {/* Progress Overview */}
        <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Overall Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white">Achievement Completion</span>
                <span className="text-gray-400">
                  {unlockedCount} / {achievements.length}
                </span>
              </div>
              <Progress value={completionRate} className="h-3" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-gray-400">Common</div>
                  <div className="text-white font-semibold">
                    {achievements.filter((a) => a.rarity === "common" && a.unlocked).length} /{" "}
                    {achievements.filter((a) => a.rarity === "common").length}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-blue-400">Rare</div>
                  <div className="text-white font-semibold">
                    {achievements.filter((a) => a.rarity === "rare" && a.unlocked).length} /{" "}
                    {achievements.filter((a) => a.rarity === "rare").length}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-purple-400">Epic</div>
                  <div className="text-white font-semibold">
                    {achievements.filter((a) => a.rarity === "epic" && a.unlocked).length} /{" "}
                    {achievements.filter((a) => a.rarity === "epic").length}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-yellow-400">Legendary</div>
                  <div className="text-white font-semibold">
                    {achievements.filter((a) => a.rarity === "legendary" && a.unlocked).length} /{" "}
                    {achievements.filter((a) => a.rarity === "legendary").length}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Categories */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 bg-white/5 border border-white/10">
            {categories.map((category) => {
              const IconComponent = getIcon(category.icon)
              return (
                <TabsTrigger
                  key={category.id}
                  value={category.id}
                  className="text-white data-[state=active]:bg-white/20 flex items-center space-x-2"
                >
                  <IconComponent className="w-4 h-4" />
                  <span className="hidden sm:inline">{category.name}</span>
                </TabsTrigger>
              )
            })}
          </TabsList>

          {categories.map((category) => (
            <TabsContent key={category.id} value={category.id}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredAchievements.map((achievement) => {
                  const IconComponent = getIcon(achievement.icon)
                  return (
                    <Card
                      key={achievement.id}
                      className={`bg-white/5 backdrop-blur-md border border-white/10 ${
                        achievement.unlocked ? getRarityColor(achievement.rarity) : "opacity-60"
                      } ${getRarityGlow(achievement.rarity)}`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div
                              className={`p-3 rounded-lg ${
                                achievement.unlocked ? getRarityColor(achievement.rarity) : "bg-gray-500/20"
                              }`}
                            >
                              <IconComponent className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-white">{achievement.title}</h3>
                              <p className="text-gray-400 text-sm">{achievement.description}</p>
                            </div>
                          </div>
                          <div className="flex flex-col items-end space-y-2">
                            <Badge className={getRarityColor(achievement.rarity)} variant="outline">
                              {achievement.rarity}
                            </Badge>
                            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                              {achievement.points} pts
                            </Badge>
                          </div>
                        </div>

                        {achievement.unlocked ? (
                          <div className="flex items-center space-x-2">
                            <Trophy className="w-4 h-4 text-yellow-400" />
                            <span className="text-green-400 font-medium">Unlocked!</span>
                            {achievement.unlockedAt && (
                              <span className="text-gray-400 text-sm">
                                on {new Date(achievement.unlockedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-white text-sm">Progress</span>
                              <span className="text-gray-400 text-sm">
                                {achievement.progress} / {achievement.maxProgress}
                              </span>
                            </div>
                            <Progress value={(achievement.progress / achievement.maxProgress) * 100} className="h-2" />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  )
}
