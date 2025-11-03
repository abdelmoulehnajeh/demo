"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ProtectedRoute } from "@/components/protected-route"
import { CheckCircle2, AlertCircle, RotateCw } from "lucide-react"

interface SyncDevice {
  deviceId: string
  deviceName: string
  deviceIp: string
  status: "success" | "error"
  usersCount?: number
  recordsCount?: number
  error?: string
}

interface SyncStatus {
  status: "syncing" | "success" | "error"
  message: string
  devices?: SyncDevice[]
  totalRecordsSynced?: number
  totalUsersSynced?: number
  error?: string
}

export default function SyncPage() {
  const router = useRouter()
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const performSync = async () => {
      try {
        setLoading(true)
        setSyncStatus({ status: "syncing", message: "Syncing data from all devices..." })

        const hours = 24

        const response = await fetch("/api/zkteco/sync-all", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hours }),
        })
        const data = await response.json()

        if (data.success) {
          setSyncStatus({
            status: "success",
            message: "Data synchronized successfully",
            devices: data.devices || [],
            totalRecordsSynced: data.summary?.totalRecordsSynced || 0,
            totalUsersSynced: data.summary?.totalUsersSynced || 0,
          })
        } else {
          setSyncStatus({
            status: "error",
            message: "Sync failed",
            error: data.error || "Unknown error",
          })
        }
      } catch (err) {
        setSyncStatus({
          status: "error",
          message: "Sync error",
          error: err instanceof Error ? err.message : "Unknown error",
        })
      } finally {
        setLoading(false)
      }
    }

    performSync()
  }, [])

  const handleContinue = () => {
    router.push("/admin/dashboard")
  }

  const handleRetry = () => {
    window.location.reload()
  }

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-4xl space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-5xl md:text-6xl font-black gradient-text">Syncing Data</h1>
            <p className="text-lg text-muted-foreground/80">
              Synchronizing attendance records from all devices to database
            </p>
          </div>

          {/* Status Card */}
          <div className="glass-effect-strong rounded-3xl p-8 md:p-12 space-y-8">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <RotateCw className="w-12 h-12 text-primary animate-spin" />
                <p className="text-lg text-muted-foreground">{syncStatus?.message}</p>
              </div>
            ) : (
              <>
                {syncStatus?.status === "success" ? (
                  <>
                    <div className="flex items-center gap-4">
                      <CheckCircle2 className="w-8 h-8 text-primary flex-shrink-0" />
                      <div>
                        <p className="font-bold text-lg text-foreground">Sync Complete</p>
                        <p className="text-sm text-muted-foreground/80">
                          {syncStatus.totalRecordsSynced || 0} records and {syncStatus.totalUsersSynced || 0} users
                          synchronized
                        </p>
                      </div>
                    </div>

                    {/* Devices Synced Grid */}
                    {syncStatus.devices && syncStatus.devices.length > 0 && (
                      <div className="grid md:grid-cols-2 gap-4">
                        {syncStatus.devices.map((device) => (
                          <div
                            key={device.deviceId}
                            className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold text-foreground text-sm">{device.deviceName}</p>
                                <p className="text-xs text-muted-foreground/70">{device.deviceIp}</p>
                              </div>
                              {device.status === "success" ? (
                                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                              )}
                            </div>
                            {device.status === "success" ? (
                              <div className="text-xs text-muted-foreground/80 pt-2 border-t border-white/10">
                                <p>Users: {device.usersCount || 0}</p>
                                <p>Records: {device.recordsCount || 0}</p>
                              </div>
                            ) : (
                              <div className="text-xs text-destructive/80 pt-2 border-t border-white/10">
                                {device.error}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Success Info Box */}
                    <div className="bg-primary/10 border border-primary/30 rounded-xl p-6">
                      <p className="text-sm text-foreground/90">
                        All attendance data has been successfully synchronized to the database. You can now proceed to
                        the dashboard to view and manage staff records.
                      </p>
                    </div>

                    {/* Action Button */}
                    <Button
                      onClick={handleContinue}
                      className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
                    >
                      <CheckCircle2 className="w-5 h-5 mr-2" />
                      Go to Dashboard
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-4">
                      <AlertCircle className="w-8 h-8 text-destructive flex-shrink-0" />
                      <div>
                        <p className="font-bold text-lg text-foreground">Sync Failed</p>
                        <p className="text-sm text-muted-foreground/80">{syncStatus?.error}</p>
                      </div>
                    </div>

                    {/* Error Info Box */}
                    <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-6">
                      <p className="text-sm text-foreground/90">
                        Failed to synchronize data from one or more devices. Please check your device connections and
                        try again.
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col md:flex-row gap-4">
                      <Button
                        onClick={handleRetry}
                        className="flex-1 h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
                      >
                        <RotateCw className="w-5 h-5 mr-2" />
                        Retry
                      </Button>
                      <Button
                        onClick={handleContinue}
                        variant="outline"
                        className="flex-1 h-12 bg-transparent hover:bg-muted/50 border-border/50 transition-all"
                      >
                        Skip to Dashboard
                      </Button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
