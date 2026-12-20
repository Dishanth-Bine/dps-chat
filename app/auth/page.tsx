"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, Users, MessageCircle, Zap } from "lucide-react"

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [formData, setFormData] = useState({
    full_name: "",
    username: "",
    class: "",
    password: "",
  })
  const [error, setError] = useState("")

  const { signIn, signUp } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    if (isLogin) {
      const result = await signIn(formData.username, formData.password)
      if (result.success) {
        router.push("/dashboard")
      } else {
        setError(result.error || "Login failed")
      }
    } else {
      const result = await signUp(formData)
      if (result.success) {
        setShowSuccess(true)
        setTimeout(() => {
          setShowSuccess(false)
          setIsLogin(true)
        }, 2000)
      } else {
        setError(result.error || "Registration failed")
      }
    }
    setLoading(false)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 dark:from-purple-950 dark:via-pink-950 dark:to-blue-950">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-bold text-green-600 mb-2">Yooo welcome to DPS! 🎉</h2>
            <p className="text-muted-foreground text-center">
              You're in! Now go login and start chatting with everyone
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 dark:from-purple-950 dark:via-pink-950 dark:to-blue-950 p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left side - Branding */}
        <div className="text-center lg:text-left space-y-6">
          <div>
            <h1 className="text-6xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
              DPS
            </h1>
            <p className="text-xl text-muted-foreground">Where everyone hangs out</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="bg-purple-100 dark:bg-purple-900 p-2 rounded-full">
                <MessageCircle className="h-5 w-5 text-purple-600" />
              </div>
              <span className="text-muted-foreground">Chat with your friends</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="bg-pink-100 dark:bg-pink-900 p-2 rounded-full">
                <Users className="h-5 w-5 text-pink-600" />
              </div>
              <span className="text-muted-foreground">See who's online</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 dark:bg-blue-900 p-2 rounded-full">
                <Zap className="h-5 w-5 text-blue-600" />
              </div>
              <span className="text-muted-foreground">Start some drama lol</span>
            </div>
          </div>
        </div>

        {/* Right side - Auth form */}
        <Card className="w-full max-w-md mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">{isLogin ? "Hey there! 👋" : "Join the gang!"}</CardTitle>
            <p className="text-muted-foreground">
              {isLogin ? "Login to see what's happening" : "Create your account and jump in"}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label htmlFor="full_name" className="block text-sm font-medium mb-1">
                    What's your name?
                  </label>
                  <Input
                    id="full_name"
                    name="full_name"
                    type="text"
                    required={!isLogin}
                    value={formData.full_name}
                    onChange={handleInputChange}
                    placeholder="Your full name"
                  />
                </div>
              )}

              <div>
                <label htmlFor="username" className="block text-sm font-medium mb-1">
                  Pick a username
                </label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="Something cool"
                />
              </div>

              {!isLogin && (
                <div>
                  <label htmlFor="class" className="block text-sm font-medium mb-1">
                    What class you in?
                  </label>
                  <Input
                    id="class"
                    name="class"
                    type="text"
                    required={!isLogin}
                    value={formData.class}
                    onChange={handleInputChange}
                    placeholder="10th, 12th, etc."
                  />
                </div>
              )}

              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-1">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Make it secure!"
                />
              </div>

              {error && <div className="text-destructive text-sm text-center">{error}</div>}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Hold up..." : isLogin ? "Let's go!" : "Join DPS!"}
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-primary hover:underline text-sm"
                >
                  {isLogin ? "New here? Join us!" : "Already have an account? Login"}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
