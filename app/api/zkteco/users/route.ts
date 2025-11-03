// File: app/api/zkteco/users/route.ts
import { NextResponse } from 'next/server'
import { zktecoService } from '@/lib/zkteco-integration'

export async function GET() {
  try {
    const users = await zktecoService.getUsers()
    
    return NextResponse.json({
      success: true,
      count: users.length,
      users: users,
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
