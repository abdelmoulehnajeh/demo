// ============================================
// File: app/api/zkteco/attendance/route.ts
// ============================================
import { NextResponse } from 'next/server'
import { zktecoService } from '@/lib/zkteco-integration'

export async function GET() {
  try {
    const logs = await zktecoService.getAttendanceLogsWithProgress()
    
    return NextResponse.json({
      success: true,
      count: logs.length,
      logs: logs,
      message: 'Fetched all attendance logs from device',
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('API Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        suggestion: 'Device has too many logs. Consider using real-time monitoring or database sync.',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
