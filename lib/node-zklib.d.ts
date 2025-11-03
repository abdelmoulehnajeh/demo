// ============================================
// BETTER APPROACH: Store logs in database
// ============================================

// lib/node-zklib.d.ts (keep this file as is)
declare module 'node-zklib' {
  export default class ZKLib {
    constructor(ip: string, port: number, timeout: number, inport: number)
    createSocket(): Promise<boolean>
    disconnect(): Promise<boolean>
    getUsers(): Promise<{ data: any[] }>
    getAttendances(callbackInProcess?: (progress: any) => void): Promise<{ data: any[] }>
    getInfo(): Promise<any>
    getRealTimeLogs(callback: (log: any) => void): Promise<boolean>
    clearAttendanceLog(): Promise<boolean>
  }
}
