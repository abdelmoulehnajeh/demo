"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { Users, Clock, TrendingUp, AlertCircle, Calendar, Search, ArrowUpRight, LogOut } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { useState } from "react"
import useSWR from "swr"

interface StaffRecord {
  id: number
  name: string
  department: string
  clock_in?: string
  clock_out?: string
  status: string
  work_hours?: number
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function AdminDashboardPage() {
  const { logout } = useAuth()
  const router = useRouter()
  const today = new Date().toISOString().split("T")[0]
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(today)
  const [searchTerm, setSearchTerm] = useState("")

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const { data: staffData, isLoading } = useSWR(`/api/admin/staff?startDate=${startDate}&endDate=${endDate}`, fetcher, {
    revalidateOnFocus: false,
  })

  const staffStats = staffData?.staff || []

  console.log("[v0] Dashboard received staff stats:", staffStats.length, "staff members")
  if (staffStats.length > 0) {
    console.log("[v0] Sample staff:", staffStats[0])
    console.log(
      "[v0] Staff statuses:",
      staffStats.map((s: StaffRecord) => ({ name: s.name, status: s.status, hours: s.work_hours })),
    )
  }

  const filteredStaff = staffStats.filter(
    (staff: StaffRecord) =>
      staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.department.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const clockedInStaff = staffStats.filter(
    (s: StaffRecord) => s.status === "Clocked In" || (s.status === "Completed" && s.work_hours && s.work_hours > 0),
  )
  const clochedIn = clockedInStaff.length

  const staffWithHours = staffStats.filter((s: StaffRecord) => s.work_hours && s.work_hours > 0)
  const avgHours =
    staffWithHours.length > 0
      ? (
          staffWithHours.reduce((sum: number, s: StaffRecord) => sum + (s.work_hours || 0), 0) / staffWithHours.length
        ).toFixed(1)
      : "0"

  const totalStaff = staffStats.length
  console.log("[v0] Metrics - Total:", totalStaff, "Clocked In:", clochedIn, "Avg Hours:", avgHours)

  const attendanceRate =
    totalStaff > 0
      ? Math.round(
          (staffStats.filter((s: StaffRecord) => s.status === "Clocked In" || s.status === "Completed").length /
            totalStaff) *
            100,
        )
      : 0

  const notClockedInCount = staffStats.filter((s: StaffRecord) => s.status === "Not Clocked In").length

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-5xl md:text-6xl font-black gradient-text">Admin Dashboard</h1>
            <p className="text-muted-foreground/80 text-lg">Hospital-wide analytics and staff management</p>
          </div>
          <Button onClick={handleLogout} variant="outline" size="sm">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>

        {/* Key Metrics */}
        <div className="grid md:grid-cols-4 gap-6">
          <div className="glass-effect-strong rounded-2xl p-8 hover-lift">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted-foreground/80 uppercase tracking-wide">Total Staff</p>
                <div className="p-2 bg-primary/20 rounded-lg">
                  <Users className="w-5 h-5 text-primary" />
                </div>
              </div>
              <p className="text-5xl font-bold text-primary">{totalStaff}</p>
              <p className="text-xs text-muted-foreground/60">{clochedIn} Clocked In</p>
            </div>
          </div>

          <div className="glass-effect-strong rounded-2xl p-8 hover-lift">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted-foreground/80 uppercase tracking-wide">Avg Work Hours</p>
                <div className="p-2 bg-secondary/20 rounded-lg">
                  <Clock className="w-5 h-5 text-secondary" />
                </div>
              </div>
              <p className="text-5xl font-bold text-secondary">{avgHours}h</p>
              <p className="text-xs text-muted-foreground/60">{startDate}</p>
            </div>
          </div>

          <div className="glass-effect-strong rounded-2xl p-8 hover-lift">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted-foreground/80 uppercase tracking-wide">
                  Attendance Rate
                </p>
                <div className="p-2 bg-accent/20 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-accent" />
                </div>
              </div>
              <p className="text-5xl font-bold text-accent">{attendanceRate}%</p>
              <p className="text-xs text-muted-foreground/60">Period</p>
            </div>
          </div>

          <div className="glass-effect-strong rounded-2xl p-8 hover-lift">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted-foreground/80 uppercase tracking-wide">Alerts</p>
                <div className="p-2 bg-destructive/20 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-destructive" />
                </div>
              </div>
              <p className="text-5xl font-bold text-destructive">{notClockedInCount}</p>
              <p className="text-xs text-muted-foreground/60">Not Clocked In</p>
            </div>
          </div>
        </div>

        {/* Staff Status Table with Date Range Calendars and Search */}
        <div className="glass-effect-strong rounded-2xl p-8">
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Staff Status</h2>
                <p className="text-sm text-muted-foreground/70">Current status of all hospital staff</p>
              </div>
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-muted-foreground/50" />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
                  />
                  <span className="text-muted-foreground/50">to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
                  />
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50 pointer-events-none" />
                  <Input
                    placeholder="Search by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 transition-all"
                  />
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading staff data...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Name</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Department</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Clock In</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Clock Out</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Status</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Hours</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.map((staff: StaffRecord) => (
                      <tr
                        key={staff.id}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors duration-200"
                      >
                        <td className="py-4 px-4 font-semibold text-foreground">{staff.name}</td>
                        <td className="py-4 px-4 text-muted-foreground/80">{staff.department}</td>
                        <td className="py-4 px-4 text-muted-foreground/80 font-mono">{staff.clock_in || "--:--"}</td>
                        <td className="py-4 px-4 text-muted-foreground/80 font-mono">{staff.clock_out || "--:--"}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              staff.status === "Clocked In"
                                ? "bg-primary/25 text-primary border border-primary/40"
                                : staff.status === "Completed"
                                  ? "bg-success/25 text-green-400 border border-green-400/40"
                                  : "bg-destructive/25 text-destructive border border-destructive/40"
                            }`}
                          >
                            {staff.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-bold text-foreground">{staff.work_hours?.toFixed(1) || 0}h</td>
                        <td className="py-4 px-4">
                          <Link href={`/admin/staff/${staff.id}?startDate=${startDate}&endDate=${endDate}`}>
                            <Button variant="ghost" size="sm" className="hover:bg-white/10 transition-colors">
                              <ArrowUpRight className="w-4 h-4" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center pt-4">
          <Link href="/admin/reports">
            <Button
              size="lg"
              className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold px-8 shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
            >
              View Reports
            </Button>
          </Link>
        </div>
      </div>
    </ProtectedRoute>
  )
}
