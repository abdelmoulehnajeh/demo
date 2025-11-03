import { type NextRequest, NextResponse } from "next/server"
import { getUserAttendanceForDateRange } from "@/lib/pointeuse-db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    if (!id || !startDate || !endDate) {
      return NextResponse.json({ error: "Missing required parameters: id, startDate, endDate" }, { status: 400 })
    }

    const logs = await getUserAttendanceForDateRange(Number(id), startDate, endDate)

    return NextResponse.json({
      id,
      startDate,
      endDate,
      logs: logs.map((log: any) => ({
        timestamp: log.timestamp || log.created_at,
        date: log.date,
        time: log.time,
      })),
    })
  } catch (error) {
    console.error("[v0] Error fetching attendance:", error)
    return NextResponse.json({ error: "Failed to fetch attendance records" }, { status: 500 })
  }
}
