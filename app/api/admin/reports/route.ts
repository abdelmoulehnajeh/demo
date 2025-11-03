import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const startTime = searchParams.get("startTime") || "00:00"
    const endTime = searchParams.get("endTime") || "23:59"
    const department = searchParams.get("department")

    if (!startDate || !endDate) {
      return NextResponse.json({ success: false, error: "Missing startDate or endDate" }, { status: 400 })
    }

    const allRecords: any[] = []
    const monthlyMap = new Map()
    const deptMap = new Map()

    // Parse the date range
    const start = new Date(startDate)
    const end = new Date(endDate)

    // Create array of dates to avoid mutation issues
    const dates = []
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d))
    }

    for (const dateObj of dates) {
      const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
        .toString()
        .padStart(2, "0")}${dateObj.getFullYear()}`

      try {
        // Determine if this is the start date, end date, or middle date to apply correct time filters
        const isStartDate = dateObj.toISOString().split("T")[0] === startDate
        const isEndDate = dateObj.toISOString().split("T")[0] === endDate

        let timeFilter = ""
        const params: any[] = []

        if (isStartDate && isEndDate) {
          // Single day range: apply both start and end time filters
          timeFilter = "WHERE p.time >= $1 AND p.time <= $2"
          params.push(startTime, endTime)
        } else if (isStartDate) {
          // Start date: only apply start time filter (from this time onwards)
          timeFilter = "WHERE p.time >= $1"
          params.push(startTime)
        } else if (isEndDate) {
          // End date: only apply end time filter (up to this time)
          timeFilter = "WHERE p.time <= $1"
          params.push(endTime)
        } else {
          // Middle dates: include all times for the day
          timeFilter = ""
        }

        // Added department filter to WHERE clause properly
        if (department) {
          if (timeFilter) {
            timeFilter += ` AND u.department = $${params.length + 1}`
          } else {
            timeFilter = `WHERE u.department = $${params.length + 1}`
          }
          params.push(department)
        }

        const query = `
          SELECT 
            p.id,
            p.id_user,
            u.name,
            u.department,
            p.date,
            p.time as time_entry,
            ROW_NUMBER() OVER (PARTITION BY p.id_user, p.date ORDER BY p.time ASC) as entry_num
          FROM ${tableName} p
          JOIN users u ON p.id_user = u.id
          ${timeFilter}
          ORDER BY p.id_user, p.date, p.time ASC
        `

        const recordsResult = await sql(query, params)

        // Process records and pair clock in/out times
        const records = recordsResult.rows as any[]

        // Group records by user and date
        const grouped = new Map()
        records.forEach((record) => {
          const key = `${record.id_user}-${record.date}`
          if (!grouped.has(key)) {
            grouped.set(key, [])
          }
          grouped.get(key).push(record)
        })

        // Process each group
        grouped.forEach((userRecords) => {
          if (userRecords.length >= 2) {
            // Take first as clock in and last as clock out
            const firstRecord = userRecords[0]
            const lastRecord = userRecords[userRecords.length - 1]

            const clockIn = firstRecord.time_entry
            const clockOut = lastRecord.time_entry

            let workHours = 0
            if (clockIn && clockOut && clockIn !== clockOut) {
              const clockInTime = new Date(`2000-01-01 ${clockIn}`)
              const clockOutTime = new Date(`2000-01-01 ${clockOut}`)
              workHours = (clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60 * 60)
            }

            if (workHours > 0) {
              allRecords.push({
                id: firstRecord.id,
                name: firstRecord.name,
                department: firstRecord.department || "Unassigned",
                date: firstRecord.date,
                clock_in: clockIn,
                clock_out: clockOut,
                work_hours: Number.parseFloat(workHours.toFixed(2)),
              })

              // Update monthly data
              const month = dateObj.toLocaleString("default", { month: "short" })
              const monthKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}`
              if (!monthlyMap.has(monthKey)) {
                monthlyMap.set(monthKey, { month, hours: 0, attendance: new Set() })
              }
              const monthData = monthlyMap.get(monthKey)
              monthData.hours += workHours
              monthData.attendance.add(firstRecord.id_user)

              // Update department data
              const dept = firstRecord.department || "Unassigned"
              if (!deptMap.has(dept)) {
                deptMap.set(dept, { hours: 0, count: 0, total: new Set() })
              }
              const deptData = deptMap.get(dept)
              deptData.hours += workHours
              deptData.count += 1
              deptData.total.add(firstRecord.id_user)
            }
          } else if (userRecords.length === 1) {
            const record = userRecords[0]
            const time = record.time_entry

            allRecords.push({
              id: record.id,
              name: record.name,
              department: record.department || "Unassigned",
              date: record.date,
              clock_in: time,
              clock_out: "--:--",
              work_hours: 0,
            })
          }
        })
      } catch (error: any) {
        if (!error.message.includes("does not exist")) {
          console.error(`[v0] Error querying table ${tableName}:`, error.message)
        }
      }
    }

    // Format monthly data
    const monthlyData = Array.from(monthlyMap.values()).map((item) => ({
      month: item.month,
      hours: Math.round(item.hours),
      attendance: Math.round((item.attendance.size / 30) * 100),
    }))

    // Format department data
    const departmentData = Array.from(deptMap.entries()).map(([dept, data]) => ({
      department: dept,
      avgHours: Number.parseFloat((data.hours / data.count).toFixed(1)),
      attendance: Math.round((data.total.size / 30) * 100),
    }))

    return NextResponse.json({
      success: true,
      startDate,
      endDate,
      startTime,
      endTime,
      department: department || "All",
      allRecords,
      monthlyData,
      departmentData,
      summary: {
        totalRecords: allRecords.length,
        avgHours: (allRecords.reduce((sum, r) => sum + r.work_hours, 0) / (allRecords.length || 1)).toFixed(2),
        attendanceRate:
          departmentData.length > 0
            ? Math.round(departmentData.reduce((sum, d) => sum + d.attendance, 0) / departmentData.length)
            : 0,
      },
    })
  } catch (error: any) {
    console.error("[v0] Reports API error:", error.message)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { startDate, endDate, startTime, endTime, department } = await request.json()

    if (!startDate || !endDate) {
      return NextResponse.json({ success: false, error: "Missing dates" }, { status: 400 })
    }

    const timeStart = startTime || "00:00"
    const timeEnd = endTime || "23:59"

    const allRecords: any[] = []
    const start = new Date(startDate)
    const end = new Date(endDate)

    // Create array of dates to avoid mutation issues
    const dates = []
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d))
    }

    for (const dateObj of dates) {
      const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
        .toString()
        .padStart(2, "0")}${dateObj.getFullYear()}`

      try {
        // Apply correct date-aware time filtering for POST request
        const isStartDate = dateObj.toISOString().split("T")[0] === startDate
        const isEndDate = dateObj.toISOString().split("T")[0] === endDate

        let timeFilter = ""
        const params: any[] = []

        if (isStartDate && isEndDate) {
          timeFilter = "WHERE p.time >= $1 AND p.time <= $2"
          params.push(timeStart, timeEnd)
        } else if (isStartDate) {
          timeFilter = "WHERE p.time >= $1"
          params.push(timeStart)
        } else if (isEndDate) {
          timeFilter = "WHERE p.time <= $1"
          params.push(timeEnd)
        } else {
          timeFilter = ""
        }

        if (department) {
          if (timeFilter) {
            timeFilter += ` AND u.department = $${params.length + 1}`
          } else {
            timeFilter = `WHERE u.department = $${params.length + 1}`
          }
          params.push(department)
        }

        const query = `
          SELECT 
            p.id_user,
            u.name,
            u.department,
            p.date,
            p.time,
            ROW_NUMBER() OVER (PARTITION BY p.id_user, p.date ORDER BY p.time) as entry_num
          FROM ${tableName} p
          JOIN users u ON p.id_user = u.id
          ${timeFilter}
          ORDER BY p.date DESC, p.time ASC
        `

        const recordsResult = await sql(query, params)

        const records = recordsResult.rows as any[]
        const grouped = new Map()

        records.forEach((record) => {
          const key = `${record.id_user}-${record.date}`
          if (!grouped.has(key)) {
            grouped.set(key, { user: record, entries: [] })
          }
          grouped.get(key).entries.push(record.time)
        })

        grouped.forEach((item) => {
          const clockIn = item.entries[0] || "--:--"
          const clockOut = item.entries[item.entries.length - 1] || "--:--"
          let workHours = 0

          if (clockIn !== "--:--" && clockOut !== "--:--" && clockIn !== clockOut) {
            const clockInTime = new Date(`2000-01-01 ${clockIn}`)
            const clockOutTime = new Date(`2000-01-01 ${clockOut}`)
            workHours = (clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60 * 60)
          }

          allRecords.push({
            name: item.user.name,
            department: item.user.department || "Unassigned",
            date: item.user.date,
            clock_in: clockIn,
            clock_out: clockOut,
            work_hours: workHours.toFixed(2),
          })
        })
      } catch (error: any) {
        if (!error.message.includes("does not exist")) {
          console.error(`[v0] Error querying table ${tableName}:`, error.message)
        }
      }
    }

    // Generate CSV
    const csvHeaders = ["Name", "Department", "Date", "Clock In", "Clock Out", "Hours Worked"]
    const csvRows = allRecords.map((r) => [
      `"${r.name}"`,
      `"${r.department}"`,
      r.date,
      r.clock_in,
      r.clock_out,
      r.work_hours,
    ])

    const csv = [csvHeaders.join(","), ...csvRows.map((row) => row.join(","))].join("\n")

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="attendance-report-${startDate}-to-${endDate}.csv"`,
      },
    })
  } catch (error: any) {
    console.error("[v0] Download API error:", error.message)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
