"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ProtectedRoute } from "@/components/protected-route"
import { Calendar, ArrowLeft, Download, LogOut } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import useSWR from "swr"

interface PointageRecord {
  timestamp: string
  time: string
  date: string
}

interface UserDetails {
  id: number
  name: string
  id_zkteco: string
  department: string
  joinDate: string
  email: string
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function UserDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { logout } = useAuth()
  const searchParams = useSearchParams()
  const [userId, setUserId] = useState<string>("")
  const today = new Date().toISOString().split("T")[0]
  const [startDate, setStartDate] = useState(searchParams.get("startDate") || today)
  const [endDate, setEndDate] = useState(searchParams.get("endDate") || today)

  useEffect(() => {
    params.then((p) => setUserId(p.id))
  }, [params])

  const { data: userData } = useSWR(userId ? `/api/admin/staff/${userId}` : null, fetcher)

  const { data: attendanceData } = useSWR(
    userId ? `/api/admin/staff/${userId}/attendance?startDate=${startDate}&endDate=${endDate}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    },
  )

  const records: PointageRecord[] = attendanceData?.logs || []
  const clockIn = records.length > 0 ? records[0]?.time : "--:--"
  const clockOut = records.length > 0 ? records[records.length - 1]?.time : "--:--"

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const handleDownload = () => {
    if (records.length === 0) return

    const csvContent = [["Date", "Time"].join(","), ...records.map((r) => [r.date, r.time].join(","))].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `pointage_${userData?.name?.replace(/\s+/g, "_")}_${startDate}_to_${endDate}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Link href="/admin/dashboard">
                <Button variant="ghost" size="sm" className="hover:bg-white/10">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              </Link>
            </div>
            <h1 className="text-5xl md:text-6xl font-black gradient-text">{userData?.name || "Loading..."}</h1>
            <p className="text-muted-foreground/80 text-lg">{userData?.department || "Department"}</p>
          </div>
          <Button onClick={handleLogout} variant="outline" size="sm">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>

        {/* User Info Card */}
        <div className="glass-effect-strong rounded-2xl p-8 grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground/80 uppercase tracking-wide font-semibold mb-1">Employee ID</p>
              <p className="text-2xl font-bold text-foreground">{userData?.id_zkteco || "N/A"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground/80 uppercase tracking-wide font-semibold mb-1">Email</p>
              <p className="text-lg text-foreground">{userData?.email || "N/A"}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground/80 uppercase tracking-wide font-semibold mb-1">Department</p>
              <p className="text-2xl font-bold text-foreground">{userData?.department || "N/A"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground/80 uppercase tracking-wide font-semibold mb-1">Join Date</p>
              <p className="text-lg text-foreground">{userData?.joinDate || "N/A"}</p>
            </div>
          </div>
        </div>

        {/* Clock Summary */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-effect-strong rounded-2xl p-6 text-center">
            <p className="text-xs text-muted-foreground/70 uppercase font-semibold mb-2">Clock In</p>
            <p className="text-3xl font-bold font-mono text-primary">{clockIn}</p>
          </div>
          <div className="glass-effect-strong rounded-2xl p-6 text-center">
            <p className="text-xs text-muted-foreground/70 uppercase font-semibold mb-2">Clock Out</p>
            <p className="text-3xl font-bold font-mono text-secondary">{clockOut}</p>
          </div>
          <div className="glass-effect-strong rounded-2xl p-6 text-center">
            <p className="text-xs text-muted-foreground/70 uppercase font-semibold mb-2">Total Punches</p>
            <p className="text-3xl font-bold text-accent">{records.length}</p>
          </div>
        </div>

        {/* Date Range Selector and Attendance Records */}
        <div className="glass-effect-strong rounded-2xl p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Attendance Records</h2>
              <p className="text-sm text-muted-foreground/70">
                All punch records from {startDate} to {endDate}
              </p>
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
              <Button
                onClick={handleDownload}
                disabled={records.length === 0}
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-lg shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all disabled:opacity-50"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-4 px-4 font-bold text-foreground/90">#</th>
                  <th className="text-left py-4 px-4 font-bold text-foreground/90">Date</th>
                  <th className="text-left py-4 px-4 font-bold text-foreground/90">Time</th>
                  <th className="text-left py-4 px-4 font-bold text-foreground/90">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record, idx) => (
                  <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-semibold text-foreground">{idx + 1}</td>
                    <td className="py-4 px-4 text-muted-foreground/80 font-mono">{record.date}</td>
                    <td className="py-4 px-4 font-bold text-primary font-mono">{record.time}</td>
                    <td className="py-4 px-4 text-muted-foreground/70 text-xs">
                      {new Date(record.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
