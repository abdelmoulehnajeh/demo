import { sql } from "./db"
import { ensureDatabaseReady } from "./db-init"

let dbInitialized = false

async function ensureDbInit() {
  if (!dbInitialized) {
    await ensureDatabaseReady()
    dbInitialized = true
  }
}

export async function checkRecordExists(data: { id_user: number; timestamp: Date; date?: string }) {
  try {
    // Try checking in the main pointage table first
    try {
      const result = await sql(
        `SELECT id FROM pointage 
         WHERE id_user = $1 
         AND timestamp = $2
         LIMIT 1`,
        [data.id_user, data.timestamp],
      )

      if (result.rows.length > 0) {
        return {
          exists: true,
          recordId: result.rows[0]?.id || null,
          location: "main",
        }
      }
    } catch (mainError: any) {
      // If pointage table doesn't exist, that's okay
      if (!mainError.message.includes("does not exist")) {
        throw mainError
      }
    }

    // Check in daily table if date is provided
    if (data.date) {
      const dateObj = new Date(data.date)
      const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
        .toString()
        .padStart(2, "0")}${dateObj.getFullYear()}`

      try {
        const result = await sql(
          `SELECT id FROM ${tableName}
           WHERE id_user = $1 
           AND timestamp = $2
           LIMIT 1`,
          [data.id_user, data.timestamp],
        )

        if (result.rows.length > 0) {
          return {
            exists: true,
            recordId: result.rows[0]?.id || null,
            location: "daily",
          }
        }
      } catch (dailyError: any) {
        // If daily table doesn't exist, record doesn't exist there
        if (!dailyError.message.includes("does not exist")) {
          throw dailyError
        }
      }
    }

    return { exists: false, recordId: null }
  } catch (error) {
    console.error(`[v0] Error checking record existence: ${error}`)
    return { exists: false, recordId: null }
  }
}

export async function getLastLogTimestamp(): Promise<Date | null> {
  try {
    const result = await sql(`SELECT MAX(timestamp) as last_timestamp FROM pointage ORDER BY timestamp DESC LIMIT 1`)

    if (result.rows.length > 0 && result.rows[0].last_timestamp) {
      return new Date(result.rows[0].last_timestamp)
    }
    return null
  } catch (error) {
    console.error(`[v0] Error getting last log timestamp: ${error}`)
    return null
  }
}

export async function createDailyPointageTable(date: Date) {
  await ensureDbInit()

  const dateStr = date.toISOString().split("T")[0] // YYYY-MM-DD format
  const tableName = `pointage_${date.getDate().toString().padStart(2, "0")}${(date.getMonth() + 1)
    .toString()
    .padStart(2, "0")}${date.getFullYear()}` // DDMMYYYY format

  try {
    const result = await sql(`SELECT * FROM create_daily_pointage_table($1::DATE)`, [dateStr])

    // If result exists, table was either created or already existed
    const tableInfo = result.rows[0]
    if (tableInfo) {
      const wasCreated = tableInfo.table_created
      console.log(`[v0] Daily table ${wasCreated ? "✨ created" : "✓ exists"}: ${tableName}`)

      return {
        success: true,
        created: wasCreated,
        tableName,
        message: tableInfo.message,
      }
    }

    return {
      success: true,
      created: false,
      tableName,
      message: "Table verified",
    }
  } catch (error) {
    console.error(`[v0] Error creating daily table for ${tableName}: ${error}`)
    throw error
  }
}

export async function getLastSyncDate() {
  try {
    const result = await sql(`
      SELECT MAX(timestamp) as last_sync 
      FROM pointage 
      WHERE timestamp IS NOT NULL
    `)
    return result.rows[0]?.last_sync || null
  } catch (error) {
    console.error(`[v0] Error getting last sync date: ${error}`)
    throw error
  }
}

export async function calculateHoursFromLastSync() {
  try {
    const lastSync = await getLastSyncDate()
    if (!lastSync) return 24

    const now = new Date()
    const lastSyncDate = new Date(lastSync)
    const hours = Math.ceil((now.getTime() - lastSyncDate.getTime()) / (1000 * 60 * 60))

    return Math.max(hours, 1)
  } catch (error) {
    console.error(`[v0] Error calculating hours: ${error}`)
    return 24
  }
}

export async function insertPointageRecord(data: {
  id_user: number
  id_zkteco: string
  timestamp: Date
  date: string
  time: string
  device_id: string
  type?: string
  state?: number
}) {
  await ensureDbInit()

  try {
    const dateObj = new Date(data.date)
    const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${dateObj.getFullYear()}`

    const existsCheck = await checkRecordExists({
      id_user: data.id_user,
      timestamp: data.timestamp,
      date: data.date,
    })

    if (existsCheck.exists) {
      console.log(`[v0] ⏭️  Record already exists: User ${data.id_user} at ${data.time} (skipping duplicate)`)
      return true
    }

    const tableResult = await createDailyPointageTable(dateObj)

    if (!tableResult.success) {
      throw new Error(`Failed to create daily table: ${tableResult.message}`)
    }

    try {
      const userCheck = await sql(`SELECT id FROM users WHERE id = $1 LIMIT 1`, [data.id_user])

      if (userCheck.rows.length === 0) {
        throw new Error(`User ID ${data.id_user} does not exist in users table`)
      }
    } catch (userCheckError: any) {
      console.error(`[v0] ❌ User validation failed: ${userCheckError.message}`)
      throw userCheckError
    }

    try {
      await sql(
        `INSERT INTO pointage (id_user, id_zkteco, timestamp, date, time, device_id, type, state)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT DO NOTHING`,
        [data.id_user, data.id_zkteco, data.timestamp, data.date, data.time, data.device_id, data.type, data.state],
      )
    } catch (mainTableError: any) {
      // If main pointage table doesn't exist, that's okay - we'll use daily tables
      if (!mainTableError.message.includes("does not exist")) {
        throw mainTableError
      }
      console.log(`[v0] ℹ️  Main pointage table not found, using daily table only`)
    }

    const insertQuery = `INSERT INTO ${tableName} (id_user, id_zkteco, timestamp, date, time, device_id, type, state)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT DO NOTHING`

    await sql(insertQuery, [
      data.id_user,
      data.id_zkteco,
      data.timestamp,
      data.date,
      data.time,
      data.device_id,
      data.type,
      data.state,
    ])

    console.log(`[v0] ✅ Inserted: User ${data.id_user} at ${data.time} in ${tableName}`)

    return true
  } catch (error) {
    console.error(`[v0] Error inserting pointage record: ${error}`)
    throw error
  }
}

