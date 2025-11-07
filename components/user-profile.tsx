"use client"

import type React from "react"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface Profile {
  first_name: string
  clinic_name: string
}

export default function UserProfile({
  userId,
  profile,
}: {
  userId: string
  profile: Profile | null
}) {
  const [firstName, setFirstName] = useState(profile?.first_name || "")
  const [clinicName, setClinicName] = useState(profile?.clinic_name || "")
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ first_name: firstName, clinic_name: clinicName })
        .eq("id", userId)

      if (error) throw error
      setMessage({ type: "success", text: "Profil mis à jour avec succès" })
    } catch (err: unknown) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Erreur lors de la mise à jour",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mon Profil</CardTitle>
        <CardDescription>Gérez vos informations personnelles</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="firstname">Prénom</Label>
            <Input id="firstname" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </div>

          <div>
            <Label htmlFor="clinic">Nom du établissement</Label>
            <Input id="clinic" value={clinicName} onChange={(e) => setClinicName(e.target.value)} required />
          </div>

          {message && (
            <div
              className={`p-3 rounded-md text-sm ${
                message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
              }`}
            >
              {message.text}
            </div>
          )}

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Mise à jour en cours..." : "Enregistrer les modifications"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
