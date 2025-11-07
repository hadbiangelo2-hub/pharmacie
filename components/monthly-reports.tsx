"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface DailyEntry {
  entry_date: string
  total_cash_in: number
  total_cash_out: number
  total_card_in: number
  total_card_out: number
}

export default function MonthlyReports({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<DailyEntry[]>([])
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEntries = async () => {
      setLoading(true)
      const supabase = createClient()
      const [year, monthNum] = month.split("-")
      const startDate = `${year}-${monthNum}-01`
      const endDate = new Date(Number.parseInt(year), Number.parseInt(monthNum), 0).toISOString().slice(0, 10)

      const { data } = await supabase
        .from("daily_entries")
        .select("*")
        .eq("user_id", userId)
        .gte("entry_date", startDate)
        .lte("entry_date", endDate)
        .order("entry_date", { ascending: true })

      setEntries(data || [])
      setLoading(false)
    }
    fetchEntries()
  }, [month, userId])

  const totals = entries.reduce(
    (acc, entry) => ({
      cashIn: acc.cashIn + entry.total_cash_in,
      cashOut: acc.cashOut + entry.total_cash_out,
      cardIn: acc.cardIn + entry.total_card_in,
      cardOut: acc.cardOut + entry.total_card_out,
    }),
    { cashIn: 0, cashOut: 0, cardIn: 0, cardOut: 0 },
  )

  const netTotal = totals.cashIn + totals.cardIn - totals.cashOut - totals.cardOut

  if (loading) {
    return <div>Chargement...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Mois</label>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 border border-input rounded-md"
        />
      </div>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Aucune donnée pour ce mois</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Espèces</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entrées:</span>
                  <span className="font-semibold text-green-600">{totals.cashIn.toFixed(2)} €</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sorties:</span>
                  <span className="font-semibold text-red-600">{totals.cashOut.toFixed(2)} €</span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="text-muted-foreground">Bilan:</span>
                  <span
                    className={`font-bold ${totals.cashIn - totals.cashOut >= 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    {(totals.cashIn - totals.cashOut).toFixed(2)} €
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Carte Bancaire</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entrées:</span>
                  <span className="font-semibold text-green-600">{totals.cardIn.toFixed(2)} €</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sorties:</span>
                  <span className="font-semibold text-red-600">{totals.cardOut.toFixed(2)} €</span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="text-muted-foreground">Bilan:</span>
                  <span
                    className={`font-bold ${totals.cardIn - totals.cardOut >= 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    {(totals.cardIn - totals.cardOut).toFixed(2)} €
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Bilan Global</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Entrées:</span>
                <span className="font-semibold text-green-600">{(totals.cashIn + totals.cardIn).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Sorties:</span>
                <span className="font-semibold text-red-600">{(totals.cashOut + totals.cardOut).toFixed(2)} €</span>
              </div>
              <div className="border-t pt-2 flex justify-between text-base">
                <span className="font-semibold">Résultat Net:</span>
                <span className={`font-bold text-lg ${netTotal >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {netTotal.toFixed(2)} €
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Évolution Quotidienne</CardTitle>
              <CardDescription>Entrées et sorties par jour</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2">Date</th>
                      <th className="text-right py-2 px-2">Entrées Espèces</th>
                      <th className="text-right py-2 px-2">Sorties Espèces</th>
                      <th className="text-right py-2 px-2">Entrées Carte</th>
                      <th className="text-right py-2 px-2">Sorties Carte</th>
                      <th className="text-right py-2 px-2">Bilan Jour</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => {
                      const dailyBalance =
                        entry.total_cash_in + entry.total_card_in - entry.total_cash_out - entry.total_card_out
                      return (
                        <tr key={entry.entry_date} className="border-b hover:bg-muted/50">
                          <td className="py-2 px-2">
                            {new Date(entry.entry_date).toLocaleDateString("fr-FR", {
                              month: "short",
                              day: "numeric",
                            })}
                          </td>
                          <td className="text-right py-2 px-2 text-green-600 font-semibold">
                            {entry.total_cash_in.toFixed(2)} €
                          </td>
                          <td className="text-right py-2 px-2 text-red-600 font-semibold">
                            {entry.total_cash_out.toFixed(2)} €
                          </td>
                          <td className="text-right py-2 px-2 text-green-600 font-semibold">
                            {entry.total_card_in.toFixed(2)} €
                          </td>
                          <td className="text-right py-2 px-2 text-red-600 font-semibold">
                            {entry.total_card_out.toFixed(2)} €
                          </td>
                          <td
                            className={`text-right py-2 px-2 font-bold ${dailyBalance >= 0 ? "text-green-600" : "text-red-600"}`}
                          >
                            {dailyBalance.toFixed(2)} €
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
