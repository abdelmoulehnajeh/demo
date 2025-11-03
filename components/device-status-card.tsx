import { CheckCircle2, AlertCircle } from "lucide-react"

interface DeviceStatusCardProps {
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

export function DeviceStatusCard({
  deviceName,
  deviceIp,
  connected,
  userCount = 0,
  logCount = 0,
  logCapacity = 0,
  logUsagePercent = 0,
  health = "unknown",
  connectionTime,
  error,
}: DeviceStatusCardProps) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4 hover:border-white/20 transition-all">
      {/* Device Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold text-foreground">{deviceName}</p>
          <p className="text-xs text-muted-foreground/70">{deviceIp}</p>
        </div>
        {connected ? (
          <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
        ) : (
          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
        )}
      </div>

      {connected ? (
        <>
          {/* Device Stats */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground/70">Users</span>
              <span className="font-semibold">{userCount}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground/70">Logs</span>
              <span className="font-semibold">{logCount}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground/70">Health</span>
              <span
                className={`font-semibold ${
                  health === "good" ? "text-primary" : health === "caution" ? "text-accent" : "text-destructive"
                }`}
              >
                {health}
              </span>
            </div>
          </div>

          {/* Log Usage Bar */}
          {logUsagePercent !== undefined && (
            <div className="pt-2">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-muted-foreground/70">Storage</span>
                <span className="text-muted-foreground">{logUsagePercent.toFixed(2)}%</span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    logUsagePercent > 90 ? "bg-destructive" : logUsagePercent > 75 ? "bg-accent" : "bg-primary"
                  }`}
                  style={{ width: `${Math.min(logUsagePercent, 100)}%` }}
                />
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-xs text-destructive/80">{error || "Connection failed"}</div>
      )}

      {/* Connection Time */}
      {connectionTime && (
        <div className="text-xs text-muted-foreground/60 pt-2 border-t border-white/10">
          Connection: {connectionTime}
        </div>
      )}
    </div>
  )
}
