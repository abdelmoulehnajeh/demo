"use client"

import type * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  SidebarProvider,
  Sidebar,
  SidebarInset,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { adminNavItems } from "@/components/sidebar-nav"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { BarChart3, LogOut, Activity } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { ColorThemeSwitcher } from "@/components/color-theme-switcher"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Premium gradient overlay effect */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 opacity-30 bg-gradient-to-br from-primary/20 via-transparent to-secondary/10" />
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_20%_50%,rgba(99,102,241,0.1),transparent_50%)]" />
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_80%_80%,rgba(16,185,129,0.1),transparent_50%)]" />
      </div>

      <div className="relative z-10">
        <SidebarProvider defaultOpen>
          <div className="flex min-h-svh w-full">
            <Sidebar
              variant="inset"
              collapsible="icon"
              className="bg-gradient-to-b from-sidebar via-sidebar to-sidebar/80 border-r border-sidebar-border/50"
            >
              <SidebarHeader className="border-b border-sidebar-border/30 bg-gradient-to-r from-sidebar-primary/10 to-transparent">
                <Link
                  href="/admin/dashboard"
                  className="flex items-center gap-3 px-2 py-3 hover:opacity-80 transition-opacity"
                >
                  <div className="p-2 bg-gradient-to-br from-sidebar-primary/50 to-sidebar-primary/20 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-sidebar-primary" />
                  </div>
                  <span className="font-bold text-sm text-sidebar-foreground">Admin Panel</span>
                </Link>
              </SidebarHeader>

              <SidebarContent>
                <SidebarMenu>
                  {adminNavItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <Link href={item.href} className="block">
                        <SidebarMenuButton
                          isActive={pathname === item.href}
                          className="hover:bg-sidebar-accent/50 transition-colors"
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </Link>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarContent>

              <SidebarSeparator className="bg-sidebar-border/30" />

              <SidebarFooter>
                <div className="flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-sidebar-accent/30 transition-colors">
                  <Avatar className="h-8 w-8 border border-sidebar-border/50">
                    <AvatarImage src="/placeholder-user.jpg" alt={user?.name} />
                    <AvatarFallback className="bg-sidebar-primary/20 text-sidebar-primary">
                      {user?.name?.[0] ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-sidebar-foreground truncate">{user?.name}</p>
                    <p className="text-[10px] text-sidebar-foreground/60 truncate">Administrator</p>
                  </div>
                </div>
              </SidebarFooter>
              <SidebarRail />
            </Sidebar>

            <SidebarInset>
              <header className="sticky top-0 z-40 bg-gradient-to-r from-background/80 via-background/70 to-background/80 backdrop-blur-xl border-b border-border/30 supports-[backdrop-filter]:bg-background/60">
                <div className="flex h-16 items-center gap-4 px-6">
                  <SidebarTrigger className="hover:bg-muted/50 transition-colors" />
                  <div className="ml-auto flex items-center gap-3">
                    <Link href="/admin/status">
                      <Button
                        variant={pathname === "/admin/status" ? "default" : "outline"}
                        size="sm"
                        className={
                          pathname === "/admin/status"
                            ? ""
                            : "bg-transparent hover:bg-muted/50 border-border/50 transition-all"
                        }
                      >
                        <Activity className="w-4 h-4 mr-2" /> Status
                      </Button>
                    </Link>
                    <ColorThemeSwitcher />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLogout}
                      className="bg-transparent hover:bg-muted/50 border-border/50 transition-all"
                    >
                      <LogOut className="w-4 h-4 mr-2" /> Logout
                    </Button>
                  </div>
                </div>
              </header>
              <div className="p-6 md:p-8 container mx-auto max-w-7xl">{children}</div>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </div>
    </div>
  )
}
