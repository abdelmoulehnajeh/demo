// ============================================
// File: app/api/zkteco/realtime/start/route.ts
// NEW: Real-time monitoring endpoint
// ============================================
import { NextResponse } from 'next/server'
import { zktecoService } from '@/lib/zkteco-integration'

// Store logs temporarily in memory (in production, save to database)
const realtimeLogs: any[] = []

export async function POST() {
  try {
    // Start real-time monitoring
    const zkInstance = await zktecoService.startRealTimeMonitoring((log) => {
      console.log('📝 Saving new log:', log)
      realtimeLogs.push(log)
      // TODO: Save to database here
      // await db.attendance.create({ data: log })
    })
    
    return NextResponse.json({
      success: true,
      message: 'Real-time monitoring started. Device will now push new attendance logs automatically.',
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('API Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
