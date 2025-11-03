import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

// GET all departments from departments table
export async function GET(request: NextRequest) {
  try {
    const result = await sql(`
      SELECT name FROM departments 
      ORDER BY name ASC
    `)

    const departments = result.rows.map((row) => row.name)

    return NextResponse.json({
      success: true,
      departments,
      count: departments.length,
    })
  } catch (error: any) {
    console.error("[v0] Error fetching departments:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

// POST to update user departments (bulk update)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userIds, department } = body

    if (!Array.isArray(userIds) || !department) {
      return NextResponse.json({ success: false, error: "Missing userIds or department" }, { status: 400 })
    }

    // Prepare the user IDs for the query
    const placeholders = userIds.map((_, i) => `$${i + 1}`).join(",")
    const lastIndex = userIds.length + 1

    const result = await sql(
      `UPDATE users 
       SET department = $${lastIndex}, updated_at = NOW()
       WHERE id IN (${placeholders})
       RETURNING id, name, email, department`,
      [...userIds, department],
    )

    return NextResponse.json({
      success: true,
      updated: result.rows.length,
      users: result.rows,
    })
  } catch (error: any) {
    console.error("[v0] Error updating departments:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

// PUT to add a new department
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { newDepartment } = body

    if (!newDepartment || !newDepartment.trim()) {
      return NextResponse.json({ success: false, error: "New department name is required" }, { status: 400 })
    }

    // Insert new department into departments table
    const result = await sql(
      `INSERT INTO departments (name) 
       VALUES ($1)
       ON CONFLICT (name) DO NOTHING
       RETURNING name`,
      [newDepartment.trim()],
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: "Department already exists" }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      message: `Department "${newDepartment}" created successfully`,
      department: result.rows[0].name,
    })
  } catch (error: any) {
    console.error("[v0] Error adding department:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

// DELETE to remove a department
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const department = searchParams.get("department")

    if (!department) {
      return NextResponse.json({ success: false, error: "Department parameter is required" }, { status: 400 })
    }

    // First, unassign all users from this department
    const usersResult = await sql(
      `UPDATE users 
       SET department = NULL, updated_at = NOW()
       WHERE department = $1
       RETURNING id, name, email`,
      [department],
    )

    // Then delete the department
    const deptResult = await sql(
      `DELETE FROM departments 
       WHERE name = $1
       RETURNING name`,
      [department],
    )

    if (deptResult.rows.length === 0) {
      return NextResponse.json({ success: false, error: "Department not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: `Removed ${usersResult.rows.length} users from ${department} department and deleted it`,
      updated: usersResult.rows.length,
    })
  } catch (error: any) {
    console.error("[v0] Error deleting department:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
