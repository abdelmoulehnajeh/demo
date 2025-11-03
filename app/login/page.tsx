"use client"

import { LoginForm } from "@/components/login-form"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Clock, Shield, Zap } from "lucide-react"

export default function LoginPage() {
  const { isAuthenticated, user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/admin/status")
    }
  }, [isAuthenticated, user, router])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl opacity-20 animate-pulse"></div>
        <div
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl opacity-20 animate-pulse"
          style={{ animationDelay: "1s" }}
        ></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="glass-effect-strong rounded-3xl p-10 space-y-10">
          {/* Logo/Header Section */}
          <div className="text-center space-y-6">
            <div className="flex items-center justify-center gap-4 mb-8">
              <div className="p-4 bg-gradient-to-br from-primary/50 to-primary/20 rounded-2xl backdrop-blur-sm border border-primary/30 shadow-lg shadow-primary/20">
                <Clock className="w-10 h-10 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold gradient-text">Hospital Time</h1>
                <p className="text-sm text-muted-foreground/80">Tracking System</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-muted-foreground text-base font-medium">Professional Time Management</p>
              <p className="text-muted-foreground/70 text-sm">Administrator Access Only</p>
            </div>
          </div>

          {/* Features Pills */}
          <div className="flex flex-wrap gap-3 justify-center">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs text-muted-foreground/80">
              <Shield className="w-4 h-4 text-primary" />
              Secure
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs text-muted-foreground/80">
              <Zap className="w-4 h-4 text-accent" />
              Fast
            </div>
          </div>

          <LoginForm />
        </div>

        {/* Footer Info */}
        <div className="mt-8 text-center text-xs text-muted-foreground/60">
          <p>Secure healthcare time tracking platform</p>
        </div>
      </div>
    </div>
  )
}
