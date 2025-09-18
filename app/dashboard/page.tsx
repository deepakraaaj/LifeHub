"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Target,
  BookOpen,
  Heart,
  Wallet,
  MapPin,
  Lightbulb,
  Plus,
  Bug,
  TrendingUp,
  Star,
  Zap,
  Settings,
  Bell,
  LogOut,
  FileText,
  CheckCircle2,
  Clock,
  Activity,
  Smile,
  Calendar,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"
import Chatbot from "@/components/chatbot"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

interface DashboardUser {
  id: string
  name: string
  email: string
  lifePoints: number
  level: number
}

interface LiveActivity {
  id: string
  type: "task" | "goal" | "memory" | "gratitude"
  title: string
  description: string
  date: string
  priority?: string
  category?: string
}

export default function Dashboard() {
  const [user, setUser] = useState<DashboardUser | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [liveActivities, setLiveActivities] = useState<LiveActivity[]>([])
  const [stats, setStats] = useState({
    tasksCompleted: 0,
    currentStreak: 0,
    totalEntries: 0,  
    recentGratitude: 0,
    upcomingTasks: 0,
    goalsInProgress: 0,
    activeHabits: 0,
    totalNotes: 0,
    travelCount: 0,
    totalResources: 0
  })
  const [showSettings, setShowSettings] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadUserStats(parsedUser.id)
    loadLiveActivities(parsedUser.id)

    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [router])

const loadUserStats = async (userId: string) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client not initialized")
    }

    const today = new Date()
    const weekAgo = new Date(today)
    weekAgo.setDate(today.getDate() - 7)

    // Run all queries in parallel
    const [
      tasksResult,
      upcomingResult,
      journalResult,
      journalStreakResult,
      gratitudeResult,
      goalsResult,
      habitsResult,
      notesResult,
      travelResult,
      resourcesResult
    ] = await Promise.all([
      // Total tasks (for completed count)
      supabase
        .from('tasks')
        .select('id', { count: 'exact' })
        .eq('user_id', userId)
        .eq('status', 'completed'),

      // Total tasks count
      supabase
        .from('tasks')
        .select('id', { count: 'exact' })
        .eq('user_id', userId),

      // Total journal entries
      supabase
        .from('journal_entries')
        .select('id', { count: 'exact' })
        .eq('user_id', userId),

      // Journal entries for streak
      supabase
        .from('journal_entries')
        .select('date')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(30),

      // Gratitude in past 7 days
      supabase
        .from('gratitude_entries')
        .select('id', { count: 'exact' })
        .eq('user_id', userId),

      // Goals in progress
      supabase
        .from('goals')
        .select('id', { count: 'exact' })
        .eq('user_id', userId)
        .eq('status', 'in_progress'),

      // Active habits
      supabase
        .from('habits')
        .select('id', { count: 'exact' })
        .eq('user_id', userId)
        .eq('is_active', true),

      // Total notes
      supabase
        .from('notes')
        .select('id', { count: 'exact' })
        .eq('user_id', userId),

      // Travel entries
      supabase
        .from('travel_entries')
        .select('id', { count: 'exact' })
        .eq('user_id', userId),

      // Resources
      supabase
        .from('resources')
        .select('id', { count: 'exact' })
        .eq('user_id', userId),
    ])

    // Handle errors
    const results = [
      tasksResult, upcomingResult, journalResult, journalStreakResult, gratitudeResult,
      goalsResult, habitsResult, notesResult, travelResult, resourcesResult
    ]
    results.forEach((res) => {
      if (res.error) throw res.error
    })

    // Calculate journal streak
    let currentStreak = 0
    if (journalStreakResult.data && journalStreakResult.data.length > 0) {
      const dates = journalStreakResult.data.map(entry =>
        new Date(entry.date).toISOString().split('T')[0]
      )
      const todayStr = today.toISOString().split('T')[0]
      let checkDate = new Date(today)

      if (dates.includes(todayStr)) {
        currentStreak = 1
        checkDate.setDate(checkDate.getDate() - 1)

        while (true) {
          const dateStr = checkDate.toISOString().split('T')[0]
          if (dates.includes(dateStr)) {
            currentStreak++
            checkDate.setDate(checkDate.getDate() - 1)
          } else {
            break
          }
        }
      }
    }

    // Set combined stats
    setStats({
      tasksCompleted: tasksResult.count || 0,
      currentStreak,
      totalEntries: journalResult.count || 0,
      upcomingTasks: upcomingResult.count || 0, // This will now be the total tasks count
      recentGratitude: gratitudeResult.count || 0,
      goalsInProgress: goalsResult.count || 0,
      activeHabits: habitsResult.count || 0,
      totalNotes: notesResult.count || 0,
      travelCount: travelResult.count || 0,
      totalResources: resourcesResult.count || 0
    })
  } catch (error) {
    console.error("Error loading stats:", error)
  }
}


  const loadLiveActivities = (userId: string) => {
    try {
      const activities: LiveActivity[] = []

      // Load upcoming tasks
      const tasks = JSON.parse(localStorage.getItem(`lifehub_tasks_${userId}`) || "[]")
      const upcomingTasks = tasks
        .filter((t: any) => !t.completed && new Date(t.due_date) >= new Date())
        .slice(0, 3)
        .map((t: any) => ({
          id: t.id,
          type: "task" as const,
          title: t.title,
          description: `Due ${new Date(t.due_date).toLocaleDateString()}`,
          date: t.due_date,
          priority: t.priority,
          category: t.category,
        }))

      activities.push(...upcomingTasks)

      // Load recent gratitude
      const gratitude = JSON.parse(localStorage.getItem(`lifehub_gratitude_${userId}`) || "[]")
      const recentGratitude = gratitude.slice(0, 2).map((g: any) => ({
        id: g.id,
        type: "gratitude" as const,
        title: g.title,
        description: g.description || "A moment of gratitude",
        date: g.date,
        category: g.category,
      }))

      activities.push(...recentGratitude)

      // Add some motivational memories/quotes
      const memories = [
        {
          id: "memory1",
          type: "memory" as const,
          title: "Remember your why",
          description: "Every small step counts towards your bigger goals",
          date: new Date().toISOString(),
        },
        {
          id: "memory2",
          type: "memory" as const,
          title: "Progress over perfection",
          description: "You're doing better than you think you are",
          date: new Date().toISOString(),
        },
      ]

      activities.push(...memories.slice(0, 1))

      // Sort by date and limit
      setLiveActivities(activities.slice(0, 5))
    } catch (error) {
      console.error("Error loading live activities:", error)
    }
  }

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    localStorage.removeItem("lifehub_user")
    router.push("/")
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "task":
        return <CheckCircle2 className="w-4 h-4 text-blue-400" />
      case "goal":
        return <Target className="w-4 h-4 text-purple-400" />
      case "gratitude":
        return <Heart className="w-4 h-4 text-pink-400" />
      case "memory":
        return <Bug className="w-4 h-4 text-yellow-400" />
      default:
        return <Activity className="w-4 h-4 text-gray-400" />
    }
  }

  const getActivityColor = (type: string, priority?: string) => {
    if (type === "task" && priority) {
      switch (priority) {
        case "high":
          return "border-l-red-400 bg-red-500/5"
        case "medium":
          return "border-l-yellow-400 bg-yellow-500/5"
        case "low":
          return "border-l-green-400 bg-green-500/5"
      }
    }
    switch (type) {
      case "gratitude":
        return "border-l-pink-400 bg-pink-500/5"
      case "memory":
        return "border-l-yellow-400 bg-yellow-500/5"
      default:
        return "border-l-blue-400 bg-blue-500/5"
    }
  }

  if (!user) return null

