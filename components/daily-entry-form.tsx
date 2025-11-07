"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRouter } from "next/navigation"
import { useRefresh } from "@/lib/refresh-context"

interface Advance {
  employee_id: string | null
  employee_name: string
  amount: string
  type: "doctor_partner" | "staff" | "owner_djamel" | "owner_hadj"
}

interface Employee {
  id: string
  name: string
}

export default function DailyEntryForm({ userId }: { userId: string }) {
  const router = useRouter()
  const { triggerRefresh } = useRefresh()
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split("T")[0])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loadingEmployees, setLoadingEmployees] = useState(true)

  const [formData, setFormData] = useState({
    recette: "",
    monnaie: "",
    doctor2_consultations: "0",
    doctor2_per_consultation: "1000",
    frais_cabinet: "",
    utilities: "",
    hijama: "",
    cabinet_ortho: "",
    notes: "",
  })

  const [advances, setAdvances] = useState<Advance[]>([])
  const [newAdvance, setNewAdvance] = useState<Advance>({
    employee_id: "",
    employee_name: "",
    amount: "",
    type: "staff",
  })

  useEffect(() => {
    const fetchEmployees = async () => {
      const supabase = createClient()
      const { data } = await supabase.from("employees").select("id, name").eq("user_id", userId).order("name")

      setEmployees(data || [])
      setLoadingEmployees(false)
    }

    fetchEmployees()
  }, [userId])

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const addAdvance = () => {
    if ((newAdvance.type.startsWith("owner") || newAdvance.employee_id) && newAdvance.amount) {
      const selectedEmployee = newAdvance.type.startsWith("owner")
        ? null
        : employees.find((e) => e.id === newAdvance.employee_id)

      const advanceName =
        newAdvance.type === "owner_djamel"
          ? "Avance Djamel"
          : newAdvance.type === "owner_hadj"
            ? "Avance Hadj"
            : selectedEmployee?.name || ""

      const advance: Advance = {
        ...newAdvance,
        employee_id: newAdvance.type.startsWith("owner") ? null : newAdvance.employee_id,
        employee_name: advanceName,
      }
      setAdvances([...advances, advance])
      setNewAdvance({ employee_id: "", employee_name: "", amount: "", type: "staff" })
    }
  }

  const removeAdvance = (index: number) => {
    setAdvances(advances.filter((_, i) => i !== index))
  }

  const calculateDailyBalance = () => {
    const recette = Number.parseFloat(formData.recette) || 0
    const monnaie = Number.parseFloat(formData.monnaie) || 0
    const doctor2 =
      Number.parseFloat(formData.doctor2_consultations) * Number.parseFloat(formData.doctor2_per_consultation || "1000")
    const frais = Number.parseFloat(formData.frais_cabinet) || 0
    const utilities = Number.parseFloat(formData.utilities) || 0
    const hijama = Number.parseFloat(formData.hijama) || 0
    const cabinet = Number.parseFloat(formData.cabinet_ortho) || 0
    const totalAdvances = advances.reduce((sum, adv) => sum + (Number.parseFloat(adv.amount) || 0), 0)

    const revenue = recette + doctor2
    const expenses = monnaie + frais + utilities + hijama + cabinet + totalAdvances
    return revenue - expenses
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const dateObj = new Date(entryDate + "T00:00:00Z")
      if (isNaN(dateObj.getTime())) {
        throw new Error("Date invalide")
      }

      const doctor2_total =
        Number.parseFloat(formData.doctor2_consultations) *
        Number.parseFloat(formData.doctor2_per_consultation || "1000")

      const { data: transaction, error: transError } = await supabase
        .from("daily_transactions")
        .insert({
          user_id: userId,
          entry_date: entryDate,
          recette: Number.parseFloat(formData.recette) || 0,
          monnaie: Number.parseFloat(formData.monnaie) || 0,
          doctor2_consultations_count: Number.parseInt(formData.doctor2_consultations) || 0,
          doctor2_amount_per_consultation: Number.parseFloat(formData.doctor2_per_consultation) || 1000,
          frais_cabinet: Number.parseFloat(formData.frais_cabinet) || 0,
          utilities: Number.parseFloat(formData.utilities) || 0,
          hijama_amount: Number.parseFloat(formData.hijama) || 0,
          cabinet_ortho_amount: Number.parseFloat(formData.cabinet_ortho) || 0,
          notes: formData.notes,
        })
        .select()
        .single()

      if (transError) throw transError

      for (const advance of advances) {
        const advanceData = {
          user_id: userId,
          advance_date: entryDate,
          amount: Number.parseFloat(advance.amount),
          description: `${advance.employee_name}`,
        }

        if (advance.type.startsWith("owner")) {
          const { error: advError } = await supabase.from("advances").insert({
            ...advanceData,
            employee_id: null,
            advance_type: advance.type,
          })
          if (advError) throw advError
        } else {
          const { error: advError } = await supabase.from("advances").insert({
            ...advanceData,
            employee_id: advance.employee_id,
            advance_type: advance.type,
          })
          if (advError) throw advError
        }
      }

      setFormData({
        recette: "",
        monnaie: "",
        doctor2_consultations: "0",
        doctor2_per_consultation: "1000",
        frais_cabinet: "",
        utilities: "",
        hijama: "",
        cabinet_ortho: "",
        notes: "",
      })
      setAdvances([])
      setEntryDate(new Date().toISOString().split("T")[0])

      triggerRefresh()
      alert("Entrée enregistrée avec succès!")
    } catch (err: unknown) {
      console.error("[v0] Error:", err)
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement")
    } finally {
      setIsLoading(false)
    }
  }

  if (loadingEmployees) {
    return (
      <Card>
        <CardContent className="pt-6">Chargement des employés...</CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Entrée Quotidienne - Gestion Pharmacie</CardTitle>
        <CardDescription>Enregistrez toutes les transactions et avances du jour</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              required
              min="2025-01-01"
              max={new Date().toISOString().split("T")[0]}
            />
          </div>

          <Tabs defaultValue="revenue" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="revenue">Revenus</TabsTrigger>
              <TabsTrigger value="expenses">Dépenses</TabsTrigger>
              <TabsTrigger value="advances">Avances</TabsTrigger>
              <TabsTrigger value="summary">Résumé</TabsTrigger>
            </TabsList>

            <TabsContent value="revenue" className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="recette">Recette (Revenus du jour)</Label>
                  <Input
                    id="recette"
                    type="number"
                    step="0.01"
                    value={formData.recette}
                    onChange={(e) => handleInputChange("recette", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="monnaie">Monnaie (Fonds de caisse)</Label>
                  <Input
                    id="monnaie"
                    type="number"
                    step="0.01"
                    value={formData.monnaie}
                    onChange={(e) => handleInputChange("monnaie", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-4">Médecin Remplaçant</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="doctor2_consultations">Nombre de consultations</Label>
                    <Input
                      id="doctor2_consultations"
                      type="number"
                      value={formData.doctor2_consultations}
                      onChange={(e) => handleInputChange("doctor2_consultations", e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="doctor2_per_consultation">Montant par consultation</Label>
                    <Input
                      id="doctor2_per_consultation"
                      type="number"
                      step="0.01"
                      value={formData.doctor2_per_consultation}
                      onChange={(e) => handleInputChange("doctor2_per_consultation", e.target.value)}
                      placeholder="1000"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="expenses" className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="frais_cabinet">Frais Cabinet (Fournitures, nettoyage, etc.)</Label>
                  <Input
                    id="frais_cabinet"
                    type="number"
                    step="0.01"
                    value={formData.frais_cabinet}
                    onChange={(e) => handleInputChange("frais_cabinet", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="utilities">Électricité & Eau</Label>
                  <Input
                    id="utilities"
                    type="number"
                    step="0.01"
                    value={formData.utilities}
                    onChange={(e) => handleInputChange("utilities", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                <div>
                  <Label htmlFor="hijama">Hijama (Saignée)</Label>
                  <Input
                    id="hijama"
                    type="number"
                    step="0.01"
                    value={formData.hijama}
                    onChange={(e) => handleInputChange("hijama", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="cabinet_ortho">Cabinet Ortho (Psy/Orthophonie)</Label>
                  <Input
                    id="cabinet_ortho"
                    type="number"
                    step="0.01"
                    value={formData.cabinet_ortho}
                    onChange={(e) => handleInputChange("cabinet_ortho", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="advances" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="advance_type">Type d'avance</Label>
                    <select
                      id="advance_type"
                      value={newAdvance.type}
                      onChange={(e) =>
                        setNewAdvance((prev) => ({
                          ...prev,
                          type: e.target.value as "doctor_partner" | "staff" | "owner_djamel" | "owner_hadj",
                        }))
                      }
                      className="w-full px-3 py-2 border border-input rounded-md text-sm"
                    >
                      <option value="staff">Personnel/Employé</option>
                      <option value="doctor_partner">Médecin Associé</option>
                      <option value="owner_djamel">Avance Djamel (Propriétaire)</option>
                      <option value="owner_hadj">Avance Hadj (Propriétaire)</option>
                    </select>
                  </div>
                  {!newAdvance.type.startsWith("owner") && (
                    <div>
                      <Label htmlFor="employee_select">Sélectionner l'employé</Label>
                      <select
                        id="employee_select"
                        value={newAdvance.employee_id ?? ""}
                        onChange={(e) => setNewAdvance((prev) => ({ ...prev, employee_id: e.target.value }))}
                        className="w-full px-3 py-2 border border-input rounded-md text-sm"
                      >
                        <option value="">-- Choisir un employé --</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <Label htmlFor="advance_amount">Montant</Label>
                    <div className="flex gap-2">
                      <Input
                        id="advance_amount"
                        type="number"
                        step="0.01"
                        value={newAdvance.amount}
                        onChange={(e) => setNewAdvance((prev) => ({ ...prev, amount: e.target.value }))}
                        placeholder="0.00"
                      />
                      <Button type="button" onClick={addAdvance} variant="outline">
                        Ajouter
                      </Button>
                    </div>
                  </div>
                </div>

                {advances.length > 0 && (
                  <div className="border rounded-lg p-4 space-y-2">
                    <h4 className="font-semibold">Avances enregistrées:</h4>
                    {advances.map((adv, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-muted p-2 rounded">
                        <span className="text-sm">
                          {adv.employee_name} - {adv.amount} DA
                        </span>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeAdvance(idx)}>
                          Retirer
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="summary" className="space-y-4 mt-4">
              <Card className="bg-muted">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span>Recette:</span>
                      <span className="font-semibold text-green-600">
                        {Number.parseFloat(formData.recette || "0").toFixed(2)} DA
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Médecin Remplaçant:</span>
                      <span className="font-semibold text-green-600">
                        {(
                          Number.parseFloat(formData.doctor2_consultations) *
                          Number.parseFloat(formData.doctor2_per_consultation || "1000")
                        ).toFixed(2)}{" "}
                        DA
                      </span>
                    </div>
                    <div className="border-t my-2"></div>
                    <div className="flex justify-between text-sm">
                      <span>Dépenses totales:</span>
                      <span className="font-semibold text-red-600">
                        {(
                          Number.parseFloat(formData.monnaie || "0") +
                          Number.parseFloat(formData.frais_cabinet || "0") +
                          Number.parseFloat(formData.utilities || "0") +
                          Number.parseFloat(formData.hijama || "0") +
                          Number.parseFloat(formData.cabinet_ortho || "0") +
                          advances.reduce((sum, adv) => sum + Number.parseFloat(adv.amount || "0"), 0)
                        ).toFixed(2)}{" "}
                        DA
                      </span>
                    </div>
                    <div className="border-t my-2"></div>
                    <div className="flex justify-between text-lg font-bold">
                      <span>Solde Net du jour:</span>
                      <span className={calculateDailyBalance() >= 0 ? "text-green-600" : "text-red-600"}>
                        {calculateDailyBalance().toFixed(2)} DA
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div>
            <Label htmlFor="notes">Notes du jour</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              placeholder="Notes optionnelles pour la journée (observations, remarques importantes...)"
              rows={3}
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Enregistrement en cours..." : "Enregistrer l'entrée du jour"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
