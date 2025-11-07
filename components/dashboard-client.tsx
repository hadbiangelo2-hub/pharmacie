"use client"

import type { User } from "@supabase/supabase-js"
import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import DailyEntryForm from "./daily-entry-form"
import DailySummary from "./daily-summary"
import AdvancesTracker from "./advances-tracker"
import UserProfile from "./user-profile"
import SalarySettlement from "./salary-settlement"
import EmployeesManagement from "./employees-management"
import { initializeEmployees } from "@/app/actions/initialize-employees"
import { RefreshProvider } from "@/lib/refresh-context"
import EarningsReport from "./earnings-report"

interface Profile {
  first_name: string
  clinic_name: string
}

export default function DashboardClient({ user }: { user: User }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProfileAndInitialize = async () => {
      const supabase = createClient()
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single()
      setProfile(data)

      await initializeEmployees()

      setLoading(false)
    }
    fetchProfileAndInitialize()
  }, [user.id])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = "/"
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Chargement...</div>
  }

  return (
    <RefreshProvider>
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card">
          <div className="container flex items-center justify-between h-16 px-4">
            <div>
              <h1 className="text-2xl font-bold text-primary">{profile?.clinic_name || "Gestion Financière"}</h1>
              <p className="text-sm text-muted-foreground">Bienvenue, {profile?.first_name}</p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              Se déconnecter
            </Button>
          </div>
        </header>

        <main className="container px-4 py-8">
          <Tabs defaultValue="entries" className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              <TabsTrigger value="entries">Nouvelle Entrée</TabsTrigger>
              <TabsTrigger value="summary">Résumé Quotidien</TabsTrigger>
              <TabsTrigger value="advances">Avances</TabsTrigger>
              <TabsTrigger value="employees">Employés</TabsTrigger>
              <TabsTrigger value="salary">Salaires</TabsTrigger>
              <TabsTrigger value="earnings">Revenus</TabsTrigger>
              <TabsTrigger value="profile">Profil</TabsTrigger>
            </TabsList>

            <TabsContent value="entries" className="space-y-4">
              <DailyEntryForm userId={user.id} />
            </TabsContent>

            <TabsContent value="summary" className="space-y-4">
              <DailySummary userId={user.id} />
            </TabsContent>

            <TabsContent value="advances" className="space-y-4">
              <AdvancesTracker userId={user.id} />
            </TabsContent>

            <TabsContent value="employees" className="space-y-4">
              <EmployeesManagement userId={user.id} />
            </TabsContent>

            <TabsContent value="salary" className="space-y-4">
              <SalarySettlement userId={user.id} />
            </TabsContent>

            <TabsContent value="earnings" className="space-y-4">
              <EarningsReport userId={user.id} />
            </TabsContent>

            <TabsContent value="profile">
              <UserProfile userId={user.id} profile={profile} />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </RefreshProvider>
  )
}
