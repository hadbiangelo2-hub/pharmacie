import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6 md:p-10 bg-gradient-to-br from-primary/5 to-accent/5">
      <div className="w-full max-w-sm">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Vérifiez votre email</CardTitle>
            <CardDescription>Un email de confirmation a été envoyé</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Veuillez cliquer sur le lien de confirmation dans l'email que nous avons envoyé à votre adresse. Après
              vérification, vous pourrez accéder à votre tableau de bord.
            </p>
            <Link href="/auth/login">
              <Button variant="outline" className="w-full bg-transparent">
                Retour à la connexion
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
