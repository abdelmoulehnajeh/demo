export const typeDefs = `
  type User {
    id: ID!
    email: String!
    name: String!
    role: String!
    department: String
    createdAt: String!
  }

  type TimeLog {
    id: ID!
    userId: ID!
    user: User!
    clockIn: String!
    clockOut: String
    breakDurationMinutes: Int!
    lunchDurationMinutes: Int!
    notes: String
    breaks: [Break!]!
    totalWorkMinutes: Int!
    createdAt: String!
  }

  type Break {
    id: ID!
    timeLogId: ID!
    breakStart: String!
    breakEnd: String
    breakType: String!
    createdAt: String!
  }

  type Pointeuse {
    id: ID!
    stationName: String!
    location: String!
    isActive: Boolean!
    createdAt: String!
  }

  type DailyStats {
    date: String!
    totalWorkMinutes: Int!
    breakMinutes: Int!
    lunchMinutes: Int!
    clockIn: String!
    clockOut: String
  }

  type Query {
    user(id: ID!): User
    users(role: String): [User!]!
    timeLogs(userId: ID, startDate: String, endDate: String): [TimeLog!]!
    timeLog(id: ID!): TimeLog
    pointeuses: [Pointeuse!]!
    userDailyStats(userId: ID!, date: String!): DailyStats
    userWeeklyStats(userId: ID!, startDate: String!): [DailyStats!]!
  }

  type Mutation {
    createUser(email: String!, name: String!, role: String!, department: String): User!
    clockIn(userId: ID!, pointeuseId: ID!): TimeLog!
    clockOut(timeLogId: ID!): TimeLog!
    startBreak(timeLogId: ID!, breakType: String!): Break!
    endBreak(breakId: ID!): Break!
    updateUser(id: ID!, name: String, department: String): User!
  }
`
