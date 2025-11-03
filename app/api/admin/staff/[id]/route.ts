import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    // The id could be either database ID or id_zkteco
    // Try to fetch user from database
    let userResult

    // Check if it's a numeric database ID
    const numericId = Number.parseInt(id)
    if (!isNaN(numericId)) {
      // Try to fetch by database ID first
      userResult = await sql(
        `SELECT 
          id,
          id_zkteco,
          name,
          department,
          email,
          role,
          created_at
        FROM users 
        WHERE id = $1 
        LIMIT 1`,
        [numericId],
      )

      // If not found by database ID, try by id_zkteco
      if (userResult.rows.length === 0) {
        userResult = await sql(
          `SELECT 
            id,
            id_zkteco,
            name,
            department,
            email,
            role,
            created_at
          FROM users 
          WHERE id_zkteco = $1 
          LIMIT 1`,
          [id],
        )
      }
    } else {
      // If not numeric, assume it's id_zkteco
      userResult = await sql(
        `SELECT 
          id,
          id_zkteco,
          name,
          department,
          email,
          role,
          created_at
        FROM users 
        WHERE id_zkteco = $1 
        LIMIT 1`,
        [id],
      )
    }

    if (userResult.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `User with ID ${id} not found in database. Please ensure the user has been synced from the ZKTeco device.`,
        },
        { status: 404 },
      )
    }

    const user = userResult.rows[0]

    // Format the response
    const userDetails = {
      id: user.id,
      name: user.name || "Unknown User",
      department: user.department || "Not Assigned",
      id_zkteco: user.id_zkteco,
      email: user.email || `user${user.id_zkteco}@hospital.local`,
      joinDate: user.created_at ? new Date(user.created_at).toISOString().split("T")[0] : "N/A",
      role: user.role || "staff",
    }

    console.log(`[v0] ✓ Fetched user details for ID ${id}:`, userDetails.name)

    return NextResponse.json({
      success: true,
      ...userDetails,
    })
  } catch (error: any) {
    console.error("[v0] ❌ User details API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch user details",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { name, email, department, role } = await request.json()

    const numericId = Number.parseInt(id)
    let userId = null

    if (!isNaN(numericId)) {
      // Try database ID first
      const userCheck = await sql(`SELECT id FROM users WHERE id = $1 LIMIT 1`, [numericId])
      if (userCheck.rows.length > 0) {
        userId = numericId
      } else {
        // Try id_zkteco
        const userCheck2 = await sql(`SELECT id FROM users WHERE id_zkteco = $1 LIMIT 1`, [id])
        if (userCheck2.rows.length > 0) {
          userId = userCheck2.rows[0].id
        }
      }
    } else {
      // Try id_zkteco
      const userCheck = await sql(`SELECT id FROM users WHERE id_zkteco = $1 LIMIT 1`, [id])
      if (userCheck.rows.length > 0) {
        userId = userCheck.rows[0].id
      }
    }

    if (userId === null) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }

    const result = await sql(
      `UPDATE users 
       SET name = $1, email = $2, department = $3, role = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING id, name, email, id_zkteco, department, role`,
      [name, email, department, role, userId],
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }

    console.log(`[v0] ✓ Updated user ${userId}`)
    return NextResponse.json({ success: true, user: result.rows[0] })
  } catch (error: any) {
    console.error("[v0] ❌ Error updating user:", error)
    return NextResponse.json({ success: false, error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const numericId = Number.parseInt(id)
    let userId = null

    if (!isNaN(numericId)) {
      // Try database ID first
      const userCheck = await sql(`SELECT id FROM users WHERE id = $1 LIMIT 1`, [numericId])
      if (userCheck.rows.length > 0) {
        userId = numericId
      } else {
        // Try id_zkteco
        const userCheck2 = await sql(`SELECT id FROM users WHERE id_zkteco = $1 LIMIT 1`, [id])
        if (userCheck2.rows.length > 0) {
          userId = userCheck2.rows[0].id
        }
      }
    } else {
      // Try id_zkteco
      const userCheck = await sql(`SELECT id FROM users WHERE id_zkteco = $1 LIMIT 1`, [id])
      if (userCheck.rows.length > 0) {
        userId = userCheck.rows[0].id
      }
    }

    if (userId === null) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }

    // Delete all related attendance/pointage records first
    try {
      await sql(`DELETE FROM pointage WHERE id_user = $1`, [userId])
    } catch (error) {
      // Pointage table might not exist, that's okay
      console.log(`[v0] ℹ️  Pointage table deletion skipped`)
    }

    // Delete the user
    const result = await sql(`DELETE FROM users WHERE id = $1 RETURNING id`, [userId])

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }

    console.log(`[v0] ✓ Deleted user ${userId}`)
    return NextResponse.json({ success: true, message: "User deleted successfully" })
  } catch (error: any) {
    console.error("[v0] ❌ Error deleting user:", error)
    return NextResponse.json({ success: false, error: "Failed to delete user" }, { status: 500 })
  }
}
