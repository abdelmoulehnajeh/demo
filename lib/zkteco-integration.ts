// ============================================
// lib/zkteco-integration.ts
// FIXED: Proper timezone handling for timestamps
// ============================================

// @ts-ignore
import ZKLib from "node-zklib"
import { insertPointageRecord, createDailyPointageTable, syncUserFromDevice } from "./pointeuse-db"
import { ZKTECO_DEVICES } from "./zkteco-devices"

const createZKInstance = (deviceIp: string, devicePort: number) => {
  return new ZKLib(deviceIp, devicePort, 30000, 5200)
}

interface ZKUser {
  uid: string
  name: string
  cardno: string
  role: number
  password?: string
}

interface ZKAttendance {
  uid: string
  deviceUserId: string
  recordTime: Date
  type: number
  state: number
}

const SOCKET_CONNECT_TIMEOUT = 3000 // 3 seconds for initial connection
const DEVICE_INFO_TIMEOUT = 5000 // 5 seconds for device info
const ATTENDANCE_TIMEOUT = 30000 // 30 seconds for fetching large attendance logs

// Helper function to format timestamp consistently
// This ensures the timestamp from the device is treated as local time
const formatTimestamp = (recordTime: Date) => {
  // Create a date object that preserves the local time from the device
  const date = new Date(recordTime)

  // Format as YYYY-MM-DD HH:MM:SS in local timezone
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  const seconds = String(date.getSeconds()).padStart(2, "0")

  const timestamp = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  const dateOnly = `${year}-${month}-${day}`
  const timeOnly = `${hours}:${minutes}:${seconds}`

  return {
    timestamp, // YYYY-MM-DD HH:MM:SS format for PostgreSQL TIMESTAMP
    date: dateOnly, // YYYY-MM-DD
    time: timeOnly, // HH:MM:SS
    dateObj: new Date(timestamp), // Date object for database operations
  }
}

