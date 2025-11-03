import { NextResponse } from "next/server"
import { zktecoService } from "@/lib/zkteco-integration"
import { ZKTECO_DEVICES } from "@/lib/zkteco-devices"

export async function POST(request: Request) {
  const startTime = Date.now()

  try {
    const { hours = 24 } = await request.json().catch(() => ({ hours: 24 }))

    console.log("┌─────────────────────────────────────────────┐")
    console.log("│  🔄 API: SYNC ALL DEVICES TO DATABASE      │")
    console.log("└─────────────────────────────────────────────┘")
    console.log(`Syncing last ${hours} hours from all ${ZKTECO_DEVICES.length} devices...\n`)

    const syncResults = await zktecoService.syncAllDevices(hours)

    const duration = Date.now() - startTime

    const totalRecords = syncResults.reduce((sum, r) => sum + (r.recordsCount || 0), 0)
    const totalUsers = syncResults.reduce((sum, r) => sum + (r.usersCount || 0), 0)
    const successfulDevices = syncResults.filter((r) => r.success).length

    console.log(`\n✅ SYNC COMPLETED in ${duration}ms`)
    console.log(`   • Total Records: ${totalRecords}`)
    console.log(`   • Total Users: ${totalUsers}`)
    console.log(`   • Successful Devices: ${successfulDevices}/${ZKTECO_DEVICES.length}\n`)

    return NextResponse.json({
      success: true,
      summary: {
        totalDevices: ZKTECO_DEVICES.length,
        successfulDevices,
        totalRecordsSynced: totalRecords,
        totalUsersSynced: totalUsers,
        hourRange: hours,
      },
      devices: syncResults,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    const duration = Date.now() - startTime

    console.error(`❌ Sync Error after ${duration}ms:`, error.message)

    return NextResponse.json(
      {
        success: false,
        error: error.message,
        duration: `${duration}ms`,
      },
      { status: 500 },
    )
  }
}
