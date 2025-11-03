/**
 * Utility functions for handling attendance data
 * Manages daily table creation and data synchronization
 */

// Get table name for a specific date
export function getAttendanceTableName(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `attendance_${year}_${month}_${day}`
}

// Get date from table name
export function getDateFromTableName(tableName: string): Date {
  const match = tableName.match(/attendance_(\d{4})_(\d{2})_(\d{2})/)
  if (match) {
    const [, year, month, day] = match
    return new Date(Number.parseInt(year), Number.parseInt(month) - 1, Number.parseInt(day))
  }
  throw new Error("Invalid table name format")
}

// Get current date formatted as YYYY-MM-DD
export function getCurrentDateString(): string {
  return new Date().toISOString().split("T")[0]
}

// Calculate hours between two timestamps
export function calculateDurationHours(clockIn: Date, clockOut: Date): number {
  const diff = clockOut.getTime() - clockIn.getTime()
  return diff / (1000 * 60 * 60) // Convert milliseconds to hours
}

// Format time for display
export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
}

// Format date for display
export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
}

// Get last 24 hours of data (for sync calculation)
export function getLastSyncHours(lastSyncTime?: Date): number {
  if (!lastSyncTime) return 24
  const now = new Date()
  const diff = now.getTime() - lastSyncTime.getTime()
  return Math.ceil(diff / (1000 * 60 * 60))
}

// Parse attendance record
export interface AttendanceRecord {
  userId: number
  idZkteco: number
  clockIn: Date
  clockOut?: Date
  duration?: number
  date: string
}

// Process attendance records from device
export function processAttendanceRecords(records: any[]): AttendanceRecord[] {
  return records.map((record) => ({
    userId: record.user_id,
    idZkteco: record.id_zkteco,
    clockIn: new Date(record.clock_in),
    clockOut: record.clock_out ? new Date(record.clock_out) : undefined,
    duration: record.duration || 0,
    date: new Date(record.clock_in).toISOString().split("T")[0],
  }))
}

// Group records by user and date
export function groupRecordsByUserAndDate(records: AttendanceRecord[]): Map<string, AttendanceRecord[]> {
  const grouped = new Map<string, AttendanceRecord[]>()

  records.forEach((record) => {
    const key = `${record.userId}_${record.date}`
    if (!grouped.has(key)) {
      grouped.set(key, [])
    }
    grouped.get(key)!.push(record)
  })

  return grouped
}

// Get first and last punch times for a day
export function getDayPunchTimes(records: AttendanceRecord[]): { clockIn?: Date; clockOut?: Date } {
  const sorted = [...records].sort((a, b) => a.clockIn.getTime() - b.clockIn.getTime())

  return {
    clockIn: sorted[0]?.clockIn,
    clockOut: sorted[sorted.length - 1]?.clockOut || sorted[sorted.length - 1]?.clockIn,
  }
}
