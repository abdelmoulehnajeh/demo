// ============================================
// File: app/api/zkteco/info/route.ts
// ============================================
import { NextResponse } from 'next/server'
import { zktecoService } from '@/lib/zkteco-integration'

export async function GET() {
  try {
    const info = await zktecoService.getDeviceInfo()
    
    return NextResponse.json({
      success: true,
      info: info,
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