export async function getUserAttendanceForDate(userId: number, date: string) {
  try {
    const dateObj = new Date(date)
    const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${dateObj.getFullYear()}`

    const result = await sql(`SELECT * FROM ${tableName} WHERE id_user = $1 ORDER BY timestamp ASC`, [userId])

    return result.rows
  } catch (error) {
    console.error(`[v0] Error fetching user attendance: ${error}`)
    return []
  }
}

export async function getUserAttendanceForDateRange(userId: number, startDate: string, endDate: string) {
  try {
    const records: any[] = []

    // Parse the date range
    const start = new Date(startDate)
    const end = new Date(endDate)

    // Iterate through each date in the range
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateObj = new Date(d)
      const dateStr = dateObj.toISOString().split("T")[0]
      const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
        .toString()
        .padStart(2, "0")}${dateObj.getFullYear()}`

      try {
        const result = await sql(`SELECT * FROM ${tableName} WHERE id_user = $1 ORDER BY timestamp ASC`, [userId])
        records.push(...result.rows)
      } catch (error: any) {
        if (!error.message.includes("does not exist")) {
          throw error
        }
      }
    }

    return records
  } catch (error) {
    console.error(`[v0] Error fetching user attendance for date range: ${error}`)
    return []
  }
}

export async function getAttendanceSummaryForDate(userId: number, date: string) {
  try {
    const result = await sql(`SELECT * FROM attendance_summary WHERE id_user = $1 AND date = $2`, [userId, date])

    return result.rows[0] || null
  } catch (error) {
    console.error(`[v0] Error fetching attendance summary: ${error}`)
    return null
  }
}

