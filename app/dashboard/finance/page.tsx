"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowLeft,
  Wallet,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  BarChart3,
  Calendar,
  Filter,
  Search,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@supabase/supabase-js"
import { Bar, Pie } from "react-chartjs-2"
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from "chart.js"

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement)

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

const supabase =
  SUPABASE_URL && !/your-project\.supabase\.co/i.test(SUPABASE_URL) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

interface FinanceRecord {
  id: string
  user_id: string
  type: "income" | "expense" | "saving" | "investment"
  amount: number
  category: string
  description: string
  date: string
  payment_method: string
  tags: string[]
  notes?: string
  created_at: string
}

export default function FinanceDashboardPage() {
  const [records, setRecords] = useState<FinanceRecord[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingRecord, setEditingRecord] = useState<FinanceRecord | null>(null)
  const [activeTab, setActiveTab] = useState("overview")
  const [filterType, setFilterType] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [dateRange, setDateRange] = useState("month")

  // Form fields
  const [formData, setFormData] = useState({
    type: "expense" as "income" | "expense" | "saving" | "investment",
    amount: "",
    category: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
    payment_method: "",
    tags: [""],
    notes: "",
  })

  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  // South Indian specific categories
  const categories = {
    income: [
      "Salary",
      "Business Income",
      "Freelancing",
      "Rental Income",
      "Investment Returns",
      "Bonus",
      "Festival Bonus",
      "Agricultural Income",
      "Pension",
      "Others",
    ],
    expense: [
      "Food & Dining",
      "Groceries",
      "Transportation",
      "Utilities",
      "Healthcare",
      "Education",
      "Entertainment",
      "Shopping",
      "Travel",
      "Religious/Temple",
      "Family Functions",
      "Rent/EMI",
      "Insurance",
      "Household Items",
      "Clothing",
      "Personal Care",
      "Gifts & Donations",
      "Others",
    ],
    saving: ["Fixed Deposit", "Savings Account", "PPF", "NSC", "Gold", "Others"],
    investment: ["Mutual Funds", "Stocks", "Real Estate", "Gold", "Crypto", "FD", "Others"],
  }

  const paymentMethods = [
    "Cash",
    "UPI",
    "Credit Card",
    "Debit Card",
    "Net Banking",
    "Cheque",
    "Digital Wallet",
    "Others",
  ]

  useEffect(() => {
    const userData = localStorage.getItem("lifehub_user")
    if (!userData) {
      router.push("/auth")
      return
    }
    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    loadRecords(parsedUser.id)
  }, [router])

  const loadRecords = async (userId: string) => {
    try {
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from("finance_records")
            .select("*")
            .eq("user_id", userId)
            .order("date", { ascending: false })

          if (error) throw error
          if (data) {
            const transformedData = data.map((record) => ({
              ...record,
              tags: Array.isArray(record.tags) ? record.tags : [],
            }))
            setRecords(transformedData)
            return
          }
        } catch (err) {
          console.warn("Supabase loadRecords failed, using local storage")
        }
      }
      const localRecords = JSON.parse(localStorage.getItem(`lifehub_finance_${userId}`) || "[]")
      setRecords(localRecords)
    } catch (error) {
      console.error("Error loading finance records:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      type: "expense",
      amount: "",
      category: "",
      description: "",
      date: new Date().toISOString().split("T")[0],
      payment_method: "",
      tags: [""],
      notes: "",
    })
    setShowAddForm(false)
    setEditingRecord(null)
  }

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const updateTag = (index: number, value: string) => {
    const newTags = [...formData.tags]
    newTags[index] = value
    setFormData((prev) => ({ ...prev, tags: newTags }))
  }

  const addTag = () => {
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, ""] }))
  }

  const removeTag = (index: number) => {
    const newTags = formData.tags.filter((_, i) => i !== index)
    setFormData((prev) => ({ ...prev, tags: newTags }))
  }

  const addRecord = async () => {
    if (!formData.amount || !formData.category || !user) return

    const validTags = formData.tags.filter((tag) => tag.trim() !== "")

    const newRecord: FinanceRecord = {
      id: crypto.randomUUID(),
      user_id: user.id,
      type: formData.type,
      amount: Number.parseFloat(formData.amount),
      category: formData.category,
      description: formData.description,
      date: formData.date,
      payment_method: formData.payment_method,
      tags: validTags,
      notes: formData.notes,
      created_at: new Date().toISOString(),
    }

    try {
      if (supabase) {
        try {
          const { data, error } = await supabase.from("finance_records").insert([newRecord]).select()
          if (error) throw error
          if (data) {
            const transformedRecord = {
              ...data[0],
              tags: Array.isArray(data[0].tags) ? data[0].tags : [],
            }
            setRecords([transformedRecord, ...records])
          }
        } catch (err) {
          console.warn("Supabase addRecord failed, storing locally")
          const updatedRecords = [newRecord, ...records]
          setRecords(updatedRecords)
          localStorage.setItem(`lifehub_finance_${user.id}`, JSON.stringify(updatedRecords))
        }
      } else {
        const updatedRecords = [newRecord, ...records]
        setRecords(updatedRecords)
        localStorage.setItem(`lifehub_finance_${user.id}`, JSON.stringify(updatedRecords))
      }

      resetForm()

      // Award points
      const updatedUser = { ...user, lifePoints: user.lifePoints + 10 }
      localStorage.setItem("lifehub_user", JSON.stringify(updatedUser))
    } catch (error) {
      console.error("Error adding finance record:", error)
    }
  }

  const deleteRecord = async (recordId: string) => {
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from("finance_records").delete().eq("id", recordId)
          if (error) throw error
        } catch (err) {
          console.warn("Supabase deleteRecord failed, using local fallback")
          const updatedRecords = records.filter((r) => r.id !== recordId)
          localStorage.setItem(`lifehub_finance_${user.id}`, JSON.stringify(updatedRecords))
        }
      } else {
        const updatedRecords = records.filter((r) => r.id !== recordId)
        localStorage.setItem(`lifehub_finance_${user.id}`, JSON.stringify(updatedRecords))
      }

      setRecords(records.filter((r) => r.id !== recordId))
    } catch (error) {
      console.error("Error deleting finance record:", error)
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "income":
        return "bg-green-500/20 text-green-400 border-green-500/30"
      case "expense":
        return "bg-red-500/20 text-red-400 border-red-500/30"
      case "saving":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30"
      case "investment":
        return "bg-purple-500/20 text-purple-400 border-purple-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "income":
        return <TrendingUp className="w-4 h-4" />
      case "expense":
        return <TrendingDown className="w-4 h-4" />
      case "saving":
        return <Wallet className="w-4 h-4" />
      case "investment":
        return <BarChart3 className="w-4 h-4" />
      default:
        return <IndianRupee className="w-4 h-4" />
    }
  }

  // Filter records
  const filteredRecords = records.filter((record) => {
    const matchesType = filterType === "all" || record.type === filterType
    const matchesCategory = filterCategory === "all" || record.category === filterCategory
    const matchesSearch =
      record.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.category.toLowerCase().includes(searchTerm.toLowerCase())

    // Date range filter
    const recordDate = new Date(record.date)
    const now = new Date()
    let matchesDate = true

    if (dateRange === "week") {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      matchesDate = recordDate >= weekAgo
    } else if (dateRange === "month") {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      matchesDate = recordDate >= monthAgo
    } else if (dateRange === "year") {
      const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
      matchesDate = recordDate >= yearAgo
    }

    return matchesType && matchesCategory && matchesSearch && matchesDate
  })

  // Calculate statistics
  const totalIncome = filteredRecords.filter((r) => r.type === "income").reduce((sum, r) => sum + r.amount, 0)
  const totalExpenses = filteredRecords.filter((r) => r.type === "expense").reduce((sum, r) => sum + r.amount, 0)
  const totalSavings = filteredRecords.filter((r) => r.type === "saving").reduce((sum, r) => sum + r.amount, 0)
  const totalInvestments = filteredRecords.filter((r) => r.type === "investment").reduce((sum, r) => sum + r.amount, 0)
  const netWorth = totalIncome - totalExpenses + totalSavings + totalInvestments

  // Chart data
  const chartData = {
    labels: ["Income", "Expenses", "Savings", "Investments"],
    datasets: [
      {
        label: "Amount (₹)",
        data: [totalIncome, totalExpenses, totalSavings, totalInvestments],
        backgroundColor: ["#10b981", "#ef4444", "#3b82f6", "#8b5cf6"],
        borderColor: ["#059669", "#dc2626", "#2563eb", "#7c3aed"],
        borderWidth: 1,
      },
    ],
  }

  const pieData = {
    labels: ["Income", "Expenses", "Savings", "Investments"],
    datasets: [
      {
        data: [totalIncome, totalExpenses, totalSavings, totalInvestments],
        backgroundColor: ["#10b981", "#ef4444", "#3b82f6", "#8b5cf6"],
        borderColor: ["#059669", "#dc2626", "#2563eb", "#7c3aed"],
        borderWidth: 2,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
        labels: {
          color: "#ffffff",
        },
      },
      title: {
        display: true,
        text: "Financial Overview",
        color: "#ffffff",
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          color: "#ffffff",
        },
        grid: {
          color: "rgba(255, 255, 255, 0.1)",
        },
      },
      x: {
        ticks: {
          color: "#ffffff",
        },
        grid: {
          color: "rgba(255, 255, 255, 0.1)",
        },
      },
    },
  }

  const pieOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: "#ffffff",
        },
      },
    },
  }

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
                <h1 className="text-xl sm:text-2xl font-bold text-white">Finance Tracker</h1>
                <p className="text-gray-400 text-sm">Manage your money wisely</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge
                className={
                  netWorth >= 0
                    ? "bg-green-500/20 text-green-400 border-green-500/30"
                    : "bg-red-500/20 text-red-400 border-red-500/30"
                }
              >
                <IndianRupee className="w-4 h-4 mr-1" />₹{Math.abs(netWorth).toLocaleString()}{" "}
                {netWorth >= 0 ? "Surplus" : "Deficit"}
              </Badge>
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                <BarChart3 className="w-4 h-4 mr-1" />
                {filteredRecords.length} records
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <TrendingUp className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">₹{totalIncome.toLocaleString()}</div>
              <div className="text-gray-400 text-sm">Total Income</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <TrendingDown className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">₹{totalExpenses.toLocaleString()}</div>
              <div className="text-gray-400 text-sm">Total Expenses</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <Wallet className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">₹{totalSavings.toLocaleString()}</div>
              <div className="text-gray-400 text-sm">Total Savings</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border border-white/10">
            <CardContent className="p-4 text-center">
              <BarChart3 className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">₹{totalInvestments.toLocaleString()}</div>
              <div className="text-gray-400 text-sm">Investments</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white/5 border border-white/10">
            <TabsTrigger value="overview" className="text-white data-[state=active]:bg-white/20">
              Overview
            </TabsTrigger>
            <TabsTrigger value="add-record" className="text-white data-[state=active]:bg-white/20">
              Add Record
            </TabsTrigger>
            <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-white/20">
              Analytics
            </TabsTrigger>
            <TabsTrigger value="records" className="text-white data-[state=active]:bg-white/20">
              All Records
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Filters */}
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search transactions..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-full sm:w-40 bg-white/5 border-white/20 text-white">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      <SelectItem value="all" className="text-white hover:bg-white/10">
                        All Types
                      </SelectItem>
                      <SelectItem value="income" className="text-white hover:bg-white/10">
                        Income
                      </SelectItem>
                      <SelectItem value="expense" className="text-white hover:bg-white/10">
                        Expenses
                      </SelectItem>
                      <SelectItem value="saving" className="text-white hover:bg-white/10">
                        Savings
                      </SelectItem>
                      <SelectItem value="investment" className="text-white hover:bg-white/10">
                        Investments
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger className="w-full sm:w-40 bg-white/5 border-white/20 text-white">
                      <Calendar className="w-4 h-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-white/20">
                      <SelectItem value="week" className="text-white hover:bg-white/10">
                        This Week
                      </SelectItem>
                      <SelectItem value="month" className="text-white hover:bg-white/10">
                        This Month
                      </SelectItem>
                      <SelectItem value="year" className="text-white hover:bg-white/10">
                        This Year
                      </SelectItem>
                      <SelectItem value="all" className="text-white hover:bg-white/10">
                        All Time
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                {filteredRecords.length === 0 ? (
                  <div className="text-center py-12">
                    <Wallet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No transactions found</h3>
                    <p className="text-gray-400 mb-4">Start tracking your finances by adding your first transaction.</p>
                    <Button
                      onClick={() => setActiveTab("add-record")}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Transaction
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredRecords.slice(0, 10).map((record) => (
                      <div
                        key={record.id}
                        className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                      >
                        <div className="flex items-center space-x-4">
                          <div className={`p-2 rounded-lg ${getTypeColor(record.type)}`}>
                            {getTypeIcon(record.type)}
                          </div>
                          <div>
                            <h4 className="text-white font-medium">{record.description || record.category}</h4>
                            <div className="flex items-center space-x-2 text-sm text-gray-400">
                              <span>{record.category}</span>
                              <span>•</span>
                              <span>{new Date(record.date).toLocaleDateString()}</span>
                              {record.payment_method && (
                                <>
                                  <span>•</span>
                                  <span>{record.payment_method}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="text-right">
                            <div
                              className={`font-bold ${record.type === "income" ? "text-green-400" : record.type === "expense" ? "text-red-400" : "text-blue-400"}`}
                            >
                              {record.type === "expense" ? "-" : "+"}₹{record.amount.toLocaleString()}
                            </div>
                            <Badge className={getTypeColor(record.type)} variant="outline">
                              {record.type}
                            </Badge>
                          </div>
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
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Add Record Tab */}
          <TabsContent value="add-record" className="space-y-6">
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Add Financial Record</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Type Selection */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {["income", "expense", "saving", "investment"].map((type) => (
                    <Button
                      key={type}
                      variant={formData.type === type ? "default" : "outline"}
                      onClick={() => updateFormData("type", type)}
                      className={
                        formData.type === type
                          ? getTypeColor(type).replace("bg-", "bg-").replace("/20", "")
                          : "border-white/20 text-white hover:bg-white/10"
                      }
                    >
                      {getTypeIcon(type)}
                      <span className="ml-2 capitalize">{type}</span>
                    </Button>
                  ))}
                </div>

                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-white">Amount (₹) *</Label>
                    <Input
                      type="number"
                      placeholder="e.g., 5000"
                      value={formData.amount}
                      onChange={(e) => updateFormData("amount", e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white">Category *</Label>
                    <Select value={formData.category} onValueChange={(value) => updateFormData("category", value)}>
                      <SelectTrigger className="bg-white/5 border-white/20 text-white">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-white/20">
                        {categories[formData.type].map((category) => (
                          <SelectItem key={category} value={category} className="text-white hover:bg-white/10">
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-white">Date *</Label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => updateFormData("date", e.target.value)}
                      className="bg-white/5 border-white/20 text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white">Payment Method</Label>
                    <Select
                      value={formData.payment_method}
                      onValueChange={(value) => updateFormData("payment_method", value)}
                    >
                      <SelectTrigger className="bg-white/5 border-white/20 text-white">
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-white/20">
                        {paymentMethods.map((method) => (
                          <SelectItem key={method} value={method} className="text-white hover:bg-white/10">
                            {method}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-white">Description</Label>
                  <Input
                    placeholder="e.g., Grocery shopping at Spencer's"
                    value={formData.description}
                    onChange={(e) => updateFormData("description", e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <Label className="text-white">Tags</Label>
                  {formData.tags.map((tag, index) => (
                    <div key={index} className="flex space-x-2">
                      <Input
                        placeholder="e.g., monthly, essential"
                        value={tag}
                        onChange={(e) => updateTag(index, e.target.value)}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => removeTag(index)}
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" size="sm" onClick={addTag} className="bg-white/10 hover:bg-white/20 text-white">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Tag
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label className="text-white">Notes</Label>
                  <Textarea
                    placeholder="Additional notes..."
                    value={formData.notes}
                    onChange={(e) => updateFormData("notes", e.target.value)}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>

                <div className="flex space-x-4">
                  <Button
                    onClick={addRecord}
                    disabled={!formData.amount || !formData.category}
                    className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Record
                  </Button>
                  <Button
                    onClick={resetForm}
                    variant="outline"
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Financial Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <Bar data={chartData} options={chartOptions} />
                </CardContent>
              </Card>
              <Card className="bg-white/5 backdrop-blur-md border border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <Pie data={pieData} options={pieOptions} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* All Records Tab */}
          <TabsContent value="records" className="space-y-6">
            <Card className="bg-white/5 backdrop-blur-md border border-white/10">
              <CardHeader>
                <CardTitle className="text-white">All Financial Records</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredRecords.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`p-2 rounded-lg ${getTypeColor(record.type)}`}>{getTypeIcon(record.type)}</div>
                        <div>
                          <h4 className="text-white font-medium">{record.description || record.category}</h4>
                          <div className="flex items-center space-x-2 text-sm text-gray-400">
                            <span>{record.category}</span>
                            <span>•</span>
                            <span>{new Date(record.date).toLocaleDateString()}</span>
                            {record.payment_method && (
                              <>
                                <span>•</span>
                                <span>{record.payment_method}</span>
                              </>
                            )}
                          </div>
                          {record.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {record.tags.map((tag, index) => (
                                <Badge key={index} className="bg-gray-500/20 text-gray-400 border-gray-500/30 text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-right">
                          <div
                            className={`font-bold ${record.type === "income" ? "text-green-400" : record.type === "expense" ? "text-red-400" : "text-blue-400"}`}
                          >
                            {record.type === "expense" ? "-" : "+"}₹{record.amount.toLocaleString()}
                          </div>
                          <Badge className={getTypeColor(record.type)} variant="outline">
                            {record.type}
                          </Badge>
                        </div>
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
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
