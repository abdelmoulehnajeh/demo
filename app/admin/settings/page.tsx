"use client"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { ArrowLeft, Bell, Lock, Database } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"

export default function AdminSettingsPage() {
  const { logout } = useAuth()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-8">
        <div className="space-y-2">
          <h1 className="text-5xl md:text-6xl font-black gradient-text">Settings</h1>
          <p className="text-muted-foreground/80 text-lg">Configure system and security preferences</p>
        </div>

        {/* System Settings */}
        <div className="glass-effect-strong rounded-2xl p-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-6 border-b border-white/10">
              <div className="p-3 bg-primary/20 rounded-lg">
                <Database className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">System Settings</h2>
                <p className="text-sm text-muted-foreground/70">Configure system-wide settings</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-bold text-foreground/90 uppercase tracking-wide">Hospital Name</label>
                <Input
                  placeholder="Enter hospital name"
                  defaultValue="Central Hospital"
                  className="h-12 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 rounded-xl transition-all"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="text-sm font-bold text-foreground/90 uppercase tracking-wide">
                    Working Hours Start
                  </label>
                  <Input
                    type="time"
                    defaultValue="08:00"
                    className="h-12 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 rounded-xl transition-all"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-foreground/90 uppercase tracking-wide">
                    Working Hours End
                  </label>
                  <Input
                    type="time"
                    defaultValue="17:00"
                    className="h-12 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 rounded-xl transition-all"
                  />
                </div>
              </div>

              <Button className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold h-12 rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all">
                Save Changes
              </Button>
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="glass-effect-strong rounded-2xl p-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-6 border-b border-white/10">
              <div className="p-3 bg-secondary/20 rounded-lg">
                <Bell className="w-6 h-6 text-secondary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Notifications</h2>
                <p className="text-sm text-muted-foreground/70">Manage notification preferences</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all">
                <div>
                  <p className="font-semibold text-foreground">Late Clock-In Alerts</p>
                  <p className="text-xs text-muted-foreground/70">Notify when staff clocks in late</p>
                </div>
                <input type="checkbox" defaultChecked className="w-5 h-5 cursor-pointer" />
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all">
                <div>
                  <p className="font-semibold text-foreground">Absence Alerts</p>
                  <p className="text-xs text-muted-foreground/70">Notify when staff doesn't clock in</p>
                </div>
                <input type="checkbox" defaultChecked className="w-5 h-5 cursor-pointer" />
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all">
                <div>
                  <p className="font-semibold text-foreground">Daily Reports</p>
                  <p className="text-xs text-muted-foreground/70">Send daily summary reports</p>
                </div>
                <input type="checkbox" className="w-5 h-5 cursor-pointer" />
              </div>

              <Button className="w-full bg-gradient-to-r from-secondary to-secondary/80 hover:from-secondary/90 hover:to-secondary/70 text-white font-semibold h-12 rounded-xl shadow-lg shadow-secondary/30 hover:shadow-xl hover:shadow-secondary/40 transition-all">
                Save Preferences
              </Button>
            </div>
          </div>
        </div>

        {/* Security Settings */}
        <div className="glass-effect-strong rounded-2xl p-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-6 border-b border-white/10">
              <div className="p-3 bg-accent/20 rounded-lg">
                <Lock className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Security</h2>
                <p className="text-sm text-muted-foreground/70">Manage security settings</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-bold text-foreground/90 uppercase tracking-wide">Session Timeout</label>
                <select className="w-full h-12 px-4 bg-white/5 border border-white/10 focus:border-accent/50 focus:bg-white/10 rounded-xl transition-all text-foreground">
                  <option>15 minutes</option>
                  <option>30 minutes</option>
                  <option>1 hour</option>
                  <option>Never</option>
                </select>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-bold text-foreground/90 uppercase tracking-wide">Password Policy</p>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer">
                    <input type="checkbox" defaultChecked className="w-5 h-5" />
                    <span className="text-foreground font-medium">Require strong passwords</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer">
                    <input type="checkbox" defaultChecked className="w-5 h-5" />
                    <span className="text-foreground font-medium">Require password change every 90 days</span>
                  </label>
                </div>
              </div>

              <Button className="w-full bg-gradient-to-r from-accent to-accent/80 hover:from-accent/90 hover:to-accent/70 text-white font-semibold h-12 rounded-xl shadow-lg shadow-accent/30 hover:shadow-xl hover:shadow-accent/40 transition-all">
                Update Security Settings
              </Button>
            </div>
          </div>
        </div>

        <div className="flex justify-center pt-4">
          <Link href="/admin/dashboard">
            <Button
              variant="outline"
              size="lg"
              className="bg-transparent hover:bg-muted/50 border-border/50 transition-all"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </ProtectedRoute>
  )
}
