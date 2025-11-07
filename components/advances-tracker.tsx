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
}

export default function AdvancesTracker({ userId }: { userId: string }) {
  const [advances, setAdvances] = useState<Advance[]>([])
  const [loading, setLoading] = useState(true)
  const { refreshTrigger } = useRefresh()

  const fetchAdvances = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("advances")
      .select("*")
      .eq("user_id", userId)
      .order("advance_date", { ascending: false })

    setAdvances(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchAdvances()
  }, [userId])

  useEffect(() => {
    fetchAdvances()
  }, [refreshTrigger])

  if (loading) return <div>Chargement...</div>

  const totalDoctorAdvances = advances
    .filter((a) => a.advance_type === "doctor_partner")
    .reduce((sum, a) => sum + a.amount, 0)

  const totalStaffAdvances = advances.filter((a) => a.advance_type === "staff").reduce((sum, a) => sum + a.amount, 0)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avances Médecin Associé</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{totalDoctorAdvances.toFixed(2)} DA</div>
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
          <CardDescription>Toutes les avances enregistrées</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {advances.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune avance enregistrée</p>
            ) : (
              advances.map((adv) => (
                <div key={adv.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={adv.advance_type === "doctor_partner" ? "default" : "secondary"}>
                        {adv.advance_type === "doctor_partner" ? "Médecin" : "Personnel"}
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
