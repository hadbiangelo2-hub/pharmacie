"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface Employee {
  id: string
  name: string
  role: string
  salary_amount: number
}

export default function EmployeesManagement({ userId }: { userId: string }) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [newEmployee, setNewEmployee] = useState({
    name: "",
    role: "full_time",
    salary_amount: "0",
  })
  const [isAdding, setIsAdding] = useState(false)

  useEffect(() => {
    fetchEmployees()
  }, [userId])

  const fetchEmployees = async () => {
    const supabase = createClient()
    const { data } = await supabase.from("employees").select("*").eq("user_id", userId).order("name")

    setEmployees(data || [])
    setLoading(false)
  }

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEmployee.name || Number.parseFloat(newEmployee.salary_amount) <= 0) {
      alert("Veuillez remplir tous les champs correctement")
      return
    }

    const supabase = createClient()
    setIsAdding(true)

    try {
      const { error } = await supabase.from("employees").insert({
        user_id: userId,
        name: newEmployee.name,
        role: newEmployee.role,
        salary_amount: Number.parseFloat(newEmployee.salary_amount),
      })

      if (error) throw error

      setNewEmployee({ name: "", role: "full_time", salary_amount: "0" })
      await fetchEmployees()
    } catch (err) {
      console.error("Error adding employee:", err)
      alert("Erreur lors de l'ajout de l'employé")
    } finally {
      setIsAdding(false)
    }
  }

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cet employé?")) return

    const supabase = createClient()
    try {
      await supabase.from("employees").delete().eq("id", id)
      await fetchEmployees()
    } catch (err) {
      console.error("Error deleting employee:", err)
      alert("Erreur lors de la suppression de l'employé")
    }
  }

  if (loading) return <div>Chargement...</div>

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Ajouter un Employé</CardTitle>
          <CardDescription>Enregistrez un nouveau membre du personnel</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddEmployee} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="name">Nom de l'employé</Label>
                <Input
                  id="name"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Nom complet"
                  required
                />
              </div>
              <div>
                <Label htmlFor="role">Type de contrat</Label>
                <Select
                  value={newEmployee.role}
                  onValueChange={(value) => setNewEmployee((prev) => ({ ...prev, role: value }))}
                >
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_time">Temps plein</SelectItem>
                    <SelectItem value="part_time">Temps partiel</SelectItem>
                    <SelectItem value="temporary">Temporaire</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="salary">Salaire mensuel</Label>
                <Input
                  id="salary"
                  type="number"
                  step="0.01"
                  value={newEmployee.salary_amount}
                  onChange={(e) => setNewEmployee((prev) => ({ ...prev, salary_amount: e.target.value }))}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={isAdding}>
              {isAdding ? "Ajout en cours..." : "Ajouter l'employé"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Liste des Employés</CardTitle>
          <CardDescription>{employees.length} employé(s) enregistré(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">Aucun employé enregistré</p>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Type de contrat</TableHead>
                    <TableHead className="text-right">Salaire mensuel</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="font-medium">{emp.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {emp.role === "full_time"
                            ? "Temps plein"
                            : emp.role === "part_time"
                              ? "Temps partiel"
                              : "Temporaire"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {Number.parseFloat(String(emp.salary_amount)).toFixed(2)} DA
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="destructive" size="sm" onClick={() => handleDeleteEmployee(emp.id)}>
                          Supprimer
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
