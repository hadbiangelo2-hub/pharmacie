"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useRefresh } from "@/lib/refresh-context"

interface EarningsData {
  month: string
  totalRecette: number
  totalDoctor2: number
  totalExpenses: number
  avanceDjamel: number
  avanceMedecinAssocie: number
  totalOwnerAdvances: number
  netEarnings: number
}

export default function EarningsReport({ userId }: { userId: string }) {
  const [earnings, setEarnings] = useState<EarningsData[]>([])
  const [loading, setLoading] = useState(true)
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear())
  const [resetting, setResetting] = useState(false)
  const { refreshTrigger } = useRefresh()

  useEffect(() => {
    const fetchEarnings = async () => {
      setLoading(true)
      const supabase = createClient()

      const monthlyData: { [key: string]: EarningsData } = {}

      // Generate all month-year combinations for the year
      const months: string[] = []
      for (let i = 1; i <= 12; i++) {
        months.push(`${yearFilter}-${String(i).padStart(2, "0")}`)
      }

      // For each month, fetch data from 9th to 8th of next month
      for (const monthKey of months) {
        const [year, month] = monthKey.split("-").map(Number)
        const startDate = `${monthKey}-09`

        let endDate: string
        if (month === 12) {
          endDate = `${year + 1}-01-09`
        } else {
          endDate = `${year}-${String(month + 1).padStart(2, "0")}-09`
        }

        monthlyData[monthKey] = {
          month: monthKey,
          totalRecette: 0,
          totalDoctor2: 0,
          totalExpenses: 0,
          avanceDjamel: 0,
          avanceMedecinAssocie: 0,
          totalOwnerAdvances: 0,
          netEarnings: 0,
        }

        const { data: transactions } = await supabase
          .from("daily_transactions")
          .select("*")
          .eq("user_id", userId)
          .gte("entry_date", startDate)
          .lt("entry_date", endDate)

        if (transactions) {
          transactions.forEach((tx) => {
            monthlyData[monthKey].totalRecette += tx.recette || 0
            monthlyData[monthKey].totalDoctor2 +=
              (tx.doctor2_consultations_count || 0) * (tx.doctor2_amount_per_consultation || 0)
            monthlyData[monthKey].totalExpenses +=
              (tx.monnaie || 0) +
              (tx.frais_cabinet || 0) +
              (tx.utilities || 0) +
              (tx.hijama_amount || 0) +
              (tx.cabinet_ortho_amount || 0)
          })
        }

        const { data: advances } = await supabase
          .from("advances")
          .select("*")
          .eq("user_id", userId)
          .is("employee_id", null)
          .gte("advance_date", startDate)
          .lt("advance_date", endDate)

        if (advances) {
          advances.forEach((adv) => {
            if (adv.advance_type === "owner_djamel") {
              monthlyData[monthKey].avanceDjamel += adv.amount || 0
            } else if (adv.advance_type === "owner_hadj") {
              monthlyData[monthKey].avanceMedecinAssocie += adv.amount || 0
            }
            monthlyData[monthKey].totalOwnerAdvances += adv.amount || 0
          })
        }

        monthlyData[monthKey].netEarnings =
          monthlyData[monthKey].totalRecette +
          monthlyData[monthKey].totalDoctor2 -
          monthlyData[monthKey].totalExpenses -
          monthlyData[monthKey].totalOwnerAdvances
      }

      setEarnings(Object.values(monthlyData))
      setLoading(false)
    }

    fetchEarnings()
  }, [userId, yearFilter, refreshTrigger])

  const handleResetAdvances = async () => {
    if (!confirm("Êtes-vous sûr de vouloir réinitialiser les avances? Cette action ne peut pas être annulée.")) {
      return
    }

    setResetting(true)
    const supabase = createClient()

    const { error } = await supabase.from("advances").delete().eq("user_id", userId).is("employee_id", null)

    if (error) {
      console.error("[v0] Error resetting advances:", error)
      alert("Erreur lors de la réinitialisation des avances")
    } else {
      alert("Avances réinitialisées avec succès")
      setEarnings([])
      setLoading(true)
      setResetting(false)
    }
  }

  const totalAnnual = earnings.reduce(
    (sum, m) => ({
      totalRecette: sum.totalRecette + m.totalRecette,
      totalDoctor2: sum.totalDoctor2 + m.totalDoctor2,
      totalExpenses: sum.totalExpenses + m.totalExpenses,
      avanceDjamel: sum.avanceDjamel + m.avanceDjamel,
      avanceMedecinAssocie: sum.avanceMedecinAssocie + m.avanceMedecinAssocie,
      totalOwnerAdvances: sum.totalOwnerAdvances + m.totalOwnerAdvances,
      netEarnings: sum.netEarnings + m.netEarnings,
    }),
    {
      totalRecette: 0,
      totalDoctor2: 0,
      totalExpenses: 0,
      avanceDjamel: 0,
      avanceMedecinAssocie: 0,
      totalOwnerAdvances: 0,
      netEarnings: 0,
    },
  )

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">Chargement des données...</CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Rapport des Revenus</CardTitle>
          <CardDescription>Revenus et bénéfices par mois (9 au 8 du mois suivant)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 justify-between items-center flex-wrap">
            <div className="flex gap-2 flex-wrap">
              {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 4 + i).map((year) => (
                <button
                  key={year}
                  onClick={() => setYearFilter(year)}
                  className={`px-3 py-2 rounded text-sm font-medium ${
                    yearFilter === year
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground hover:bg-muted/80"
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>
            <button
              onClick={handleResetAdvances}
              disabled={resetting}
              className="px-3 py-2 rounded text-sm font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
            >
              {resetting ? "Réinitialisation..." : "Réinitialiser Avances"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr>
                  <th className="text-left p-2">Mois (9-8)</th>
                  <th className="text-right p-2">Recette</th>
                  <th className="text-right p-2">Médecin</th>
                  <th className="text-right p-2">Dépenses</th>
                  <th className="text-right p-2">Avance Djamel</th>
                  <th className="text-right p-2">Avance Hadj</th>
                  <th className="text-right p-2">Bénéfice Net</th>
                </tr>
              </thead>
              <tbody>
                {earnings.map((month) => {
                  const monthName = new Date(`${month.month}-01`).toLocaleDateString("fr-FR", {
                    month: "long",
                    year: "numeric",
                  })
                  return (
                    <tr key={month.month} className="border-b hover:bg-muted/50">
                      <td className="p-2 font-medium">{monthName}</td>
                      <td className="text-right p-2 text-green-600">{month.totalRecette.toFixed(2)} DA</td>
                      <td className="text-right p-2 text-green-600">{month.totalDoctor2.toFixed(2)} DA</td>
                      <td className="text-right p-2 text-red-600">{month.totalExpenses.toFixed(2)} DA</td>
                      <td className="text-right p-2 text-orange-600">{month.avanceDjamel.toFixed(2)} DA</td>
                      <td className="text-right p-2 text-orange-600">{month.avanceMedecinAssocie.toFixed(2)} DA</td>
                      <td
                        className={`text-right p-2 font-semibold ${
                          month.netEarnings >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {month.netEarnings.toFixed(2)} DA
                      </td>
                    </tr>
                  )
                })}
                <tr className="font-bold border-t-2 bg-muted">
                  <td className="p-2">Total Annuel</td>
                  <td className="text-right p-2 text-green-600">{totalAnnual.totalRecette.toFixed(2)} DA</td>
                  <td className="text-right p-2 text-green-600">{totalAnnual.totalDoctor2.toFixed(2)} DA</td>
                  <td className="text-right p-2 text-red-600">{totalAnnual.totalExpenses.toFixed(2)} DA</td>
                  <td className="text-right p-2 text-orange-600">{totalAnnual.avanceDjamel.toFixed(2)} DA</td>
                  <td className="text-right p-2 text-orange-600">{totalAnnual.avanceMedecinAssocie.toFixed(2)} DA</td>
                  <td className={`text-right p-2 ${totalAnnual.netEarnings >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {totalAnnual.netEarnings.toFixed(2)} DA
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