export async function getStaffForDate(date: string) {
  try {
    const dateObj = new Date(date)
    const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${dateObj.getFullYear()}`

    const result = await sql(
      `
      SELECT 
        u.id,
        u.id_zkteco,
        u.name,
        u.department,
        u.email,
        s.date,
        s.clock_in,
        s.clock_out,
        s.work_hours,
        CASE 
          WHEN s.clock_out IS NULL THEN 'Clocked In'
          ELSE 'Completed'
        END as status
      FROM users u
      LEFT JOIN attendance_summary s ON u.id = s.id_user AND s.date = $1
      ORDER BY u.name ASC
    `,
      [date],
    )

    return result.rows
  } catch (error) {
    console.error(`[v0] Error fetching staff for date: ${error}`)
    return []
  }
}

export async function logSyncOperation(data: {
  records_synced: number
  time_range_start: Date
  time_range_end: Date
  hours_range: number
  device_ip: string
  status: "success" | "error"
  error_message?: string
  duration_ms: number
}) {
  try {
    await sql(
      `INSERT INTO sync_logs (records_synced, time_range_start, time_range_end, hours_range, device_ip, status, error_message, duration_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        data.records_synced,
        data.time_range_start,
        data.time_range_end,
        data.hours_range,
        data.device_ip,
        data.status,
        data.error_message,
        data.duration_ms,
      ],
    )
  } catch (error) {
    console.error(`[v0] Error logging sync operation: ${error}`)
  }
}

export async function syncUserFromDevice(userData: {
  id_zkteco: string
  name: string
  email: string
  department: string
  role: string
}) {
  try {
    const result = await sql(
      `INSERT INTO users (id_zkteco, name, email, department, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id_zkteco) DO UPDATE SET
         name = EXCLUDED.name,
         email = EXCLUDED.email,
         department = EXCLUDED.department,
         role = EXCLUDED.role,
         updated_at = NOW()
       RETURNING id`,
      [userData.id_zkteco, userData.name, userData.email, userData.department, userData.role],
    )

    console.log("[v0] User synced:", userData.id_zkteco)
    return result.rows[0]?.id
  } catch (error) {
    console.error(`[v0] Error syncing user: ${error}`)
    throw error
  }
}

export async function getAllUsers() {
  try {
    const result = await sql(`
      SELECT 
        id,
        id_zkteco,
        name,
        department,
        email,
        role
      FROM users
      ORDER BY name ASC
    `)

    return result.rows
  } catch (error) {
    console.error(`[v0] Error fetching all users: ${error}`)
    return []
  }
}

export async function getStaffAttendanceForDateRange(startDate: string, endDate: string) {
  try {
    const userMap = new Map()

    const users = await getAllUsers()
    console.log("[v0] Total users in system:", users.length)

    users.forEach((user) => {
      userMap.set(user.id, {
        id: user.id,
        id_zkteco: user.id_zkteco,
        name: user.name,
        department: user.department,
        email: user.email,
        role: user.role,
        clock_in: null,
        clock_out: null,
        work_hours: 0,
        status: "Not Clocked In",
      })
    })

    // Parse the date range
    const start = new Date(startDate)
    const end = new Date(endDate)

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateObj = new Date(d)
      const dateStr = dateObj.toISOString().split("T")[0]
      const tableName = `pointage_${dateObj.getDate().toString().padStart(2, "0")}${(dateObj.getMonth() + 1)
        .toString()
        .padStart(2, "0")}${dateObj.getFullYear()}`

      console.log("[v0] Querying table:", tableName, "for date:", dateStr)

      try {
        const result = await sql(`
          SELECT DISTINCT
            id_user,
            MIN(time) as clock_in,
            MAX(time) as clock_out
          FROM ${tableName}
          GROUP BY id_user
        `)

        console.log("[v0] Found records in", tableName, ":", result.rows.length)

        result.rows.forEach((record) => {
          if (userMap.has(record.id_user)) {
            const user = userMap.get(record.id_user)
            user.clock_in = record.clock_in
            user.clock_out = record.clock_out

            if (record.clock_in && record.clock_out) {
              if (record.clock_in === record.clock_out) {
                // Same time entry - invalid/incomplete
                user.status = "Not Clocked In"
                user.work_hours = 0
              } else {
                // Different times - valid shift
                user.status = "Completed"
                const clockInTime = new Date(`2000-01-01 ${record.clock_in}`)
                const clockOutTime = new Date(`2000-01-01 ${record.clock_out}`)
                user.work_hours = (clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60 * 60)
              }
            } else if (record.clock_in && !record.clock_out) {
              user.status = "Clocked In"
              user.work_hours = 0
            }
          }
        })
      } catch (error: any) {
        if (!error.message.includes("does not exist")) {
          console.error("[v0] Query error for", tableName, ":", error.message)
          throw error
        }
        console.log("[v0] Table does not exist (expected):", tableName)
      }
    }

    const result = Array.from(userMap.values())
    console.log("[v0] Returning total staff with attendance data:", result.length)
    return result
  } catch (error) {
    console.error(`[v0] Error fetching staff attendance for date range: ${error}`)
    return []
  }
}
