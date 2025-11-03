"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ProtectedRoute } from "@/components/protected-route"
import { CheckCircle2, AlertCircle, Loader2, Database, Users, FileText, RefreshCw } from "lucide-react"

interface Device {
  deviceId: string
  deviceName: string
  deviceIp: string
  connected: boolean
  userCount?: number
  logCount?: number
  logCapacity?: number
  logUsagePercent?: number
  health?: string
  connectionTime?: string
  error?: string
}

interface StatusData {
  summary: {
    totalDevices: number
    connectedDevices: number
    disconnectedDevices: number
  }
  devices: Device[]
}

export default function StatusPage() {
  const router = useRouter()
  const [statusData, setStatusData] = useState<StatusData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [autoSyncing, setAutoSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState("")
  const [retryCount, setRetryCount] = useState(0) // Track retry attempts

  useEffect(() => {
    const checkStatus = async () => {
      try {
        setLoading(true)
        setError("")

        const timestamp = Date.now()
        const response = await fetch(`/api/zkteco/status?t=${timestamp}`, {
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        })

        console.log(`[v0] Status fetch attempt ${retryCount + 1}, response status: ${response.status}`)

        const data = await response.json()

        console.log("[v0] Status response:", data)
        console.log("[v0] Devices from API:", data.devices)

        if (data.success && data.devices) {
          const connectedDevices = data.devices.filter((d: Device) => d.connected)
          const totalLogs = connectedDevices.reduce((sum: number, d: Device) => sum + (d.logCount || 0), 0)

          console.log(
            `[v0] ✅ Successfully loaded ${connectedDevices.length} connected devices with ${totalLogs} total logs`,
          )
          console.log(
            "[v0] Device breakdown:",
            connectedDevices.map((d: Device) => `${d.deviceName}: ${d.logCount} logs`),
          )

          setStatusData(data)
          setError("")
          setRetryCount(0)
        } else {
          throw new Error(data.error || "Failed to fetch device status")
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Error checking device status"
        console.error("[v0] Status fetch error:", errorMsg)
        setError(errorMsg)

        if (retryCount < 2) {
          const delayMs = 2000 * (retryCount + 1) // 2s, then 4s
          console.log(`[v0] Will retry in ${delayMs}ms (attempt ${retryCount + 1}/2)...`)
          setTimeout(() => {
            setRetryCount(retryCount + 1)
          }, delayMs)
        }
      } finally {
        setLoading(false)
      }
    }

    checkStatus()
  }, [retryCount])

  const handleContinue = () => {
    if (statusData && statusData.summary.connectedDevices > 0) {
      router.push("/admin/dashboard")
    }
  }

  const handleSync = () => {
    router.push("/admin/sync")
  }

  const handleRefresh = () => {
    setRetryCount(0) // Reset retry count on manual refresh
    setLoading(true)
    window.location.reload()
  }

  const totalUsers = statusData?.devices.reduce((sum, d) => sum + (d.userCount || 0), 0) || 0
  const totalLogs = statusData?.devices.filter((d) => d.connected).reduce((sum, d) => sum + (d.logCount || 0), 0) || 0

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-4xl space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-5xl md:text-6xl font-black gradient-text">System Check</h1>
            <p className="text-lg text-muted-foreground/80">Initializing attendance tracking system</p>
          </div>

          {/* Status Card */}
          <div className="glass-effect-strong rounded-3xl p-8 md:p-12 space-y-8">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="w-12 h-12 text-primary animate-spin" />
                <p className="text-lg text-muted-foreground">Checking all devices...</p>
                {retryCount > 0 && <p className="text-sm text-muted-foreground/70">Retry attempt {retryCount}/2</p>}
              </div>
            ) : (
              <>
                {error && (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 mb-4">
                    <p className="text-sm text-destructive">{error}</p>
                  </div>
                )}

                {/* Summary Section */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-lg text-foreground">Device Status Summary</p>
                      <p className="text-sm text-muted-foreground/80">
                        {statusData?.summary.connectedDevices || 0} of {statusData?.summary.totalDevices || 0} devices
                        connected
                      </p>
                    </div>
                    <Button onClick={handleRefresh} variant="outline" size="sm" className="gap-2 bg-transparent">
                      <RefreshCw className="w-4 h-4" />
                      Refresh
                    </Button>
                  </div>
                </div>

                {/* Devices Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {statusData?.devices.map((device) => (
                    <div
                      key={device.deviceId}
                      className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4 hover:border-white/20 transition-all"
                    >
                      {/* Device Header */}
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-foreground">{device.deviceName}</p>
                          <p className="text-xs text-muted-foreground/70">{device.deviceIp}</p>
                        </div>
                        {device.connected ? (
                          <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                        )}
                      </div>

                      {device.connected ? (
                        <>
                          {/* Device Stats */}
                          <div className="space-y-3 pt-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground/70">Users</span>
                              <span className="font-semibold">{device.userCount || 0}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground/70">Logs</span>
                              <span className="font-semibold">{device.logCount || 0}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground/70">Health</span>
                              <span
                                className={`font-semibold ${
                                  device.health === "good"
                                    ? "text-primary"
                                    : device.health === "caution"
                                      ? "text-accent"
                                      : "text-destructive"
                                }`}
                              >
                                {device.health || "Unknown"}
                              </span>
                            </div>
                          </div>

                          {/* Log Usage Bar */}
                          {device.logUsagePercent !== undefined && (
                            <div className="pt-2">
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-muted-foreground/70">Storage</span>
                                <span className="text-muted-foreground">{device.logUsagePercent.toFixed(2)}%</span>
                              </div>
                              <div className="w-full bg-white/10 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full transition-all ${
                                    device.logUsagePercent > 90
                                      ? "bg-destructive"
                                      : device.logUsagePercent > 75
                                        ? "bg-accent"
                                        : "bg-primary"
                                  }`}
                                  style={{ width: `${Math.min(device.logUsagePercent, 100)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-xs text-destructive/80">{device.error || "Connection failed"}</div>
                      )}

                      {/* Connection Time */}
                      {device.connectionTime && (
                        <div className="text-xs text-muted-foreground/60 pt-2 border-t border-white/10">
                          Connection: {device.connectionTime}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Summary Stats */}
                <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-white/10">
                  <div className="bg-white/5 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <Users className="w-5 h-5 text-secondary" />
                      <div>
                        <p className="text-sm text-muted-foreground/80">Total Users</p>
                        <p className="text-2xl font-bold text-foreground">{totalUsers}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/5 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-accent" />
                      <div>
                        <p className="text-sm text-muted-foreground/80">Total Logs</p>
                        <p className="text-2xl font-bold text-foreground">{totalLogs}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info Box */}
                {statusData?.summary.connectedDevices === 0 ? (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-6">
                    <p className="text-sm text-foreground/90">
                      No devices are currently connected. Please check your device network configuration and try again.
                    </p>
                  </div>
                ) : (
                  <div className="bg-primary/10 border border-primary/30 rounded-xl p-6">
                    <p className="text-sm text-foreground/90">
                      The system has detected {totalUsers} users and {totalLogs} attendance logs across all connected
                      devices. Click <strong>Quick Sync</strong> to sync only new records, or <strong>Full Sync</strong>{" "}
                      for complete synchronization.
                    </p>
                  </div>
                )}

                {/* Auto-sync status message */}
                {syncMessage && (
                  <div
                    className={`rounded-xl p-4 border ${
                      syncMessage.includes("✅")
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-destructive/10 border-destructive/30 text-destructive"
                    }`}
                  >
                    <p className="text-sm font-medium">{syncMessage}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col md:flex-row gap-4 pt-4">
                  <Button
                    onClick={handleSync}
                    disabled={!statusData || statusData.summary.connectedDevices === 0}
                    className="flex-1 h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all disabled:opacity-50"
                  >
                    <Database className="w-5 h-5 mr-2" />
                    Full Sync
                  </Button>
                  <Button
                    onClick={handleContinue}
                    disabled={!statusData || statusData.summary.connectedDevices === 0}
                    variant="outline"
                    className="flex-1 h-12 bg-transparent hover:bg-muted/50 border-border/50 transition-all disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                    Go to Dashboard
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
