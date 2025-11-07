import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
      <div className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">Gestion Financière</h1>
        <p className="text-lg text-muted-foreground mb-8 max-w-xl">
          Gérez facilement vos entrées et sorties financières pour votre clinique ou pharmacie
        </p>
        <div className="flex gap-4">
          <Link href="/auth/login">
            <Button size="lg">Se connecter</Button>
          </Link>
          {/* S'inscrire button removed */}
        </div>
      </div>
    </div>
  )
}
