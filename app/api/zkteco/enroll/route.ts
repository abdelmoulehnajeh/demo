import { NextRequest, NextResponse } from 'next/server'
import { zktecoService } from '@/lib/zkteco-integration'

export async function POST(request: NextRequest) {
  try {
    const { userId, userName } = await request.json()
    if (!userId || !userName) {
      return NextResponse.json(
        { success: false, error: 'userId and userName required' },
        { status: 400 }
      )
    }
    
    const success = await zktecoService.enrollUser(userId, userName)
    return NextResponse.json({
      success,
      message: success 
        ? '✅ User enrolled! Scan fingerprint on device now.'
        : '❌ Enrollment failed'
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
