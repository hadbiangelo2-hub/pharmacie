"use client"

import type React from "react"

import { createContext, useContext, useState, useCallback } from "react"

interface RefreshContextType {
  refreshTrigger: number
  triggerRefresh: () => void
}

const RefreshContext = createContext<RefreshContextType | undefined>(undefined)

export function RefreshProvider({ children }: { children: React.ReactNode }) {
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  return <RefreshContext.Provider value={{ refreshTrigger, triggerRefresh }}>{children}</RefreshContext.Provider>
}

export function useRefresh() {
  const context = useContext(RefreshContext)
  if (!context) {
    throw new Error("useRefresh must be used within RefreshProvider")
  }
  return context
}
