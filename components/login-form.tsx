"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/lib/auth-context"
import { AlertCircle, Loader2, Mail, Lock } from "lucide-react"
import { triggerAutoSync } from "@/lib/sync-service"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      if (!email || !password) {
        setError("Please fill in all fields")
        return
      }

      if (!email.includes("@")) {
        setError("Please enter a valid email")
        return
      }

      await login(email, password)

      console.log("[v0] Login successful, triggering auto-sync...")
      await triggerAutoSync()

      router.push("/admin/status")
    } catch (err) {
      setError("Login failed. Please try again.")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/30 rounded-xl backdrop-blur-sm">
          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-sm text-destructive font-medium">{error}</p>
        </div>
      )}

      {/* Email Input */}
      <div className="space-y-3">
        <label htmlFor="email" className="text-sm font-semibold text-foreground/90">
          Email Address
        </label>
        <div className="relative">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/50 pointer-events-none" />
          <Input
            id="email"
            type="email"
            placeholder="admin@hospital.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            className="pl-12 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 transition-all"
          />
        </div>
      </div>

      {/* Password Input */}
      <div className="space-y-3">
        <label htmlFor="password" className="text-sm font-semibold text-foreground/90">
          Password
        </label>
        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/50 pointer-events-none" />
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            className="pl-12 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 transition-all"
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Signing in...
          </>
        ) : (
          "Sign In"
        )}
      </Button>

      {/* Demo Credentials */}
      <div className="pt-4 border-t border-white/10">
        <p className="text-xs text-muted-foreground/70 text-center font-medium mb-3">Demo Credentials</p>
        <div className="space-y-2 text-xs text-muted-foreground/60">
          <p className="flex items-center justify-center gap-2">
            <span className="px-2 py-1 bg-white/5 rounded">admin@hospital.com</span>
            <span>/</span>
            <span className="px-2 py-1 bg-white/5 rounded">password</span>
          </p>
        </div>
      </div>
    </form>
  )
}
