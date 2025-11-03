"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft, Download, Calendar, LogOut } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import useSWR from "swr"

interface DepartmentPerformance {
  department: string
  avgHours: number
  attendance: number
}

interface AttendanceRecord {
  id: number
  name: string
  department: string
  date: string
  clock_in: string
  clock_out: string
  work_hours: number
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function AdminReportsPage() {
  const { logout } = useAuth()
  const router = useRouter()

  const today = new Date()
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)

  const [startDate, setStartDate] = useState(thirtyDaysAgo.toISOString().split("T")[0])
  const [endDate, setEndDate] = useState(today.toISOString().split("T")[0])
  const [startTime, setStartTime] = useState("00:00")
  const [endTime, setEndTime] = useState("23:59")
  const [selectedDepartment, setSelectedDepartment] = useState<string>("")
  const [departments, setDepartments] = useState<string[]>([])
  const [isDownloading, setIsDownloading] = useState(false)

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await fetch("/api/admin/departments")
        const data = await res.json()
        if (data.success) {
          setDepartments(data.departments)
        }
      } catch (error) {
        console.error("[v0] Error fetching departments:", error)
      }
    }
    fetchDepartments()
  }, [])

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const queryParams = new URLSearchParams({
    startDate,
    endDate,
    startTime,
    endTime,
    ...(selectedDepartment && { department: selectedDepartment }),
  }).toString()

  const { data: reportData, isLoading } = useSWR(`/api/admin/reports?${queryParams}`, fetcher, {
    revalidateOnFocus: false,
  })

  const monthlyData = reportData?.monthlyData || []
  const departmentPerformance: DepartmentPerformance[] = reportData?.departmentData || []
  const attendanceRecords: AttendanceRecord[] = reportData?.allRecords || []

  const handleDownloadAllRecords = async () => {
    try {
      setIsDownloading(true)
      const response = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate,
          endDate,
          startTime,
          endTime,
          department: selectedDepartment || null,
          format: "csv",
        }),
      })

      if (!response.ok) throw new Error("Download failed")

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `attendance-report-${startDate}-to-${endDate}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error("[v0] Download error:", error)
    } finally {
      setIsDownloading(false)
    }
  }

  const handleExportDepartmentCSV = () => {
    if (attendanceRecords.length === 0) return

    const headers = ["Name", "Department", "Date", "Clock In", "Clock Out", "Hours Worked"]
    const csvContent = [
      headers.join(","),
      ...attendanceRecords.map((record) =>
        [
          `"${record.name}"`,
          `"${record.department}"`,
          record.date,
          record.clock_in || "--:--",
          record.clock_out || "--:--",
          record.work_hours.toFixed(2),
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${selectedDepartment ? selectedDepartment : "all-departments"}-report-${startDate}-to-${endDate}.csv`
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
            <h1 className="text-5xl md:text-6xl font-black gradient-text">Reports & Analytics</h1>
            <p className="text-muted-foreground/80 text-lg">Comprehensive performance metrics and insights</p>
          </div>
          <Button onClick={handleLogout} variant="outline" size="sm">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-end">
            {/* Date and Time Range */}
            <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-muted-foreground/50" />
                <label className="text-sm text-muted-foreground/70 whitespace-nowrap">From Date:</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground/70 whitespace-nowrap">Time:</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-muted-foreground/50" />
                <label className="text-sm text-muted-foreground/70 whitespace-nowrap">To Date:</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground/70 whitespace-nowrap">Time:</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-muted-foreground/70 whitespace-nowrap">Department:</label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:border-primary/50 focus:bg-white/10 transition-all"
              >
                <option value="">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Download Buttons */}
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={handleExportDepartmentCSV}
              disabled={attendanceRecords.length === 0 || isLoading}
              className="bg-gradient-to-r from-secondary to-secondary/80 hover:from-secondary/90 hover:to-secondary/70 text-white font-semibold rounded-xl shadow-lg shadow-secondary/30 hover:shadow-xl hover:shadow-secondary/40 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4 mr-2" />{" "}
              {selectedDepartment ? `${selectedDepartment} Report` : "Department Report"}
            </Button>
            <Button
              onClick={handleDownloadAllRecords}
              disabled={attendanceRecords.length === 0 || isLoading || isDownloading}
              className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4 mr-2" /> {isDownloading ? "Downloading..." : "All Records"}
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading report data...</p>
          </div>
        ) : (
          <>
            {/* Monthly Trend Chart */}
            <div className="glass-effect-strong rounded-2xl p-8">
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Monthly Trend</h2>
                  <p className="text-sm text-muted-foreground/70">
                    Work hours and attendance rate over time
                    {selectedDepartment && ` - ${selectedDepartment}`}
                  </p>
                </div>
                {monthlyData.length > 0 ? (
                  <ChartContainer
                    config={{
                      hours: { label: "Total Hours", color: "hsl(var(--chart-1))" },
                      attendance: { label: "Attendance %", color: "hsl(var(--chart-2))" },
                    }}
                    className="h-80"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                        <XAxis dataKey="month" stroke="rgba(255,255,255,0.5)" />
                        <YAxis stroke="rgba(255,255,255,0.5)" />
                        <Legend />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="hours" fill="hsl(var(--chart-1))" radius={[8, 8, 0, 0]} />
                        <Bar dataKey="attendance" fill="hsl(var(--chart-2))" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                ) : (
                  <p className="text-muted-foreground text-center py-8">No data available for selected criteria</p>
                )}
              </div>
            </div>

         

            {/* All Records Table */}
            {attendanceRecords.length > 0 && (
              <div className="glass-effect-strong rounded-2xl p-8">
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">All Attendance Records</h2>
                    <p className="text-sm text-muted-foreground/70">
                      Detailed view of all {attendanceRecords.length} attendance records
                      {selectedDepartment && ` for ${selectedDepartment}`} from {startDate} {startTime} to {endDate}{" "}
                      {endTime}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left py-4 px-4 font-bold text-foreground/90">Name</th>
                          <th className="text-left py-4 px-4 font-bold text-foreground/90">Department</th>
                          <th className="text-left py-4 px-4 font-bold text-foreground/90">Date</th>
                          <th className="text-left py-4 px-4 font-bold text-foreground/90">Clock In</th>
                          <th className="text-left py-4 px-4 font-bold text-foreground/90">Clock Out</th>
                          <th className="text-left py-4 px-4 font-bold text-foreground/90">Hours</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceRecords.map((record) => (
                          <tr
                            key={`${record.id}-${record.date}`}
                            className="border-b border-white/5 hover:bg-white/5 transition-colors"
                          >
                            <td className="py-4 px-4 font-semibold text-foreground">{record.name}</td>
                            <td className="py-4 px-4 text-muted-foreground/80">{record.department}</td>
                            <td className="py-4 px-4 text-muted-foreground/80">{record.date}</td>
                            <td className="py-4 px-4 font-mono text-primary">{record.clock_in || "--:--"}</td>
                            <td className="py-4 px-4 font-mono text-secondary">{record.clock_out || "--:--"}</td>
                            <td className="py-4 px-4 font-bold text-foreground">
                              {record.work_hours?.toFixed(2) || 0}h
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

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
