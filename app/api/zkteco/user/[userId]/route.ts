// ============================================
// File: app/api/zkteco/user/[userId]/route.ts
import { NextResponse } from 'next/server'
import { zktecoService } from '@/lib/zkteco-integration'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    
    const logs = await zktecoService.getUserAttendance(userId, date || undefined)
    
    return NextResponse.json({
      success: true,
      userId: userId,
      date: date || 'all',
      count: logs.length,
      logs: logs,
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