const modules = [
  {
    id: "tasks",
    title: "Tasks",
    icon: Target,
    description: "Manage your daily tasks",
    stats: `${stats.upcomingTasks} Tasks`,
    color: "from-purple-500 to-pink-500",
    href: "/dashboard/tasks",
  },
  {
    id: "goals",
    title: "Life Goals",
    icon: Target,
    description: "Weekly, monthly & yearly goals",
    stats: `${stats.goalsInProgress} in progress`,
    color: "from-purple-500 to-pink-500",
    href: "/dashboard/goals",
  },
  {
    id: "journal",
    title: "Daily Journal",
    icon: BookOpen,
    description: "Reflect and grow",
    stats: `${stats.totalEntries} entries`,
    color: "from-green-500 to-emerald-500",
    href: "/dashboard/journal",
  },
  {
    id: "gratitude",
    title: "Gratitude Log",
    icon: Heart,
    description: "Practice thankfulness",
    stats: `${stats.recentGratitude} Thing I'm Grateful For`,
    color: "from-red-500 to-pink-500",
    href: "/dashboard/gratitude",
  },
  {
    id: "notes",
    title: "Notes",
    icon: FileText,
    description: "Capture thoughts & ideas",
    stats: `${stats.totalNotes} notes`,
    color: "from-blue-500 to-cyan-500",
    href: "/dashboard/notes",
  },
  {
    id: "habits",
    title: "Habit Tracker",
    icon: Calendar,
    description: "Build positive habits",
    stats: `${stats.activeHabits} active habits`,
    color: "from-indigo-500 to-purple-500",
    href: "/dashboard/habits",
  },
  {
    id: "travel",
    title: "Travel Log",
    icon: MapPin,
    description: "Places & memories",
    stats: `${stats.travelCount} places`,
    color: "from-teal-500 to-cyan-500",
    href: "/dashboard/travel",
  },
  {
    id: "resources",
    title: "Resources",
    icon: Lightbulb,
    description: "Tools & inspiration",
    stats: `${stats.totalResources} bookmarked`,
    color: "from-indigo-500 to-purple-500",
    href: "/dashboard/resources",
  },
]


  const quickStats = [
    {
      label: "Tasks Completed",
      value: (stats.tasksCompleted ?? 0).toString(),
      icon: Target,
      color: "text-green-400",
    },
    { label: "Current Streak", value: `${stats.currentStreak} days`, icon: TrendingUp, color: "text-purple-400" },
    { label: "Life Points", value: user.lifePoints.toLocaleString(), icon: Star, color: "text-yellow-400" },
    { label: "Level", value: user.level.toString(), icon: Zap, color: "text-blue-400" },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Bug className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Welcome back, {user.name.split(" ")[0]}!</h1>
                <p className="text-gray-400 text-sm">
                  {currentTime.toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white hidden sm:flex">
                <Star className="w-4 h-4 mr-1" />
                {user.lifePoints} Points
              </Badge>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                <Bell className="w-5 h-5" />
              </Button>
              <Dialog open={showSettings} onOpenChange={setShowSettings}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                    <Settings className="w-5 h-5" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-white/20 text-white">
                  <DialogHeader>
                    <DialogTitle>Settings</DialogTitle>
                    <DialogDescription className="text-gray-400">Manage your profile and preferences</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-white">Profile Information</Label>
                      <div className="p-4 bg-white/5 rounded-lg">
                        <p className="text-white">Name: {user.name}</p>
                        <p className="text-gray-400">Email: {user.email}</p>
                        <p className="text-gray-400">Level: {user.level}</p>
                        <p className="text-gray-400">Life Points: {user.lifePoints}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-white">Preferences</Label>
                      <div className="p-4 bg-white/5 rounded-lg">
                        <p className="text-gray-400">Theme: Dark Mode</p>
                        <p className="text-gray-400">Notifications: Enabled</p>
                        <p className="text-gray-400">Language: English</p>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={handleLogout}>
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Quick Stats */}
      

        {/* Live Activity Box */}
        {/* <Card className="mb-8 bg-white/5 backdrop-blur-md border border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center space-x-2">
              <Activity className="w-5 h-5 text-green-400" />
              <span>Live Activity</span>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse mr-1"></div>
                Live
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {liveActivities.length === 0 ? (
              <div className="text-center py-8">
                <Smile className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-400">No recent activity. Start by adding some tasks or gratitude entries!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {liveActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className={`p-4 rounded-lg border-l-4 ${getActivityColor(activity.type, activity.priority)} hover:bg-white/5 transition-colors`}
                  >
                    <div className="flex items-start space-x-3">
                      {getActivityIcon(activity.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-white font-medium truncate">{activity.title}</h4>
                          <div className="flex items-center space-x-2 text-xs text-gray-400">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(activity.date).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <p className="text-gray-300 text-sm truncate">{activity.description}</p>
                        {activity.category && (
                          <Badge className="mt-2 bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">
                            {activity.category}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card> */}

        {/* Modules Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {modules.map((module) => (
            <Link key={module.id} href={module.href}>
              <Card className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300 transform hover:scale-105 cursor-pointer group h-full">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r ${module.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}
                    >
                      <module.icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    </div>
                    <Badge variant="secondary" className="bg-white/10 text-white text-xs border border-white/20">
                      {module.stats}
                    </Badge>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-white mb-2">{module.title}</h3>
                  <p className="text-gray-400 text-xs sm:text-sm mb-4">{module.description}</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/20 p-0 text-xs sm:text-sm"
                  >
                    Open Module →
                  </Button>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        

        

        {/* Quick Actions */}
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/dashboard/tasks">
            <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
              <Plus className="w-4 h-4 mr-2" />
              Quick Add Task
            </Button>
          </Link>
          <Link href="/dashboard/gratitude">
            <Button
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 backdrop-blur-md bg-transparent"
            >
              <Heart className="w-4 h-4 mr-2" />
              Add Gratitude
            </Button>
          </Link>
          <Link href="/dashboard/notes">
            <Button
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 backdrop-blur-md bg-transparent"
            >
              <FileText className="w-4 h-4 mr-2" />
              Quick Note
            </Button>
          </Link>
        </div>

        
      </div>

      {/* Chatbot */}
      <Chatbot user={user} />
    </div>
  )
}



  // <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
  //         {quickStats.map((stat, index) => (
  //           <Card
  //             key={index}
  //             className="bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300"
  //           >
  //             <CardContent className="p-4 sm:p-6">
  //               <div className="flex items-center justify-between">
  //                 <div>
  //                   <p className="text-gray-400 text-xs sm:text-sm">{stat.label}</p>
  //                   <p className="text-lg sm:text-2xl font-bold text-white">{stat.value}</p>
  //                 </div>
  //                 <stat.icon className={`w-6 h-6 sm:w-8 sm:h-8 ${stat.color}`} />
  //               </div>
  //             </CardContent>
  //           </Card>
  //         ))}
  //       </div>