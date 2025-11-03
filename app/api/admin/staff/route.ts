import { type NextRequest, NextResponse } from "next/server"
import { getStaffAttendanceForDateRange } from "@/lib/pointeuse-db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get("startDate") || new Date().toISOString().split("T")[0]
    const endDate = searchParams.get("endDate") || new Date().toISOString().split("T")[0]

    const staff = await getStaffAttendanceForDateRange(startDate, endDate)

    return NextResponse.json({
      success: true,
      startDate,
      endDate,
      staff,
      count: staff.length,
    })
  } catch (error: any) {
    console.error("[v0] Staff API error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
