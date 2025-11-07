"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface Employee {
  id: string
  name: string
  role: string
  salary_amount: number
}

interface Settlement {
  id: string
  employee_id: string
  employee_name: string
  settlement_month: string
  base_salary: number
  advances_given: number
  net_salary: number
}

export default function SalarySettlement({ userId }: { userId: string }) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().split("-").slice(0, 2).join("-"))
  const [loading, setLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)

  const fetchDataFunction = async () => {
    const supabase = createClient()
    setLoading(true)

    // Fetch employees
    const { data: empData } = await supabase.from("employees").select("*").eq("user_id", userId)
    setEmployees(empData || [])

    // Fetch settlements for the selected month
    const [year, monthNum] = selectedMonth.split("-").map(Number)
    const nextMonth = new Date(year, monthNum, 1) // monthNum is 0-indexed, so this goes to next month
    const endDate = nextMonth.toISOString().split("T")[0]
    const startDate = `${selectedMonth}-01`

    const { data: settlData } = await supabase
      .from("salary_settlements")
      .select("*")
      .eq("user_id", userId)
      .gte("settlement_month", startDate)
      .lt("settlement_month", endDate)
      .order("settlement_month", { ascending: false })

    console.log("[v0] Fetched salary settlements:", settlData?.length || 0)
    setSettlements(settlData || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchDataFunction()
  }, [userId, selectedMonth])

  useEffect(() => {
    const handleDataUpdated = () => {
      console.log("[v0] Data updated event received in SalarySettlement, refetching...")
      fetchDataFunction()
    }

    window.addEventListener("dataUpdated", handleDataUpdated)
    return () => window.removeEventListener("dataUpdated", handleDataUpdated)
  }, [userId, selectedMonth])

  const calculateAdvancesForEmployee = async (employeeId: string, month: string) => {
    const supabase = createClient()
    const startDate = `${month}-01`

    const [year, monthNum] = month.split("-").map(Number)
    const nextMonth = new Date(year, monthNum, 1) // monthNum is 0-indexed, so this goes to next month
    const endDate = nextMonth.toISOString().split("T")[0]

    const { data: advances, error } = await supabase
      .from("advances")
      .select("amount")
      .eq("user_id", userId)
      .eq("employee_id", employeeId)
      .gte("advance_date", startDate)
      .lt("advance_date", endDate)

    console.log("[v0] Fetched advances for employee", employeeId, "month", month, ":", advances, error)

    return advances?.reduce((sum, adv) => sum + (adv.amount || 0), 0) || 0
  }

  const handleSettleMonth = async () => {
    const supabase = createClient()
    setIsProcessing(true)

    try {
      for (const employee of employees) {
        if (employee.salary_amount <= 0) continue

        const advancesAmount = await calculateAdvancesForEmployee(employee.id, selectedMonth)
        console.log("[v0] Settling employee", employee.name, "with advances:", advancesAmount)

        const settlementDate = new Date(selectedMonth + "-01").toISOString().split("T")[0]

        const { data: existingSettlement } = await supabase
          .from("salary_settlements")
          .select("id")
          .eq("user_id", userId)
          .eq("employee_id", employee.id)
          .eq("settlement_month", settlementDate)
          .single()

        if (existingSettlement) {
          console.log("[v0] Settlement already exists for", employee.name, "in", selectedMonth)
          continue
        }

        const { error } = await supabase.from("salary_settlements").insert({
          user_id: userId,
          employee_id: employee.id,
          settlement_month: settlementDate,
          base_salary: employee.salary_amount,
          advances_given: advancesAmount,
        })

        if (error) {
          console.error("[v0] Error inserting settlement for", employee.name, ":", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          })
          throw error
        }
      }

      console.log("[v0] Month settlement completed successfully")
      await fetchDataFunction()
    } catch (err) {
      console.error("Error settling month:", err)
      alert("Erreur lors du règlement: " + (err as any).message)
    } finally {
      setIsProcessing(false)
    }
  }

  if (loading) return <div>Chargement...</div>

  const settlementExists = settlements.length > 0

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Règlement des Salaires</CardTitle>
          <CardDescription>Gérez les règlements mensuels pour vos employés</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="month-select">Mois</Label>
              <Input
                id="month-select"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleSettleMonth} disabled={isProcessing || settlementExists} className="w-full">
                {isProcessing ? "Traitement..." : settlementExists ? "Mois déjà réglé" : "Régler le mois"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {settlementExists ? (
        <Card>
          <CardHeader>
            <CardTitle>Détail des Règlements - {selectedMonth}</CardTitle>
            <CardDescription>Règlement des salaires pour {selectedMonth}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employé</TableHead>
                    <TableHead className="text-right">Salaire de Base</TableHead>
                    <TableHead className="text-right">Avances</TableHead>
                    <TableHead className="text-right">Salaire Net</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {settlements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                        Aucun règlement pour cette période
                      </TableCell>
                    </TableRow>
                  ) : (
                    settlements.map((settlement) => {
                      const employee = employees.find((e) => e.id === settlement.employee_id)
                      return (
                        <TableRow key={settlement.id}>
                          <TableCell className="font-medium">{employee?.name || "N/A"}</TableCell>
                          <TableCell className="text-right">{settlement.base_salary.toFixed(2)} DA</TableCell>
                          <TableCell className="text-right text-orange-600 font-medium">
                            -{settlement.advances_given.toFixed(2)} DA
                          </TableCell>
                          <TableCell className="text-right font-bold text-green-600">
                            {settlement.net_salary.toFixed(2)} DA
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">Réglé</Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {settlements.length > 0 && (
              <div className="mt-6 border-t pt-4 space-y-2">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total à payer:</span>
                  <span className="text-green-600">
                    {settlements.reduce((sum, s) => sum + s.net_salary, 0).toFixed(2)} DA
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground mb-4">Aucun règlement pour {selectedMonth}</p>
            <p className="text-sm text-muted-foreground">
              Cliquez sur "Régler le mois" pour créer les règlements des salaires pour cette période
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
