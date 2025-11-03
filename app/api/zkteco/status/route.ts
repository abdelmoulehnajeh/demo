import { NextResponse } from "next/server"
import { zktecoService } from "@/lib/zkteco-integration"
import { ZKTECO_DEVICES } from "@/lib/zkteco-devices"
import { ensureDatabaseReady } from "@/lib/db-init"

export async function GET() {
  const startTime = Date.now()

  try {
    await ensureDatabaseReady()

    console.log("┌─────────────────────────────────────────────┐")
    console.log("│    🌐 API: GET ALL DEVICES STATUS (FAST)    │")
    console.log("└─────────────────────────────────────────────┘")

    const statusPromises = ZKTECO_DEVICES.map(async (device) => {
      try {
        const status = await zktecoService.getDeviceStatus(device.ip, device.port)

        // Fetch actual attendance logs to get real-time log count
        try {
          const attendanceLogs = await zktecoService.getAttendanceLogsWithProgress(device.ip, device.port)
          const actualLogCount = attendanceLogs.length
          console.log(
            `[v0] Device ${device.name}: Device reported ${status.logCount} logs, actual count: ${actualLogCount}`,
          )

          return {
            ...status,
            connected: true,
            logCount: actualLogCount,
          }
        } catch (logsError: any) {
          console.warn(`[v0] Could not fetch full logs from ${device.name}, using device info: ${logsError.message}`)
          return {
            ...status,
            connected: true,
          }
        }
      } catch (error: any) {
        return {
          connected: false,
          deviceId: device.id,
          deviceName: device.name,
          deviceIp: device.ip,
          error: error.message,
          timestamp: new Date().toISOString(),
        }
      }
    })

    const results = await Promise.allSettled(statusPromises)

    const devices = results
      .map((result, index) => {
        if (result.status === "fulfilled") {
          return result.value
        } else {
          const device = ZKTECO_DEVICES[index]
          return {
            connected: false,
            deviceId: device.id,
            deviceName: device.name,
            deviceIp: device.ip,
            error: result.reason?.message || "Device not responding",
            timestamp: new Date().toISOString(),
          }
        }
      })
      .filter((d: any) => d)

    const duration = Date.now() - startTime

    console.log(`⏱️  API Response Time: ${duration}ms\n`)

    const connectedDevices = devices.filter((d) => d.connected)
    const summary = {
      totalDevices: ZKTECO_DEVICES.length,
      connectedDevices: connectedDevices.length,
      disconnectedDevices: devices.filter((d) => !d.connected).length,
      totalUsers: connectedDevices.reduce((sum, d) => sum + (d.userCount || 0), 0),
      totalLogs: connectedDevices.reduce((sum, d) => sum + (d.logCount || 0), 0),
    }

    console.log("[v0] 📊 Summary:", summary)
    console.log(
      "[v0] 🔍 Connected devices:",
      connectedDevices.map((d) => `${d.deviceName}:${d.logCount || 0} logs`).join(", "),
    )

    return NextResponse.json({
      success: true,
      summary,
      devices,
      apiResponseTime: `${duration}ms`,
    })
  } catch (error: any) {
    const duration = Date.now() - startTime

    console.error(`❌ API Error after ${duration}ms\n`)

    return NextResponse.json(
      {
        success: false,
        error: error.message,
        devices: [],
        apiResponseTime: `${duration}ms`,
      },
      { status: 500 },
    )
  }
}
