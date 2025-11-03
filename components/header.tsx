"use client"

import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Clock, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ThemeSwitcher } from "@/components/theme-switcher"

export function Header() {
  const { user, logout } = useAuth()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <header className="border-b border-border bg-card">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Clock className="w-6 h-6 text-primary" />
          <span className="font-bold text-lg">Hospital Time Tracking</span>
        </Link>

        <div className="flex items-center gap-4">
          <ThemeSwitcher />
          {user && (
            <>
              <div className="text-right">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">Administrator</p>
              </div>
              <Button onClick={handleLogout} variant="outline" size="sm">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
