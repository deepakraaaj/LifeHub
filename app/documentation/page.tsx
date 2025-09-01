"use client"

import Link from "next/link"
import { ArrowLeft, BookOpen } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

/**
 * LifeHub in-app documentation page.
 * Provides a high-level overview of the product plus
 * placeholder sections for future, more detailed docs.
 */
export default function DocumentationPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-gray-300">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-white/5 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                  <ArrowLeft className="h-5 w-5" />
                  <span className="sr-only">Back to dashboard</span>
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white sm:text-2xl">LifeHub Documentation</h1>
                <p className="text-sm text-gray-400">Complete guide to using LifeHub</p>
              </div>
            </div>

            <Badge className="flex items-center gap-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white">
              <BookOpen className="h-4 w-4" />
              v1.0
            </Badge>
          </div>
        </div>
      </header>

      {/* ── Content ────────────────────────────────────────────── */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <Tabs defaultValue="overview" className="space-y-6">
          {/* Tab list */}
          <TabsList className="grid w-full grid-cols-3 gap-2 bg-white/5 p-1 backdrop-blur-md sm:grid-cols-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="modules">Modules</TabsTrigger>
            <TabsTrigger value="features">Features</TabsTrigger>
            <TabsTrigger value="technical">Technical</TabsTrigger>
            <TabsTrigger value="api">API</TabsTrigger>
            <TabsTrigger value="support">Support</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <Card className="border-white/10 bg-white/5 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">Welcome to LifeHub</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-lg">
                  LifeHub is a comprehensive personal wellness and productivity platform designed to help you achieve
                  your life goals.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Modules */}
          <TabsContent value="modules">
            <Card className="border-white/10 bg-white/5 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Modules</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-6">
                  <li>Goals</li>
                  <li>Health</li>
                  <li>Finance</li>
                  <li>Journal</li>
                  <li>Travel</li>
                  <li>Gratitude</li>
                  <li>Notes</li>
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Features */}
          <TabsContent value="features">
            <Card className="border-white/10 bg-white/5 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Features</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-6">
                  <li>Gamified experience with points and levels</li>
                  <li>Offline-first with cloud sync</li>
                  <li>Privacy-focused data handling</li>
                  <li>Multi-language support (coming soon)</li>
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Technical */}
          <TabsContent value="technical">
            <Card className="border-white/10 bg-white/5 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Technical</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Built with Next.js 15, Supabase, shadcn/ui, Tailwind CSS, and the latest web technologies.</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API */}
          <TabsContent value="api">
            <Card className="border-white/10 bg-white/5 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">API</CardTitle>
              </CardHeader>
              <CardContent>
                <p>RESTful and GraphQL APIs are planned for future releases. Stay tuned!</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Support */}
          <TabsContent value="support">
            <Card className="border-white/10 bg-white/5 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Support</CardTitle>
              </CardHeader>
              <CardContent>
                <p>
                  Need help? Reach out at{" "}
                  <a href="mailto:support@lifehub.com" className="text-purple-300 underline">
                    support@lifehub.com
                  </a>
                  .
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
