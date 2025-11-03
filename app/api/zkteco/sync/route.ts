// ============================================
// app/api/zkteco/sync/route.ts
// Enhanced with detailed console logging and multi-device support
// ============================================

import { type NextRequest, NextResponse } from "next/server"
import { zktecoService } from "@/lib/zkteco-integration"
import { ZKTECO_DEVICES } from "@/lib/zkteco-devices"

export async function GET(request: NextRequest) {
  const startTime = Date.now()

  try {
    const searchParams = request.nextUrl.searchParams
    const hours = Number.parseInt(searchParams.get("hours") || "1")
    const deviceId = searchParams.get("deviceId") // optional: sync specific device

    console.log("[v0] ┌─────────────────────────────────────────────┐")
    console.log("[v0] │      🔄 MULTI-DEVICE SYNC STARTED           │")
    console.log("[v0] └─────────────────────────────────────────────┘")
    console.log(`[v0] ⏰ Time Range: Last ${hours} hour(s)`)
    console.log(`[v0] 📱 Devices: ${deviceId ? deviceId : "All"}`)
    console.log("[v0] ─".repeat(45))

    let devicesToSync = ZKTECO_DEVICES
    if (deviceId) {
      devicesToSync = devicesToSync.filter((d) => d.id === deviceId)
    }

    const allResults = {
      success: true,
      devices: [] as any[],
      totalUsers: 0,
      totalRecords: 0,
      duration: 0,
    }

    const syncWithTimeout = async () => {
      for (const device of devicesToSync) {
        try {
          console.log(`[v0] \n📍 Syncing ${device.name} (${device.ip})...`)

          const endDate = new Date()
          const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000)

          // If a device is not responding, skip it quickly
          try {
            console.log(`[v0] 👥 Fetching users from ${device.name}...`)
            const users = await Promise.race([
              zktecoService.getUsers(device.ip, device.port),
              new Promise<any>((_, reject) =>
                setTimeout(() => reject(new Error("Device timeout during user fetch")), 15000),
              ),
            ])

            console.log(`[v0] 📥 Fetching records from ${device.name}...`)
            const records = await Promise.race([
              zktecoService.fetchAttendanceLogs(startDate, endDate, device.ip, device.port),
              new Promise<any>((_, reject) =>
                setTimeout(() => reject(new Error("Device timeout during log fetch")), 15000),
              ),
            ])

            if (records.length > 0 || users.length > 0) {
              console.log(`[v0] 💾 Syncing ${users.length} users and ${records.length} records...`)
              await zktecoService.syncToDatabase(records, users)

              allResults.devices.push({
                deviceId: device.id,
                deviceName: device.name,
                deviceIp: device.ip,
                usersCount: users.length,
                recordsCount: records.length,
                status: "success",
              })

              allResults.totalUsers += users.length
              allResults.totalRecords += records.length
            }
          } catch (deviceError: any) {
            console.error(`[v0] ⏱️ Device ${device.name} timed out or failed - skipping: ${deviceError.message}`)
            allResults.devices.push({
              deviceId: device.id,
              deviceName: device.name,
              deviceIp: device.ip,
              status: "skipped",
              reason: "Device offline or timeout",
            })
          }
        } catch (error: any) {
          console.error(`[v0] ❌ Failed to sync ${device.name}: ${error.message}`)
          allResults.devices.push({
            deviceId: device.id,
            deviceName: device.name,
            deviceIp: device.ip,
            status: "error",
            error: error.message,
          })
        }
      }
    }

    await Promise.race([
      syncWithTimeout(),
      new Promise<void>((_, reject) => setTimeout(() => reject(new Error("Overall sync operation timeout")), 60000)), // 60-second overall limit
    ])

    const duration = Date.now() - startTime
    allResults.duration = duration

    console.log("[v0] ─".repeat(45))
    console.log("[v0] 📈 SYNC SUMMARY:")
    console.log(`[v0]   • Devices Synced: ${allResults.devices.length}`)
    console.log(`[v0]   • Total Users: ${allResults.totalUsers}`)
    console.log(`[v0]   • Total Records: ${allResults.totalRecords}`)
    console.log(`[v0]   • Duration: ${duration}ms`)
    console.log("[v0] ┌─────────────────────────────────────────────┐")
    console.log("[v0] │      🎉 MULTI-DEVICE SYNC COMPLETED         │")
    console.log("[v0] └─────────────────────────────────────────────┘\n")

    return NextResponse.json(allResults)
  } catch (error: any) {
    const duration = Date.now() - startTime
    console.error("[v0] ❌ SYNC ERROR:", error.message)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const data = await request.json()
    const records = Array.isArray(data) ? data : [data]

    console.log("┌─────────────────────────────────────────────┐")
    console.log("│      📡 WEBHOOK RECEIVED                    │")
    console.log("└─────────────────────────────────────────────┘")
    console.log(`📦 Received ${records.length} record(s)`)
    console.log(`⏰ Timestamp: ${new Date().toISOString()}`)
    console.log("─".repeat(45))

    console.log("📊 WEBHOOK DATA:")
    records.forEach((record, index) => {
      console.log(`\n  Record #${index + 1}:`)
      console.log(`    👤 User ID:      ${record.userId || record.deviceUserId || "N/A"}`)
      console.log(`    📅 Date:         ${record.date || "N/A"}`)
      console.log(`    🕐 Time:         ${record.time || "N/A"}`)
      console.log(`    📍 Type:         ${record.type || "N/A"}`)
      console.log(`    🔢 State:        ${record.state !== undefined ? record.state : "N/A"}`)
      console.log(`    📱 Device:       ${record.deviceId || "N/A"}`)
      console.log(`    ⏱️  Timestamp:    ${record.timestamp || "N/A"}`)
      console.log(`    🔴 Realtime:     ${record.isRealtime ? "Yes" : "No"}`)
    })
    console.log("\n" + "─".repeat(45))

    console.log("💾 Processing webhook and syncing to database...")
    await zktecoService.syncToDatabase(records)
    console.log("✅ Database sync completed successfully")

    const duration = Date.now() - startTime
    console.log("─".repeat(45))
    console.log("📈 WEBHOOK SUMMARY:")
    console.log(`  • Records Processed: ${records.length}`)
    console.log(`  • Duration: ${duration}ms`)
    console.log(`  • Status: SUCCESS ✅`)
    console.log("─".repeat(45))
    console.log("┌─────────────────────────────────────────────┐")
    console.log("│      🎉 WEBHOOK PROCESSED SUCCESSFULLY      │")
    console.log("└─────────────────────────────────────────────┘\n")

    return NextResponse.json({
      success: true,
      message: `Processed ${records.length} records`,
      records: records.length,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
      processedRecords: records,
    })
  } catch (error: any) {
    const duration = Date.now() - startTime
    console.error("─".repeat(45))
    console.error("❌ WEBHOOK ERROR:")
    console.error(`  • Error: ${error.message}`)
    console.error(`  • Duration: ${duration}ms`)
    console.error(`  • Stack:`)
    console.error(error.stack)
    console.error("─".repeat(45))
    console.error("┌─────────────────────────────────────────────┐")
    console.error("│      ❌ WEBHOOK FAILED                      │")
    console.error("└─────────────────────────────────────────────┘\n")

    return NextResponse.json(
      {
        success: false,
        error: error.message,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
