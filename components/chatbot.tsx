"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MessageCircle, Send, X, Bot, User } from "lucide-react"

interface ChatMessage {
  id: string
  type: "user" | "bot"
  content: string
  timestamp: Date
  suggestions?: string[]
}

interface ChatbotProps {
  user: any
}

export default function Chatbot({ user }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Welcome message when chatbot opens
      const welcomeMessage: ChatMessage = {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Hello ${user.name.split(" ")[0]}! 👋 I'm your LifeHub AI assistant. I can help you analyze your data, set goals, track progress, and provide insights about your wellness journey. What would you like to know?`,
        timestamp: new Date(),
        suggestions: [
          "Show my progress summary",
          "Help me set a new goal",
          "Analyze my health data",
          "What should I focus on?",
          "Show my achievements",
        ],
      }
      setMessages([welcomeMessage])
    }
  }, [isOpen, user.name, messages.length])

  const generateResponse = async (userMessage: string): Promise<ChatMessage> => {
    // Simulate AI thinking
    setIsTyping(true)
    await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 2000))
    setIsTyping(false)

    const lowerMessage = userMessage.toLowerCase()

    // Load user data from localStorage for analysis
    const loadUserData = () => {
      try {
        const goals = JSON.parse(localStorage.getItem(`lifehub_goals_${user.id}`) || "[]")
        const tasks = JSON.parse(localStorage.getItem(`lifehub_tasks_${user.id}`) || "[]")
        const journal = JSON.parse(localStorage.getItem(`lifehub_journal_${user.id}`) || "[]")
        const health = JSON.parse(localStorage.getItem(`lifehub_health_${user.id}`) || "[]")
        const finance = JSON.parse(localStorage.getItem(`lifehub_finance_${user.id}`) || "[]")
        const travel = JSON.parse(localStorage.getItem(`lifehub_travel_${user.id}`) || "[]")
        const resources = JSON.parse(localStorage.getItem(`lifehub_resources_${user.id}`) || "[]")
        const achievements = JSON.parse(localStorage.getItem(`lifehub_achievements_${user.id}`) || "[]")

        return { goals, tasks, journal, health, finance, travel, resources, achievements }
      } catch (error) {
        return {
          goals: [],
          tasks: [],
          journal: [],
          health: [],
          finance: [],
          travel: [],
          resources: [],
          achievements: [],
        }
      }
    }

    const userData = loadUserData()

    // Progress and Summary Responses
    if (lowerMessage.includes("progress") || lowerMessage.includes("summary") || lowerMessage.includes("overview")) {
      const completedGoals = userData.goals.filter((g: any) => g.progress >= 100).length
      const totalGoals = userData.goals.length
      const completedTasks = userData.tasks.filter((t: any) => t.completed).length
      const totalTasks = userData.tasks.length
      const journalEntries = userData.journal.length
      const healthEntries = userData.health.length
      const unlockedAchievements = userData.achievements.filter((a: any) => a.unlocked).length

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Here's your LifeHub progress summary:\n\n🎯 **Goals**: ${completedGoals}/${totalGoals} completed (${totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0}%)\n📋 **Tasks**: ${completedTasks}/${totalTasks} completed\n📖 **Journal**: ${journalEntries} entries written\n❤️ **Health**: ${healthEntries} entries logged\n🏆 **Achievements**: ${unlockedAchievements} unlocked\n⭐ **Life Points**: ${user.lifePoints}\n\nYou're doing great! ${completedGoals > 0 ? "Keep up the momentum with your goals!" : "Consider setting some goals to track your progress."}`,
        timestamp: new Date(),
        suggestions: ["Set a new goal", "View my achievements", "Health insights", "What should I improve?"],
      }
    }

    // Goal-related responses
    if (lowerMessage.includes("goal") || lowerMessage.includes("target")) {
      if (lowerMessage.includes("set") || lowerMessage.includes("create") || lowerMessage.includes("new")) {
        return {
          id: crypto.randomUUID(),
          type: "bot",
          content: `I'd love to help you set a new goal! 🎯\n\nHere are some popular goal categories for South Indians:\n\n**Health & Wellness**\n• Learn traditional yoga or meditation\n• Try regional healthy recipes\n• Walk 10,000 steps daily\n\n**Learning & Growth**\n• Learn Tamil/Telugu/Kannada/Malayalam\n• Read classical literature\n• Master a traditional art form\n\n**Travel & Culture**\n• Visit all South Indian temples\n• Explore hill stations\n• Document family recipes\n\n**Personal Development**\n• Practice gratitude daily\n• Maintain a journal\n• Learn classical music\n\nWould you like me to help you create a specific goal in any of these areas?`,
          timestamp: new Date(),
          suggestions: ["Health goal", "Learning goal", "Travel goal", "Cultural goal", "Go to Goals page"],
        }
      } else {
        const activeGoals = userData.goals.filter((g: any) => g.progress < 100)
        const completedGoals = userData.goals.filter((g: any) => g.progress >= 100)

        if (activeGoals.length === 0) {
          return {
            id: crypto.randomUUID(),
            type: "bot",
            content: `You don't have any active goals right now. ${completedGoals.length > 0 ? `Congratulations on completing ${completedGoals.length} goal${completedGoals.length > 1 ? "s" : ""}! 🎉` : ""}\n\nWould you like to set a new goal to continue your growth journey?`,
            timestamp: new Date(),
            suggestions: ["Set a new goal", "View completed goals", "Goal ideas", "Go to Goals page"],
          }
        }

        const goalSummary = activeGoals
          .slice(0, 3)
          .map((g: any) => `• ${g.title}: ${g.progress}% complete`)
          .join("\n")

        return {
          id: crypto.randomUUID(),
          type: "bot",
          content: `Here are your active goals:\n\n${goalSummary}\n\n${activeGoals.length > 3 ? `...and ${activeGoals.length - 3} more goals.\n\n` : ""}Keep pushing forward! Which goal would you like to focus on today?`,
          timestamp: new Date(),
          suggestions: ["Update progress", "Set new goal", "Goal tips", "Go to Goals page"],
        }
      }
    }

    // Health-related responses
    if (
      lowerMessage.includes("health") ||
      lowerMessage.includes("wellness") ||
      lowerMessage.includes("diet") ||
      lowerMessage.includes("exercise")
    ) {
      const recentHealthEntries = userData.health.slice(-5)
      const mealEntries = userData.health.filter((h: any) => h.type === "meal")
      const exerciseEntries = userData.health.filter((h: any) => h.type === "exercise")

      if (recentHealthEntries.length === 0) {
        return {
          id: crypto.randomUUID(),
          type: "bot",
          content: `I don't see any health entries yet. Let's start tracking your wellness journey! 💪\n\n**South Indian Wellness Tips:**\n• Start with traditional breakfast like idli, dosa, or upma\n• Include curry leaves, turmeric, and coconut in your diet\n• Try yoga or pranayama for 15 minutes daily\n• Stay hydrated with coconut water or buttermilk\n• Take evening walks in your neighborhood\n\nWould you like to log your first health entry?`,
          timestamp: new Date(),
          suggestions: ["Log a meal", "Log exercise", "Health tips", "Go to Health page"],
        }
      }

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Your health tracking looks good! 📊\n\n**Recent Activity:**\n• Total entries: ${userData.health.length}\n• Meals logged: ${mealEntries.length}\n• Exercise sessions: ${exerciseEntries.length}\n\n**Suggestions:**\n• Try traditional South Indian superfoods like ragi, millets\n• Include more coconut-based dishes for healthy fats\n• Consider morning walks or evening yoga\n• Stay consistent with your tracking!\n\nKeep up the great work! 🌟`,
        timestamp: new Date(),
        suggestions: ["Log today's meal", "Exercise ideas", "Diet tips", "Go to Health page"],
      }
    }

    // Finance-related responses
    if (
      lowerMessage.includes("money") ||
      lowerMessage.includes("finance") ||
      lowerMessage.includes("budget") ||
      lowerMessage.includes("expense")
    ) {
      const totalIncome = userData.finance
        .filter((f: any) => f.type === "income")
        .reduce((sum: number, f: any) => sum + f.amount, 0)
      const totalExpenses = userData.finance
        .filter((f: any) => f.type === "expense")
        .reduce((sum: number, f: any) => sum + f.amount, 0)
      const savings = userData.finance
        .filter((f: any) => f.type === "saving")
        .reduce((sum: number, f: any) => sum + f.amount, 0)

      if (userData.finance.length === 0) {
        return {
          id: crypto.randomUUID(),
          type: "bot",
          content: `Let's start tracking your finances! 💰\n\n**South Indian Financial Wisdom:**\n• Follow the 50-30-20 rule (needs-wants-savings)\n• Invest in gold during festivals\n• Consider chit funds for community savings\n• Track temple donations and festival expenses\n• Save for family functions and weddings\n\n**Quick Tips:**\n• Use UPI for digital tracking\n• Budget for regional festivals\n• Plan for monsoon season expenses\n\nReady to start your financial journey?`,
          timestamp: new Date(),
          suggestions: ["Add income", "Track expenses", "Budget tips", "Go to Finance page"],
        }
      }

      const netWorth = totalIncome - totalExpenses + savings
      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Here's your financial overview: 📈\n\n💰 **Income**: ₹${totalIncome.toLocaleString()}\n💸 **Expenses**: ₹${totalExpenses.toLocaleString()}\n🏦 **Savings**: ₹${savings.toLocaleString()}\n📊 **Net Position**: ₹${netWorth.toLocaleString()}\n\n${netWorth > 0 ? "Great job maintaining a positive balance! 🎉" : "Consider reviewing your expenses to improve your financial health."}\n\n**Tip**: Track festival expenses separately to budget better for celebrations!`,
        timestamp: new Date(),
        suggestions: ["Add transaction", "Budget analysis", "Saving tips", "Go to Finance page"],
      }
    }

    // Travel-related responses
    if (
      lowerMessage.includes("travel") ||
      lowerMessage.includes("trip") ||
      lowerMessage.includes("places") ||
      lowerMessage.includes("visit")
    ) {
      const statesVisited = new Set(userData.travel.map((t: any) => t.state).filter(Boolean)).size
      const totalTrips = userData.travel.length

      if (totalTrips === 0) {
        return {
          id: crypto.randomUUID(),
          type: "bot",
          content: `Time to explore the beauty of South India! 🗺️\n\n**Must-Visit Places:**\n🏛️ **Tamil Nadu**: Madurai, Ooty, Kanyakumari\n🏰 **Karnataka**: Mysore, Hampi, Coorg\n🌴 **Kerala**: Munnar, Alleppey, Wayanad\n🏖️ **Andhra Pradesh**: Tirupati, Araku Valley\n🏛️ **Telangana**: Hyderabad, Warangal\n\n**Travel Tips:**\n• Plan during winter months (Oct-Feb)\n• Try local cuisines in each state\n• Book train tickets in advance\n• Carry light cotton clothes\n\nWhich state would you like to explore first?`,
          timestamp: new Date(),
          suggestions: ["Plan a trip", "Temple tour", "Hill stations", "Go to Travel page"],
        }
      }

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Your travel journey looks amazing! ✈️\n\n🗺️ **Travel Stats:**\n• Total trips: ${totalTrips}\n• States explored: ${statesVisited}/8 South Indian states\n• Average rating: ${userData.travel.length > 0 ? (userData.travel.reduce((sum: number, t: any) => sum + t.rating, 0) / userData.travel.length).toFixed(1) : 0}/5\n\n${statesVisited < 5 ? "You're doing great! Consider exploring more South Indian states." : "Wow! You're a true South Indian explorer! 🌟"}\n\n**Next Suggestions:**\n• Document local cuisines you tried\n• Visit during different seasons\n• Explore offbeat destinations`,
        timestamp: new Date(),
        suggestions: ["Add new trip", "Travel recommendations", "Best seasons", "Go to Travel page"],
      }
    }

    // Achievement-related responses
    if (
      lowerMessage.includes("achievement") ||
      lowerMessage.includes("badge") ||
      lowerMessage.includes("unlock") ||
      lowerMessage.includes("reward")
    ) {
      const unlockedAchievements = userData.achievements.filter((a: any) => a.unlocked)
      const totalAchievements = userData.achievements.length
      const legendaryAchievements = unlockedAchievements.filter((a: any) => a.rarity === "legendary")

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Your achievement progress: 🏆\n\n⭐ **Unlocked**: ${unlockedAchievements.length}/${totalAchievements} achievements\n🎯 **Completion**: ${totalAchievements > 0 ? Math.round((unlockedAchievements.length / totalAchievements) * 100) : 0}%\n👑 **Legendary**: ${legendaryAchievements.length} rare achievements\n\n${unlockedAchievements.length > 0 ? "Amazing progress! " : ""}${legendaryAchievements.length > 0 ? "You've unlocked legendary achievements - incredible! 🌟" : "Keep working towards those legendary achievements!"}\n\n**Recent Unlocks:**\n${
          unlockedAchievements
            .slice(-3)
            .map((a: any) => `• ${a.title}`)
            .join("\n") || "No recent achievements"
        }`,
        timestamp: new Date(),
        suggestions: [
          "View all achievements",
          "How to unlock more",
          "Legendary achievements",
          "Go to Achievements page",
        ],
      }
    }

    // Journal and reflection responses
    if (
      lowerMessage.includes("journal") ||
      lowerMessage.includes("reflect") ||
      lowerMessage.includes("write") ||
      lowerMessage.includes("thoughts")
    ) {
      const journalCount = userData.journal.length
      const recentEntries = userData.journal.slice(-3)

      if (journalCount === 0) {
        return {
          id: crypto.randomUUID(),
          type: "bot",
          content: `Journaling is a beautiful way to reflect and grow! 📖\n\n**Benefits of Daily Journaling:**\n• Improves mental clarity\n• Tracks personal growth\n• Preserves memories\n• Reduces stress\n• Enhances creativity\n\n**South Indian Journaling Ideas:**\n• Daily gratitude practice\n• Festival experiences\n• Family stories and traditions\n• Regional food discoveries\n• Spiritual insights\n\nWould you like to start your first journal entry?`,
          timestamp: new Date(),
          suggestions: ["Write first entry", "Gratitude practice", "Family memories", "Go to Journal page"],
        }
      }

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Your journaling journey is inspiring! 📝\n\n📖 **Journal Stats:**\n• Total entries: ${journalCount}\n• Recent activity: ${recentEntries.length > 0 ? "Active" : "Could use more consistency"}\n\n**Writing Insights:**\n${journalCount > 10 ? "You're building a wonderful habit! 🌟" : "Keep writing regularly to build the habit."}\n${journalCount > 50 ? "You have a rich collection of thoughts and memories!" : ""}\n\n**Suggestion**: Try writing about your cultural experiences, family traditions, or personal growth moments.`,
        timestamp: new Date(),
        suggestions: ["Write new entry", "Reflection prompts", "Gratitude log", "Go to Journal page"],
      }
    }

    // Motivation and encouragement
    if (
      lowerMessage.includes("motivate") ||
      lowerMessage.includes("inspire") ||
      lowerMessage.includes("encourage") ||
      lowerMessage.includes("help")
    ) {
      const motivationalQuotes = [
        "Every small step counts towards your bigger journey! 🌟",
        "Like the mighty banyan tree, grow your roots deep and branches wide! 🌳",
        "Success is like preparing a perfect biryani - it takes time, patience, and the right ingredients! 🍛",
        "Just as the monsoon brings life to the earth, your consistent efforts will bring growth to your life! 🌧️",
        "Be like the coconut palm - bend with the storms but never break! 🌴",
      ]

      const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `${randomQuote}\n\n**Your LifeHub Journey:**\n• You have ${user.lifePoints} life points - that's dedication! ⭐\n• Level ${user.level} - you're growing stronger! 💪\n• Every entry, every goal, every reflection matters\n\n**Remember**: Progress isn't always linear. Some days you'll soar like Garuda, other days you'll move steady like the tortoise. Both are valuable! 🐢\n\nWhat would you like to work on today?`,
        timestamp: new Date(),
        suggestions: ["Set a goal", "Track progress", "Write in journal", "Plan something fun"],
      }
    }

    // Focus and recommendations
    if (
      lowerMessage.includes("focus") ||
      lowerMessage.includes("improve") ||
      lowerMessage.includes("recommend") ||
      lowerMessage.includes("suggest")
    ) {
      const suggestions = []

      if (userData.goals.length === 0) suggestions.push("🎯 Set your first life goal")
      if (userData.health.length < 5) suggestions.push("❤️ Track your health more consistently")
      if (userData.journal.length < 3) suggestions.push("📖 Start journaling regularly")
      if (userData.finance.length === 0) suggestions.push("💰 Begin tracking your finances")
      if (userData.travel.length === 0) suggestions.push("🗺️ Plan and document your travels")

      if (suggestions.length === 0) {
        suggestions.push("🌟 You're doing great! Consider setting more challenging goals")
        suggestions.push("📚 Explore new learning resources")
        suggestions.push("🏆 Work towards unlocking legendary achievements")
      }

      return {
        id: crypto.randomUUID(),
        type: "bot",
        content: `Based on your LifeHub activity, here's what I recommend focusing on:\n\n${suggestions.slice(0, 3).join("\n")}\n\n**Pro Tip**: Choose one area to focus on this week. Consistency in one area is better than scattered efforts across many areas.\n\n**South Indian Wisdom**: "Konjam konjam-a poganum" (Little by little, we must go) - Small, consistent steps lead to big transformations! 🚶‍♂️`,
        timestamp: new Date(),
        suggestions: ["Set weekly focus", "View all modules", "Track daily habits", "Get specific tips"],
      }
    }

    // Default response with cultural touch
    const defaultResponses = [
      `I'm here to help you with your LifeHub journey! 🌟 I can assist with goals, health tracking, journaling, finances, travel planning, and more.\n\nWhat would you like to explore today?`,
      `Vanakkam! I'm your LifeHub assistant. Whether you want to track progress, set new goals, or get insights about your wellness journey, I'm here to help! 🙏\n\nWhat's on your mind?`,
      `Namaste! I can help you analyze your data, provide insights, and guide you on your personal growth journey. Think of me as your digital wellness companion! 🧘‍♂️\n\nHow can I assist you today?`,
    ]

    return {
      id: crypto.randomUUID(),
      type: "bot",
      content: defaultResponses[Math.floor(Math.random() * defaultResponses.length)],
      timestamp: new Date(),
      suggestions: ["Show my progress", "Set a goal", "Health insights", "Financial overview", "Travel plans"],
    }
  }

  const handleSendMessage = async (content?: string) => {
    const messageContent = content || inputValue.trim()
    if (!messageContent) return

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      type: "user",
      content: messageContent,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue("")

    const botResponse = await generateResponse(messageContent)
    setMessages((prev) => [...prev, botResponse])
  }

  const handleSuggestionClick = (suggestion: string) => {
    // Handle navigation suggestions
    if (suggestion.includes("Go to")) {
      const page = suggestion.split("Go to ")[1].replace(" page", "").toLowerCase()
      window.location.href = `/dashboard/${page}`
      return
    }

    handleSendMessage(suggestion)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <>
      {/* Chat Toggle Button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg z-50"
        size="icon"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </Button>
      {isOpen && (
        <Card className="fixed bottom-24 right-6 w-96 h-[500px] bg-slate-900/95 backdrop-blur-md border border-white/20 shadow-2xl z-50 flex flex-col">
          <CardHeader className="pb-3 border-b border-white/10">
            <CardTitle className="flex items-center space-x-2 text-white">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <span>LifeHub AI</span>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30 ml-auto">Online</Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="flex-1 overflow-hidden p-0">
            <div className="h-full flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message) => (
                  <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`flex items-start space-x-2 max-w-[80%] ${message.type === "user" ? "flex-row-reverse space-x-reverse" : ""}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${message.type === "user" ? "bg-blue-500" : "bg-gradient-to-r from-purple-500 to-pink-500"}`}
                      >
                        {message.type === "user" ? (
                          <User className="w-4 h-4 text-white" />
                        ) : (
                          <Bot className="w-4 h-4 text-white" />
                        )}
                      </div>
                      <div
                        className={`rounded-lg p-3 ${message.type === "user" ? "bg-blue-500 text-white" : "bg-white/10 text-white"}`}
                      >
                        <div className="text-sm whitespace-pre-line">{message.content}</div>
                        {message.suggestions && message.suggestions.length > 0 && (
                          <div className="mt-3 space-y-1">
                            {message.suggestions.map((suggestion, index) => (
                              <Button
                                key={index}
                                variant="outline"
                                size="sm"
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="text-xs h-7 bg-white/5 border-white/20 text-white hover:bg-white/20 mr-1 mb-1"
                              >
                                {suggestion}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex items-start space-x-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-white/10 rounded-lg p-3">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" />
                          <div
                            className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                            style={{ animationDelay: "0.1s" }}
                          />
                          <div
                            className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                            style={{ animationDelay: "0.2s" }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="border-t border-white/10 p-4">
                <div className="flex space-x-2">
                  <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask me anything about your LifeHub data..."
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                  <Button
                    onClick={() => handleSendMessage()}
                    disabled={!inputValue.trim() || isTyping}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                    size="icon"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  )
}
