"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useRefresh } from "@/lib/refresh-context"

interface Advance {
  id: string
  advance_date: string
  amount: number
  advance_type: string
  description: string
  employee_id?: string
}

export default function AdvancesTracker({ userId }: { userId: string }) {
  const [advances, setAdvances] = useState<Advance[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [filterType, setFilterType] = useState<"all" | "owner" | "staff">("all")
  const { refreshTrigger } = useRefresh()

  const fetchAdvances = async (year: number, month: number) => {
    const supabase = createClient()

    const monthStr = String(month).padStart(2, "0")
    const startDate = `${year}-${monthStr}-09`

    let endDate: string
    if (month === 12) {
      endDate = `${year + 1}-01-09`
    } else {
      endDate = `${year}-${String(month + 1).padStart(2, "0")}-09`
    }

    const { data } = await supabase
      .from("advances")
      .select("*")
      .eq("user_id", userId)
      .gte("advance_date", startDate)
      .lt("advance_date", endDate)
      .order("advance_date", { ascending: false })

    setAdvances(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchAdvances(selectedYear, selectedMonth)
  }, [userId, selectedYear, selectedMonth])

  useEffect(() => {
    fetchAdvances(selectedYear, selectedMonth)
  }, [refreshTrigger, selectedYear, selectedMonth])

  if (loading) return <div>Chargement...</div>

  const filteredAdvances = advances.filter((a) => {
    if (filterType === "owner") {
      return !a.employee_id
    } else if (filterType === "staff") {
      return a.employee_id
    }
    return true
  })

  const totalHadjAdvances = filteredAdvances
    .filter((a) => a.advance_type === "owner_hadj")
    .reduce((sum, a) => sum + a.amount, 0)

  const totalDjamelAdvances = filteredAdvances
    .filter((a) => a.advance_type === "owner_djamel")
    .reduce((sum, a) => sum + a.amount, 0)

  const totalStaffAdvances = filteredAdvances
    .filter((a) => a.employee_id && a.advance_type !== "owner_djamel" && a.advance_type !== "owner_hadj")
    .reduce((sum, a) => sum + a.amount, 0)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avance Djamel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{totalDjamelAdvances.toFixed(2)} DA</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avance Hadj</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{totalHadjAdvances.toFixed(2)} DA</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avances Personnel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{totalStaffAdvances.toFixed(2)} DA</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historique des Avances</CardTitle>
          <CardDescription>Avances du mois (9 au 8 du mois suivant)</CardDescription>
          <div className="flex gap-4 mt-4 flex-wrap">
            <div className="flex gap-2">
              <label className="text-sm font-medium">Année:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number.parseInt(e.target.value))}
                className="border rounded px-2 py-1 text-sm"
              >
                {[new Date().getFullYear() - 2, new Date().getFullYear() - 1, new Date().getFullYear()].map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <label className="text-sm font-medium">Mois:</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number.parseInt(e.target.value))}
                className="border rounded px-2 py-1 text-sm"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
                  const monthName = new Date(selectedYear, month - 1).toLocaleDateString("fr-FR", { month: "long" })
                  return (
                    <option key={month} value={month}>
                      {monthName}
                    </option>
                  )
                })}
              </select>
            </div>
            <div className="flex gap-2">
              <label className="text-sm font-medium">Type:</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as "all" | "owner" | "staff")}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="all">Tous</option>
                <option value="owner">Propriétaires</option>
                <option value="staff">Personnel</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredAdvances.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune avance enregistrée pour cette période</p>
            ) : (
              filteredAdvances.map((adv) => (
                <div key={adv.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          adv.advance_type === "owner_djamel"
                            ? "default"
                            : adv.advance_type === "owner_hadj"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {adv.advance_type === "owner_djamel"
                          ? "Avance Djamel"
                          : adv.advance_type === "owner_hadj"
                            ? "Avance Hadj"
                            : "Personnel"}
                      </Badge>
                      <span className="font-medium">{adv.description}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{adv.advance_date}</p>
                  </div>
                  <div className="font-semibold text-lg">{adv.amount.toFixed(2)} DA</div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
