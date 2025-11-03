"use client"

import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Clock, BarChart3, LogOut, Zap, TrendingUp, Sparkles } from "lucide-react"
import Link from "next/link"

export default function Home() {
  const { isAuthenticated, user, logout } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login")
    } else if (user?.role === "admin") {
      router.push("/admin/dashboard")
    }
  }, [isAuthenticated, user, router])

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="min-h-screen relative">
      <div className="relative z-10 container mx-auto px-4 py-16 md:py-24">
        <div className="mb-20 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div className="flex-1 space-y-6">
              <p className="text-sm uppercase tracking-widest text-muted-foreground/70 font-bold">
                Professional Time Tracking
              </p>
              <h1 className="text-6xl md:text-7xl lg:text-8xl font-black gradient-text leading-tight">
                Welcome back, {user?.name}
              </h1>
              <div className="space-y-2">
                <p className="text-xl text-muted-foreground/90 font-semibold">
                  {user?.role === "super_admin" ? "System Administrator" : "Medical Professional"}
                </p>
                <p className="text-lg text-muted-foreground/70">{user?.department}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap md:flex-nowrap">
              <Link href={user?.role === "super_admin" ? "/admin/dashboard" : "/doctor/clock"}>
                <Button
                  size="lg"
                  className="shadow-lg glow-primary hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-base font-semibold px-8 py-6 rounded-xl"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  {user?.role === "super_admin" ? "Dashboard" : "Time Clock"}
                </Button>
              </Link>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="lg"
                className="bg-transparent hover:bg-muted/50 transition-all duration-300 border-border/60 hover:border-border text-base font-semibold px-8 py-6 rounded-xl"
              >
                <LogOut className="w-5 h-5 mr-2" /> Logout
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16">
            {[
              { label: "Uptime", value: "99.9%", icon: Zap },
              { label: "Performance", value: "Ultra Fast", icon: TrendingUp },
              { label: "Security", value: "AES-256", icon: BarChart3 },
              { label: "Support", value: "24/7", icon: Sparkles },
            ].map((stat, idx) => {
              const Icon = stat.icon
              return (
                <div
                  key={idx}
                  className="glass-effect-strong rounded-2xl p-6 group hover:from-card/80 hover:to-card/40 hover:border-primary/50 transition-all duration-300 hover:-translate-y-2"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-primary/20 rounded-lg">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground/80 uppercase tracking-wide font-semibold mb-2">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl">
          {user?.role === "doctor" ? (
            <>
              <Link href="/doctor/clock">
                <div className="glass-effect-strong rounded-2xl p-8 border-2 border-primary/20 transition-all duration-300 hover:from-card/80 hover:to-card/40 hover:border-primary/50 hover:shadow-2xl hover:-translate-y-2 h-full group cursor-pointer">
                  <div className="flex items-center justify-between mb-6">
                    <div className="p-4 bg-gradient-to-br from-primary/30 to-primary/10 rounded-xl group-hover:from-primary/40 group-hover:to-primary/20 transition-all duration-300">
                      <Clock className="w-8 h-8 text-primary" />
                    </div>
                    <Zap className="w-6 h-6 text-accent opacity-0 group-hover:opacity-100 transition-all duration-300" />
                  </div>
                  <h3 className="text-3xl font-bold text-foreground mb-2">Time Clock</h3>
                  <p className="text-base text-muted-foreground/80 mb-4">Clock in/out and manage breaks</p>
                  <p className="text-base text-muted-foreground/70">
                    Access the time clock interface to record your work hours and manage breaks efficiently.
                  </p>
                </div>
              </Link>

              <Link href="/doctor/history">
                <div className="glass-effect-strong rounded-2xl p-8 border-2 border-secondary/20 transition-all duration-300 hover:from-card/80 hover:to-card/40 hover:border-secondary/50 hover:shadow-2xl hover:-translate-y-2 h-full group cursor-pointer">
                  <div className="flex items-center justify-between mb-6">
                    <div className="p-4 bg-gradient-to-br from-secondary/30 to-secondary/10 rounded-xl group-hover:from-secondary/40 group-hover:to-secondary/20 transition-all duration-300">
                      <TrendingUp className="w-8 h-8 text-secondary" />
                    </div>
                    <Zap className="w-6 h-6 text-accent opacity-0 group-hover:opacity-100 transition-all duration-300" />
                  </div>
                  <h3 className="text-3xl font-bold text-foreground mb-2">Work History</h3>
                  <p className="text-base text-muted-foreground/80 mb-4">View your work hours and statistics</p>
                  <p className="text-base text-muted-foreground/70">
                    Check your daily and weekly work hours, breaks, and lunch time with detailed analytics.
                  </p>
                </div>
              </Link>
            </>
          ) : (
            <>
              <Link href="/admin/dashboard" className="md:col-span-2">
                <div className="glass-effect-strong rounded-2xl p-8 border-2 border-accent/20 transition-all duration-300 hover:from-card/80 hover:to-card/40 hover:border-accent/50 hover:shadow-2xl hover:-translate-y-2 h-full group cursor-pointer">
                  <div className="flex items-center justify-between mb-6">
                    <div className="p-4 bg-gradient-to-br from-accent/30 to-accent/10 rounded-xl group-hover:from-accent/40 group-hover:to-accent/20 transition-all duration-300">
                      <BarChart3 className="w-8 h-8 text-accent" />
                    </div>
                    <Zap className="w-6 h-6 text-primary opacity-0 group-hover:opacity-100 transition-all duration-300" />
                  </div>
                  <h3 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h3>
                  <p className="text-base text-muted-foreground/80 mb-4">
                    Manage all staff and view comprehensive analytics
                  </p>
                  <p className="text-base text-muted-foreground/70">
                    Access comprehensive analytics, view all staff time logs, and manage the entire time tracking
                    system.
                  </p>
                </div>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
