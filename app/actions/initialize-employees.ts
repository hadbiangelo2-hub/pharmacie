"use server"

import { createClient } from "@/lib/supabase/server"

const DEFAULT_EMPLOYEES = [
  { name: "Hadjira", role: "full_time", salary: 29980 },
  { name: "Maha", role: "full_time", salary: 29980 },
  { name: "Ahmed Ouffa", role: "full_time", salary: 29980 },
  { name: "Siham", role: "full_time", salary: 29980 },
  { name: "Ilham", role: "full_time", salary: 29980 },
  { name: "Avance Djamel", role: "full_time", salary: 29980 },
]

export async function initializeEmployees() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Not authenticated" }
    }

    // Check if employees already exist
    const { data: existingEmployees } = await supabase.from("employees").select("id").eq("user_id", user.id).limit(1)

    if (existingEmployees && existingEmployees.length > 0) {
      return { success: true, alreadyInitialized: true }
    }

    // Insert default employees
    const { error } = await supabase.from("employees").insert(
      DEFAULT_EMPLOYEES.map((emp) => ({
        user_id: user.id,
        name: emp.name,
        role: emp.role,
        salary_amount: emp.salary,
      })),
    )

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, alreadyInitialized: false }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" }
  }
}
