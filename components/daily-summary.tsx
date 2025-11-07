"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useRefresh } from "@/lib/refresh-context"

interface DailyEntry {
  id: string
  entry_date: string
  recette: number
  doctor2_daily_total: number
  frais_cabinet: number
  utilities: number
  hijama_amount: number
  cabinet_ortho_amount: number
  monnaie: number
  notes: string
}

export default function DailySummary({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<DailyEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().split("-").slice(0, 2).join("-"))
  const { refreshTrigger } = useRefresh()

  const fetchEntries = async (userIdParam: string, monthParam: string) => {
    console.log("[v0] Fetching entries for user", userIdParam, "month", monthParam)
    try {
      const supabase = createClient()

      const [year, month] = monthParam.split("-").map(Number)
      const nextMonth = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`

      const { data, error } = await supabase
        .from("daily_transactions")
        .select("*")
        .eq("user_id", userIdParam)
        .gte("entry_date", `${monthParam}-01`)
        .lt("entry_date", `${nextMonth}-01`)
        .order("entry_date", { ascending: false })

      if (error) {
        console.error("[v0] Supabase error:", error.message, error.details)
        setEntries([])
        setLoading(false)
        return
      }

      console.log("[v0] Fetched entries count:", data?.length || 0)
      console.log("[v0] First entry sample:", data?.[0])

      setEntries(data || [])
      setLoading(false)
    } catch (err) {
      console.error("[v0] Error fetching entries:", err)
      setEntries([])
      setLoading(false)
    }
  }

  useEffect(() => {
    if (userId) {
      fetchEntries(userId, selectedMonth)
    }
  }, [userId, selectedMonth])

  useEffect(() => {
    if (userId) {
      console.log("[v0] Refresh triggered, refetching entries")
      fetchEntries(userId, selectedMonth)
    }
  }, [refreshTrigger, userId, selectedMonth])

  if (loading) return <div>Chargement...</div>

  const totalRevenue = entries.reduce((sum, e) => sum + e.recette + e.doctor2_daily_total, 0)
  const totalExpenses = entries.reduce(
    (sum, e) => sum + e.frais_cabinet + e.utilities + e.hijama_amount + e.cabinet_ortho_amount + e.monnaie,
    0,
  )
  const netBalance = totalRevenue - totalExpenses

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Revenus du mois</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{totalRevenue.toFixed(2)} DA</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Dépenses du mois</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{totalExpenses.toFixed(2)} DA</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Solde Net</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
              {netBalance.toFixed(2)} DA
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détail journalier</CardTitle>
          <CardDescription>Entrées quotidiennes pour {selectedMonth}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Recette</TableHead>
                  <TableHead className="text-right">Médecin</TableHead>
                  <TableHead className="text-right">Frais Cabinet</TableHead>
                  <TableHead className="text-right">Utilitaires</TableHead>
                  <TableHead className="text-right">Hijama</TableHead>
                  <TableHead className="text-right">Cabinet Ortho</TableHead>
                  <TableHead className="text-right">Solde</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-4">
                      Aucune entrée pour cette période
                    </TableCell>
                  </TableRow>
                ) : (
                  entries.map((entry) => {
                    const revenue = entry.recette + entry.doctor2_daily_total
                    const expenses =
                      entry.frais_cabinet +
                      entry.utilities +
                      entry.hijama_amount +
                      entry.cabinet_ortho_amount +
                      entry.monnaie
                    const balance = revenue - expenses
                    return (
                      <TableRow key={entry.id}>
                        <TableCell>{entry.entry_date}</TableCell>
                        <TableCell className="text-right text-green-600 font-medium">
                          {entry.recette.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-green-600 font-medium">
                          {entry.doctor2_daily_total.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-red-600">{entry.frais_cabinet.toFixed(2)}</TableCell>
                        <TableCell className="text-right text-red-600">{entry.utilities.toFixed(2)}</TableCell>
                        <TableCell className="text-right text-red-600">{entry.hijama_amount.toFixed(2)}</TableCell>
                        <TableCell className="text-right text-red-600">
                          {entry.cabinet_ortho_amount.toFixed(2)}
                        </TableCell>
                        <TableCell
                          className={`text-right font-bold ${balance >= 0 ? "text-green-600" : "text-red-600"}`}
                        >
                          {balance.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
