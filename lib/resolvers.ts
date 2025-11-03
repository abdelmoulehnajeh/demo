import { sql } from "./db"

export const resolvers = {
  Query: {
    user: async (_: any, { id }: { id: string }) => {
      const result = await sql("SELECT * FROM users WHERE id = $1", [id])
      return result[0]
    },

    users: async (_: any, { role }: { role?: string }) => {
      if (role) {
        return await sql("SELECT * FROM users WHERE role = $1 ORDER BY name", [role])
      }
      return await sql("SELECT * FROM users ORDER BY name")
    },

    timeLogs: async (
      _: any,
      { userId, startDate, endDate }: { userId?: string; startDate?: string; endDate?: string },
    ) => {
      let query = "SELECT * FROM time_logs WHERE 1=1"
      const params: any[] = []

      if (userId) {
        query += ` AND user_id = $${params.length + 1}`
        params.push(userId)
      }

      if (startDate) {
        query += ` AND clock_in >= $${params.length + 1}`
        params.push(startDate)
      }

      if (endDate) {
        query += ` AND clock_in <= $${params.length + 1}`
        params.push(endDate)
      }

      query += " ORDER BY clock_in DESC"
      return await sql(query, params)
    },

    timeLog: async (_: any, { id }: { id: string }) => {
      const result = await sql("SELECT * FROM time_logs WHERE id = $1", [id])
      return result[0]
    },

    pointeuses: async () => {
      return await sql("SELECT * FROM pointeuses WHERE is_active = true ORDER BY station_name")
    },

    userDailyStats: async (_: any, { userId, date }: { userId: string; date: string }) => {
      const result = await sql(
        `SELECT 
          DATE(clock_in) as date,
          SUM(EXTRACT(EPOCH FROM (COALESCE(clock_out, NOW()) - clock_in)) / 60)::int as total_work_minutes,
          SUM(break_duration_minutes) as break_minutes,
          SUM(lunch_duration_minutes) as lunch_minutes,
          MIN(clock_in) as clock_in,
          MAX(clock_out) as clock_out
        FROM time_logs
        WHERE user_id = $1 AND DATE(clock_in) = $2
        GROUP BY DATE(clock_in)`,
        [userId, date],
      )
      return result[0]
    },

    userWeeklyStats: async (_: any, { userId, startDate }: { userId: string; startDate: string }) => {
      return await sql(
        `SELECT 
          DATE(clock_in) as date,
          SUM(EXTRACT(EPOCH FROM (COALESCE(clock_out, NOW()) - clock_in)) / 60)::int as total_work_minutes,
          SUM(break_duration_minutes) as break_minutes,
          SUM(lunch_duration_minutes) as lunch_minutes,
          MIN(clock_in) as clock_in,
          MAX(clock_out) as clock_out
        FROM time_logs
        WHERE user_id = $1 AND DATE(clock_in) >= $2 AND DATE(clock_in) < DATE($2::date + interval '7 days')
        GROUP BY DATE(clock_in)
        ORDER BY date DESC`,
        [userId, startDate],
      )
    },
  },

  Mutation: {
    createUser: async (
      _: any,
      { email, name, role, department }: { email: string; name: string; role: string; department?: string },
    ) => {
      const result = await sql(
        "INSERT INTO users (email, name, role, department) VALUES ($1, $2, $3, $4) RETURNING *",
        [email, name, role, department],
      )
      return result[0]
    },

    clockIn: async (_: any, { userId, pointeuseId }: { userId: string; pointeuseId: string }) => {
      const result = await sql("INSERT INTO time_logs (user_id) VALUES ($1) RETURNING *", [userId])
      return result[0]
    },

    clockOut: async (_: any, { timeLogId }: { timeLogId: string }) => {
      const result = await sql("UPDATE time_logs SET clock_out = NOW() WHERE id = $1 RETURNING *", [timeLogId])
      return result[0]
    },

    startBreak: async (_: any, { timeLogId, breakType }: { timeLogId: string; breakType: string }) => {
      const result = await sql(
        "INSERT INTO breaks (time_log_id, break_start, break_type) VALUES ($1, NOW(), $2) RETURNING *",
        [timeLogId, breakType],
      )
      return result[0]
    },

    endBreak: async (_: any, { breakId }: { breakId: string }) => {
      const result = await sql("UPDATE breaks SET break_end = NOW() WHERE id = $1 RETURNING *", [breakId])
      return result[0]
    },

    updateUser: async (_: any, { id, name, department }: { id: string; name?: string; department?: string }) => {
      let query = "UPDATE users SET "
      const params: any[] = []
      const updates: string[] = []

      if (name) {
        updates.push(`name = $${params.length + 1}`)
        params.push(name)
      }

      if (department) {
        updates.push(`department = $${params.length + 1}`)
        params.push(department)
      }

      query += updates.join(", ") + ` WHERE id = $${params.length + 1} RETURNING *`
      params.push(id)

      const result = await sql(query, params)
      return result[0]
    },
  },

  TimeLog: {
    user: async (parent: any) => {
      const result = await sql("SELECT * FROM users WHERE id = $1", [parent.user_id])
      return result[0]
    },

    breaks: async (parent: any) => {
      return await sql("SELECT * FROM breaks WHERE time_log_id = $1 ORDER BY break_start", [parent.id])
    },

    totalWorkMinutes: async (parent: any) => {
      if (!parent.clock_out) return 0
      const breakTime = (parent.break_duration_minutes || 0) + (parent.lunch_duration_minutes || 0)
      const totalMinutes = Math.floor(
        (new Date(parent.clock_out).getTime() - new Date(parent.clock_in).getTime()) / 60000,
      )
      return Math.max(0, totalMinutes - breakTime)
    },
  },
}
