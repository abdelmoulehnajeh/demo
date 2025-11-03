import { type NextRequest, NextResponse } from "next/server"
import { getAllUsers } from "@/lib/pointeuse-db"

// GET all staff without date filtering
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const department = searchParams.get("department")

    let staff = await getAllUsers()

    // Filter by department if provided
    if (department) {
      staff = staff.filter((s) => s.department === department)
    }

    return NextResponse.json({
      success: true,
      staff,
      count: staff.length,
    })
  } catch (error: any) {
    console.error("[v0] Staff API error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
