// ============================================
// File: app/api/zkteco/user/[userId]/summary/route.ts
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
    
    const summary = await zktecoService.getUserAttendanceSummary(
      userId, 
      date || undefined
    )
    
    return NextResponse.json({
      success: true,
      summary: summary,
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
