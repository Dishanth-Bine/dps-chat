"use client"

import type React from "react"

import { createContext, useContext, useEffect, useState } from "react"
import { getSupabaseClient } from "@/lib/supabase"

interface User {
  id: string
  full_name: string
  username: string
  class: string
  profile_pic_url?: string
  status?: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (username: string, password: string) => Promise<{ success: boolean; error?: string }>
  signUp: (userData: {
    full_name: string
    username: string
    class: string
    password: string
  }) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = getSupabaseClient()

  useEffect(() => {
    // Check if user is logged in from localStorage
    const savedUser = localStorage.getItem("dps_user")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const addUserToDPSGroup = async (userId: string) => {
    // Get the DPS group
    const { data: dpsGroup } = await supabase.from("groups").select("id").eq("name", "DPS").single()

    if (dpsGroup) {
      // Add user to DPS group if not already a member
      await supabase.from("group_members").upsert([
        {
          group_id: dpsGroup.id,
          user_id: userId,
        },
      ])
    }
  }

  const signUp = async (userData: {
    full_name: string
    username: string
    class: string
    password: string
  }) => {
    try {
      // Hash password (in production, use proper hashing)
      const password_hash = btoa(userData.password) // Simple base64 encoding for demo

      const { data, error } = await supabase
        .from("users")
        .insert([
          {
            full_name: userData.full_name,
            username: userData.username,
            class: userData.class,
            password_hash,
          },
        ])
        .select()

      if (error) {
        return { success: false, error: error.message }
      }

      // Add user to DPS group
      if (data && data[0]) {
        await addUserToDPSGroup(data[0].id)
      }

      return { success: true }
    } catch (error) {
      return { success: false, error: "Registration failed" }
    }
  }

  const signIn = async (username: string, password: string) => {
    try {
      const password_hash = btoa(password)

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("username", username)
        .eq("password_hash", password_hash)
        .single()

      if (error || !data) {
        return { success: false, error: "Invalid credentials" }
      }

      const userData: User = {
        id: data.id,
        full_name: data.full_name,
        username: data.username,
        class: data.class,
        profile_pic_url: data.profile_pic_url,
        status: data.status,
      }

      // Ensure user is in DPS group
      await addUserToDPSGroup(data.id)

      setUser(userData)
      localStorage.setItem("dps_user", JSON.stringify(userData))

      return { success: true }
    } catch (error) {
      return { success: false, error: "Login failed" }
    }
  }

  const signOut = async () => {
    setUser(null)
    localStorage.removeItem("dps_user")
  }

  return <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