export const zktecoService = {
  /** Get real users from the device */
  getUsers: async (deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      zkInstance = createZKInstance(device.ip, device.port)

      console.log(`[v0] 🔌 Connecting to ${device.name} (${device.ip}:${device.port})...`)
      await withTimeout(zkInstance.createSocket(), SOCKET_CONNECT_TIMEOUT)
      console.log(`[v0] ✅ Connected to ${device.name}`)

      console.log(`[v0] 📥 Fetching users from ${device.name}...`)
      const users = await zkInstance.getUsers()
      console.log(`[v0] 📋 Retrieved ${users.data.length} users from ${device.name}`)

      await zkInstance.disconnect()
      console.log(`[v0] 🔌 Disconnected from ${device.name}`)

      return users.data.map((user: ZKUser) => ({
        userId: user.uid,
        userName: user.name,
        cardNumber: user.cardno,
        role: user.role,
        password: user.password ? "****" : null,
        deviceId: device.id,
        deviceIp: device.ip,
      }))
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching users from ${device.name}:`, error.message)
      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }
      throw new Error(`Failed to fetch users from ${device.name}: ${error.message}`)
    }
  },

  getUserAttendance: async (userId: string, date?: string, deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      const targetUserId = Number(userId)
      if (isNaN(targetUserId)) return []

      zkInstance = await createZKInstance(device.ip, device.port)
      await zkInstance.createSocket()

      const allLogs = await zkInstance.getAttendances()
      await zkInstance.disconnect()

      if (!allLogs?.data) return []

      let filtered = allLogs.data.filter((log: any) => Number(log.deviceUserId) === targetUserId)

      if (date) {
        filtered = filtered.filter((log: any) => {
          const formatted = formatTimestamp(log.recordTime)
          return formatted.date === date
        })
      }

      return filtered.map((log: any) => {
        const formatted = formatTimestamp(log.recordTime)
        return {
          userId: userId,
          timestamp: formatted.timestamp,
          date: formatted.date,
          time: formatted.time,
          type: log.type === 0 ? "check-in" : log.type === 1 ? "check-out" : "unknown",
          state: log.state,
          deviceId: device.id,
          deviceIp: device.ip,
        }
      })
    } catch (error: any) {
      if (zkInstance) await zkInstance.disconnect().catch(() => {})
      throw new Error(`Failed to fetch user attendance from ${device.name}: ${error.message}`)
    }
  },

  getAttendanceLogsWithProgress: async (deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    const allLogs: any[] = []

    try {
      zkInstance = createZKInstance(device.ip, device.port)

      console.log(`[v0] 🔌 Connecting to ${device.name}...`)
      await zkInstance.createSocket()
      console.log(`[v0] ✅ Connected`)

      console.log(`[v0] 📥 Fetching attendance logs from ${device.name} (may take a while for large datasets)...`)

      const logs = await zkInstance.getAttendances((progress: any) => {
        console.log(`[v0] 📊 Progress from ${device.name}: Received batch of logs...`)
      })

      await zkInstance.disconnect()

      if (!logs || !logs.data) {
        console.log(`[v0] ⚠️  No attendance logs found on ${device.name}`)
        return []
      }

      console.log(`[v0] 📋 Retrieved ${logs.data.length} attendance records from ${device.name}`)

      return logs.data.map((log: ZKAttendance) => {
        const formatted = formatTimestamp(log.recordTime)
        return {
          userId: log.uid,
          deviceUserId: log.deviceUserId,
          timestamp: formatted.timestamp,
          date: formatted.date,
          time: formatted.time,
          type: log.type === 0 ? "check-in" : log.type === 1 ? "check-out" : "unknown",
          state: log.state,
          deviceId: device.id,
          deviceIp: device.ip,
        }
      })
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching logs from ${device.name}:`, error)
      const errorMsg = error.message || error.err?.message || String(error.err) || "Unknown error"

      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }

      if (errorMsg.includes("TIMEOUT") || errorMsg.includes("timeout")) {
        throw new Error(
          `Device timeout on ${device.name} - too many logs stored on device. Consider syncing to database.`,
        )
      }

      throw new Error(`Failed to fetch attendance logs from ${device.name}: ${errorMsg}`)
    }
  },

  fetchAttendanceLogs: async (startDate: Date, endDate: Date, deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      zkInstance = createZKInstance(device.ip, device.port)

      console.log(`[v0] 🔌 Connecting to ${device.name} for sync...`)
      await withTimeout(zkInstance.createSocket(), SOCKET_CONNECT_TIMEOUT)
      console.log(`[v0] ✅ Connected`)

      console.log(
        `[v0] 📥 Fetching logs from ${device.name} between ${startDate.toISOString()} and ${endDate.toISOString()}`,
      )
      const logs = await withTimeout(zkInstance.getAttendances(), ATTENDANCE_TIMEOUT)

      await zkInstance.disconnect()

      if (!logs || !logs.data) {
        console.log(`[v0] ⚠️  No attendance logs found on ${device.name}`)
        return []
      }

      const filtered = logs.data.filter((log: ZKAttendance) => {
        const logTime = new Date(log.recordTime).getTime()
        return logTime >= startDate.getTime() && logTime <= endDate.getTime()
      })

      console.log(`[v0] 📋 Found ${filtered.length} logs in date range on ${device.name} (total: ${logs.data.length})`)

      return filtered.map((log: ZKAttendance) => {
        const formatted = formatTimestamp(log.recordTime)
        return {
          userId: log.uid,
          deviceUserId: log.deviceUserId,
          timestamp: formatted.timestamp,
          date: formatted.date,
          time: formatted.time,
          type: log.type === 0 ? "check-in" : log.type === 1 ? "check-out" : "unknown",
          state: log.state,
          deviceId: device.id,
          deviceIp: device.ip,
        }
      })
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching logs from ${device.name}:`, error)
      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }
      throw new Error(`Failed to fetch attendance logs from ${device.name}: ${error.message}`)
    }
  },

  syncUsersToDatabase: async (users: any[]) => {
    try {
      console.log(`[v0] 👥 Syncing ${users.length} users to database...`)

      let successCount = 0
      let errorCount = 0
      let skippedCount = 0

      for (const user of users) {
        try {
          const id_zkteco = String(user.userId || user.uid || user.id_zkteco || "0")

          const { sql } = await import("./db")
          const existingUser = await sql(`SELECT id FROM users WHERE id_zkteco = $1 LIMIT 1`, [id_zkteco])

          if (existingUser.rows.length > 0) {
            console.log(`[v0]   ⏭️  User ${id_zkteco} already exists in database - skipping`)
            skippedCount++
            continue
          }

          console.log(`[v0]   • Syncing user: id_zkteco=${id_zkteco}, name=${user.userName || user.name}`)

          await syncUserFromDevice({
            id_zkteco: id_zkteco,
            name: user.userName || user.name || "Unknown",
            email: user.email || `user${id_zkteco}@hospital.local`,
            department: user.department || "General",
            role: user.role === 1 ? "admin" : "staff",
          })

          successCount++
        } catch (userError: any) {
          console.error(`[v0]   ❌ Failed to sync user: ${userError.message}`)
          errorCount++
        }
      }

      console.log(`[v0] 👥 Users synced: ${successCount} success, ${errorCount} failed, ${skippedCount} skipped`)
      return { success: true, count: successCount, failed: errorCount, skipped: skippedCount }
    } catch (error: any) {
      console.error("[v0] ❌ User sync error:", error)
      throw error
    }
  },

  syncToDatabase: async (records: any[], users?: any[]) => {
    try {
      if (users && users.length > 0) {
        console.log(`[v0] 👥 Syncing ${users.length} users from device first...`)
        try {
          await zktecoService.syncUsersToDatabase(users)
          console.log(`[v0] ✅ Users synced successfully`)
        } catch (userSyncError: any) {
          console.error(`[v0] ⚠️  Warning: User sync had issues: ${userSyncError.message}`)
          // Continue with log sync even if user sync has issues
        }
      }

      console.log(`[v0] 💾 Syncing ${records.length} attendance records...`)

      let successCount = 0
      let errorCount = 0
      let skippedCount = 0

      const { sql } = await import("./db")
      const { checkRecordExists } = await import("./pointeuse-db")

      for (const record of records) {
        try {
          let dbUserId: number | null = null

          if (record.userId || record.deviceUserId) {
            const deviceUserId = String(record.userId || record.deviceUserId)
            console.log(`[v0]   🔍 Looking up user with id_zkteco=${deviceUserId}...`)
            try {
              const userResult = await sql(`SELECT id FROM users WHERE id_zkteco = $1 LIMIT 1`, [deviceUserId])

              if (userResult.rows.length > 0) {
                dbUserId = userResult.rows[0].id
                console.log(`[v0]   ✓ Found user in DB: id_zkteco=${deviceUserId} -> db_id=${dbUserId}`)
              } else {
                console.warn(`[v0]   ⚠️ User with id_zkteco=${deviceUserId} not found in database`)
              }
            } catch (lookupError: any) {
              console.warn(`[v0]   ⚠️ Could not lookup user: ${lookupError.message}`)
            }
          }

          if (!dbUserId) {
            console.log(`[v0]   ⏭️  Skipped: User ${record.userId || record.deviceUserId} not in database`)
            skippedCount++
            continue
          }

          // FIXED: Use string timestamp directly instead of converting to Date
          // The timestamp is already in the correct format: YYYY-MM-DD HH:MM:SS
          const existsResult = await checkRecordExists({
            id_user: dbUserId,
            timestamp: record.timestamp, // Use string directly
            date: record.date,
          })

          if (existsResult.exists) {
            console.log(
              `[v0]   ⏭️  Record already exists: User ${dbUserId} at ${record.time} (${existsResult.location}) - skipping`,
            )
            skippedCount++
            continue
          }

          await createDailyPointageTable(new Date(record.date))

          // FIXED: Pass timestamp as string, not Date object
          await insertPointageRecord({
            id_user: dbUserId,
            id_zkteco: record.deviceUserId || record.userId || "0",
            timestamp: record.timestamp, // Use string directly
            date: record.date,
            time: record.time,
            device_id: record.deviceId || "unknown",
            type: record.type,
            state: record.state,
          })

          console.log(`[v0]   ✅ Saved: User ${record.userId} (DB ID: ${dbUserId}) - ${record.type} at ${record.time}`)
          successCount++
        } catch (recordError: any) {
          console.error(`[v0]   ❌ Error: ${recordError.message}`)
          errorCount++
        }
      }

      console.log(`[v0] 📊 Sync Complete: ${successCount} saved, ${errorCount} failed, ${skippedCount} skipped`)
      return { success: true, count: successCount, failed: errorCount, skipped: skippedCount }
    } catch (error: any) {
      console.error("[v0] ❌ Database sync error:", error)
      throw error
    }
  },

  getDeviceInfo: async (deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      zkInstance = createZKInstance(device.ip, device.port)

      console.log(`[v0] 🔌 Connecting to ${device.name}...`)
      await zkInstance.createSocket()
      console.log(`[v0] ✅ Connected`)

      const info = await zkInstance.getInfo()

      await zkInstance.disconnect()

      return {
        firmwareVersion: info.firmwareVersion || "Unknown",
        platform: info.platform || "Unknown",
        deviceName: info.deviceName || "IN01-A",
        serialNumber: info.serialNumber || "Unknown",
        userCount: info.userCount || info.userCounts || 0,
        logCount: info.logCount || info.logCounts || 0,
        logCapacity: info.logCapacity || 100000,
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error getting device info from ${device.name}:`, error)
      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }
      throw new Error(`Failed to fetch device info from ${device.name}: ${error.message}`)
    }
  },

  getDeviceStatus: async (deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      zkInstance = createZKInstance(device.ip, device.port)

      console.log(`[v0] 🔌 Connecting to ${device.name} (${device.ip}:${device.port})...`)

      const startTime = Date.now()
      await withTimeout(zkInstance.createSocket(), SOCKET_CONNECT_TIMEOUT)
      const connectionTime = Date.now() - startTime

      console.log(`[v0] ✅ Connected to ${device.name} in ${connectionTime}ms`)

      let info: any = {}
      try {
        info = await withTimeout(zkInstance.getInfo(), DEVICE_INFO_TIMEOUT)
        console.log(`[v0] 📊 Device Info Retrieved from ${device.name}:`, JSON.stringify(info))
      } catch (infoError: any) {
        console.warn(
          `[v0] ⚠️ Could not get full device info from ${device.name}, continuing with partial data:`,
          infoError.message,
        )
        info = {
          userCount: 0,
          userCounts: 0,
          logCount: 0,
          logCounts: 0,
          logCapacity: 100000,
          firmwareVersion: "Unknown",
        }
      }

      const userCount = Number(info?.userCount || info?.userCounts) || 0
      const logCount = Number(info?.logCount || info?.logCounts) || 0
      const logCapacity = Number(info?.logCapacity) || 100000
      const logUsagePercent = logCapacity > 0 ? Number.parseFloat(((logCount / logCapacity) * 100).toFixed(2)) : 0

      console.log(
        `[v0] 📊 Parsed values from ${device.name}: users=${userCount}, logs=${logCount}, capacity=${logCapacity}`,
      )

      await zkInstance.disconnect()

      const status = {
        connected: true,
        deviceId: device.id,
        deviceName: device.name,
        deviceIp: device.ip,
        connectionTime: `${connectionTime}ms`,
        firmwareVersion: info?.firmwareVersion || "Unknown",
        userCount: userCount,
        logCount: logCount,
        logCapacity: logCapacity,
        logUsagePercent: logUsagePercent,
        health: logUsagePercent > 90 ? "warning" : logUsagePercent > 75 ? "caution" : "good",
        timestamp: new Date().toISOString(),
      }

      console.log(`[v0] ✅ Device Status for ${device.name}:`, status)
      return status
    } catch (error: any) {
      console.error(`[v0] ❌ Failed to get status from ${device.name}: ${error.message}`)

      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }

      throw new Error(`Failed to fetch device status from ${device.name}: ${error.message}`)
    }
  },

  syncAllDevices: async (hours = 24) => {
    console.log(`[v0] 🔄 Starting multi-device sync for all ${ZKTECO_DEVICES.length} devices...`)

    const results = []

    const deviceConnectionChecks = await Promise.all(
      ZKTECO_DEVICES.map(async (device) => {
        try {
          const zkInstance = createZKInstance(device.ip, device.port)
          await withTimeout(zkInstance.createSocket(), 2000) // 2 second quick check
          await zkInstance.disconnect()
          return { ...device, isOnline: true }
        } catch (error) {
          console.log(`[v0] ⏭️  ${device.name} (${device.ip}) is OFFLINE - skipping sync`)
          return { ...device, isOnline: false }
        }
      }),
    )

    // Only sync from devices that are online
    const onlineDevices = deviceConnectionChecks.filter((d) => d.isOnline)
    console.log(`[v0] ✅ Online devices: ${onlineDevices.length}/${ZKTECO_DEVICES.length}`)

    for (const device of onlineDevices) {
      try {
        console.log(`[v0] \n📍 Syncing from ${device.name} (${device.ip})...`)

        let records: any[] = []
        try {
          records = await zktecoService.getAttendanceLogsWithProgress(device.ip, device.port)
          console.log(`[v0] 📋 Retrieved ${records.length} total logs from ${device.name}`)
        } catch (logError: any) {
          console.warn(`[v0] ⚠️ Could not fetch all logs from ${device.name}: ${logError.message}`)
          // Fall back to time-based sync if full fetch fails
          const endDate = new Date()
          const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000)
          records = await zktecoService.fetchAttendanceLogs(startDate, endDate, device.ip, device.port)
        }

        const users = await zktecoService.getUsers(device.ip, device.port)

        if (records.length > 0 || users.length > 0) {
          await zktecoService.syncToDatabase(records, users)
          results.push({
            deviceId: device.id,
            deviceName: device.name,
            deviceIp: device.ip,
            success: true,
            usersCount: users.length,
            recordsCount: records.length,
          })
        } else {
          results.push({
            deviceId: device.id,
            deviceName: device.name,
            deviceIp: device.ip,
            success: true,
            usersCount: 0,
            recordsCount: 0,
            message: "No new data",
          })
        }
      } catch (error: any) {
        console.error(`[v0] ❌ Failed to sync ${device.name}: ${error.message}`)
        results.push({
          deviceId: device.id,
          deviceName: device.name,
          deviceIp: device.ip,
          success: false,
          error: error.message,
        })
      }
    }

    for (const device of deviceConnectionChecks.filter((d) => !d.isOnline)) {
      results.push({
        deviceId: device.id,
        deviceName: device.name,
        deviceIp: device.ip,
        success: false,
        error: "Device is offline - connection timeout",
      })
    }

    console.log(`[v0] ✅ Multi-device sync completed`)
    return results
  },

  testConnection: async (deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      console.log(`[v0] 🔌 Testing connection to ${device.name} (${device.ip}:${device.port})...`)
      zkInstance = createZKInstance(device.ip, device.port)
      await zkInstance.createSocket()
      await zkInstance.disconnect()
      console.log(`[v0] ✅ Connection successful to ${device.name}`)
      return { success: true, message: `${device.name} is reachable` }
    } catch (error: any) {
      console.error(`[v0] ❌ Connection failed to ${device.name}: ${error.message}`)
      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }
      throw new Error(`Connection failed to ${device.name}: ${error.message}`)
    }
  },

  startRealTimeMonitoring: async (onNewLog: (log: any) => void, deviceIp?: string, devicePort?: number) => {
    let device = ZKTECO_DEVICES[0]
    if (deviceIp && devicePort) {
      device = { id: "custom", ip: deviceIp, port: devicePort, name: "Custom Device" }
    }

    let zkInstance: any = null
    try {
      zkInstance = createZKInstance(device.ip, device.port)

      console.log(`[v0] 🔌 Connecting for real-time monitoring on ${device.name}...`)
      await zkInstance.createSocket()
      console.log(`[v0] ✅ Connected - Starting real-time log monitoring on ${device.name}`)

      await zkInstance.getRealTimeLogs((log: any) => {
        console.log(`[v0] 🆕 New attendance log received from ${device.name}:`, log)

        const timestamp = log.attTime || log.recordTime

        if (!timestamp || isNaN(new Date(timestamp).getTime())) {
          console.error(`[v0] ⚠️ Invalid timestamp received from ${device.name}:`, log)
          return
        }

        const formatted = formatTimestamp(timestamp)

        const formattedLog = {
          userId: log.userId || log.uid,
          deviceUserId: log.deviceUserId || log.userId || log.uid,
          timestamp: formatted.timestamp,
          date: formatted.date,
          time: formatted.time,
          type:
            log.type !== undefined
              ? log.type === 0
                ? "check-in"
                : log.type === 1
                  ? "check-out"
                  : "unknown"
              : "check-in",
          state: log.state !== undefined ? log.state : 0,
          deviceId: device.id,
          deviceIp: device.ip,
          isRealtime: true,
        }

        onNewLog(formattedLog)
      })

      return zkInstance
    } catch (error: any) {
      console.error(`[v0] ❌ Error starting real-time monitoring on ${device.name}:`, error.message)
      if (zkInstance) {
        try {
          if (zkInstance.socket && zkInstance.socket.connected) {
            await zkInstance.disconnect()
          }
        } catch (e) {}
      }
      throw new Error(`Failed to start real-time monitoring on ${device.name}: ${error.message}`)
    }
  },

  stopRealTimeMonitoring: async (zkInstance: any) => {
    try {
      if (zkInstance) {
        await zkInstance.disconnect()
        console.log("[v0] 🔌 Real-time monitoring stopped")
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error stopping monitoring:", error.message)
    }
  },
}

const withTimeout = (promise: Promise<any>, timeoutMs: number) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("Device connection timeout")), timeoutMs)),
  ])
}
