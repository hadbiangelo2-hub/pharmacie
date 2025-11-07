"use client"

import type React from "react"

import { useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

export default function AdminPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [userRole, setUserRole] = useState("staff")
  const router = useRouter()

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  )

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")

    try {
      // Create user via Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || window.location.origin,
        },
      })

      if (error) {
        setMessage(`Erreur: ${error.message}`)
        return
      }

      if (data.user) {
        // Create user profile in database
        const { error: profileError } = await supabase.from("profiles").insert({
          id: data.user.id,
          email,
          role: userRole,
          full_name: email.split("@")[0],
        })

        if (profileError) {
          setMessage(`Erreur lors de la création du profil: ${profileError.message}`)
        } else {
          setMessage(`Utilisateur créé avec succès: ${email}`)
          setEmail("")
          setPassword("")
        }
      }
    } catch (err) {
      setMessage("Une erreur est survenue")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-md mx-auto mt-20">
        <Card className="p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Gestion Admin</h1>
          <p className="text-gray-600 mb-6">Créer un nouvel utilisateur</p>

          <form onSubmit={handleCreateUser} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="utilisateur@example.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mot de passe sécurisé"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="staff">Personnel</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>

            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
              {loading ? "Création..." : "Créer l'utilisateur"}
            </Button>
          </form>

          {message && (
            <div
              className={`mt-4 p-3 rounded text-sm ${
                message.includes("Erreur") ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
              }`}
            >
              {message}
            </div>
          )}

          <Button variant="outline" onClick={() => router.push("/dashboard")} className="w-full mt-4">
            Retour au tableau de bord
          </Button>
        </Card>
      </div>
    </div>
  )
}
