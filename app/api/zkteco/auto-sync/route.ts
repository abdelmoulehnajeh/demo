import { NextResponse } from "next/server"
import { zktecoService } from "@/lib/zkteco-integration"
import { ZKTECO_DEVICES } from "@/lib/zkteco-devices"
import { createDailyPointageTable, insertPointageRecord, checkRecordExists } from "@/lib/pointeuse-db"

export async function POST() {
  const startTime = Date.now()

  try {
    console.log("[v0] ┌─────────────────────────────────────────────┐")
    console.log("[v0] │    🔄 AUTO SYNC: Checking for new logs     │")
    console.log("[v0] └─────────────────────────────────────────────┘")

    let totalNewRecords = 0
    let totalSkippedRecords = 0
    const results = []

    // Sync from all devices
    for (const device of ZKTECO_DEVICES) {
      try {
        console.log(`[v0] 📍 Checking ${device.name} (${device.ip})...`)

        let isConnected = false
        try {
          const connectionTest = await zktecoService.testConnection(device.ip, device.port)
          isConnected = connectionTest.success
        } catch (connError) {
          console.error(`[v0] ❌ Device ${device.name} is NOT connected - skipping sync`)
          results.push({
            device: device.name,
            status: "skipped",
            reason: "Device not connected",
          })
          continue // Skip this device entirely
        }

        if (!isConnected) {
          console.error(`[v0] ❌ Device ${device.name} connection failed - skipping sync`)
          results.push({
            device: device.name,
            status: "skipped",
            reason: "Device connection failed",
          })
          continue // Skip this device entirely
        }

        // Fetch last 24 hours of logs
        const endDate = new Date()
        const startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000)

        console.log(`[v0] 👥 Fetching users from ${device.name}...`)
        const users = await zktecoService.getUsers(device.ip, device.port)

        if (users.length > 0) {
          console.log(`[v0] 💾 Syncing ${users.length} users to database first...`)
          await zktecoService.syncUsersToDatabase(users)
          console.log(`[v0] ✅ Users synced successfully`)
        }

        const logs = await zktecoService.fetchAttendanceLogs(startDate, endDate, device.ip, device.port)
        console.log(`[v0] 📥 Retrieved ${logs.length} logs from ${device.name}`)

        let newRecords = 0
        let skippedRecords = 0

        for (const log of logs) {
          try {
            const existsResult = await checkRecordExists({
              id_user: Number.parseInt(log.userId || log.deviceUserId || "0"),
              timestamp: new Date(log.timestamp),
            })

            if (existsResult.exists) {
              console.log(`[v0]   ⏭️  Skipped: User ${log.userId} - already exists at ${log.time}`)
              skippedRecords++
              totalSkippedRecords++
              continue
            }

            // Create daily table for this log's date
            await createDailyPointageTable(new Date(log.date))

            await insertPointageRecord({
              id_user: Number.parseInt(log.userId || log.deviceUserId || "0"),
              id_zkteco: log.deviceUserId || log.userId || "0", // User ID from device, not device IP
              timestamp: new Date(log.timestamp),
              date: log.date,
              time: log.time,
              device_id: device.id, // Device ID from config, not device IP
              type: log.type,
              state: log.state,
            })

            console.log(`[v0]   ✅ New: User ${log.userId} - ${log.type} at ${log.time}`)
            newRecords++
            totalNewRecords++
          } catch (recordError: any) {
            console.error(`[v0]   ❌ Error processing log: ${recordError.message}`)
          }
        }

        results.push({
          device: device.name,
          logsChecked: logs.length,
          newRecords,
          skippedRecords,
          status: "success",
        })

        console.log(`[v0]   📊 ${device.name}: ${newRecords} new, ${skippedRecords} skipped`)
      } catch (deviceError: any) {
        console.error(`[v0] ❌ Error syncing ${device.name}: ${deviceError.message}`)
        results.push({
          device: device.name,
          status: "error",
          error: deviceError.message,
        })
      }
    }

    const duration = Date.now() - startTime

    console.log("[v0] ─".repeat(45))
    console.log("[v0] 📈 AUTO SYNC SUMMARY:")
    console.log(`[v0]   • New Records: ${totalNewRecords}`)
    console.log(`[v0]   • Skipped Records: ${totalSkippedRecords}`)
    console.log(`[v0]   • Duration: ${duration}ms`)
    console.log("[v0] ┌─────────────────────────────────────────────┐")
    console.log("[v0] │    ✅ AUTO SYNC COMPLETED                  │")
    console.log("[v0] └─────────────────────────────────────────────┘\n")

    return NextResponse.json({
      success: true,
      summary: {
        newRecords: totalNewRecords,
        skippedRecords: totalSkippedRecords,
        duration: `${duration}ms`,
      },
      devices: results,
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    const duration = Date.now() - startTime
    console.error("[v0] ❌ AUTO SYNC ERROR:", error.message)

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
