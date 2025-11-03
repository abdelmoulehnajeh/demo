"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Clock, LogOut, Coffee, Utensils, CheckCircle2, AlertCircle } from "lucide-react"

interface TimeClockProps {
  userId: string
  userName: string
}

interface ClockSession {
  clockInTime: string
  breakActive: boolean
  breakType: "break" | "lunch" | null
  breakStartTime: string | null
  totalBreakTime: number
  totalLunchTime: number
}

export function TimeClock({ userId, userName }: TimeClockProps) {
  const [currentTime, setCurrentTime] = useState<string>("")
  const [session, setSession] = useState<ClockSession>({
    clockInTime: "",
    breakActive: false,
    breakType: null,
    breakStartTime: null,
    totalBreakTime: 0,
    totalLunchTime: 0,
  })
  const [elapsedTime, setElapsedTime] = useState<string>("00:00:00")
  const [successMessage, setSuccessMessage] = useState<string>("")

  // Update current time
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString("en-US", { hour12: true }))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Calculate elapsed time
  useEffect(() => {
    if (!session.clockInTime) return

    const interval = setInterval(() => {
      const clockIn = new Date(session.clockInTime)
      const now = new Date()
      let diff = Math.floor((now.getTime() - clockIn.getTime()) / 1000)

      // Subtract break time
      const totalBreakSeconds = (session.totalBreakTime + session.totalLunchTime) * 60
      diff = Math.max(0, diff - totalBreakSeconds)

      const hours = Math.floor(diff / 3600)
      const minutes = Math.floor((diff % 3600) / 60)
      const seconds = diff % 60

      setElapsedTime(
        `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
      )
    }, 1000)

    return () => clearInterval(interval)
  }, [session.clockInTime, session.totalBreakTime, session.totalLunchTime])

  const handleClockIn = async () => {
    const now = new Date().toISOString()
    setSession({
      ...session,
      clockInTime: now,
    })
    setSuccessMessage("Successfully clocked in!")
    setTimeout(() => setSuccessMessage(""), 3000)
  }

  const handleClockOut = async () => {
    setSession({
      clockInTime: "",
      breakActive: false,
      breakType: null,
      breakStartTime: null,
      totalBreakTime: 0,
      totalLunchTime: 0,
    })
    setElapsedTime("00:00:00")
    setSuccessMessage("Successfully clocked out!")
    setTimeout(() => setSuccessMessage(""), 3000)
  }

  const handleBreakStart = (type: "break" | "lunch") => {
    setSession({
      ...session,
      breakActive: true,
      breakType: type,
      breakStartTime: new Date().toISOString(),
    })
    setSuccessMessage(`${type === "lunch" ? "Lunch" : "Break"} started!`)
    setTimeout(() => setSuccessMessage(""), 3000)
  }

  const handleBreakEnd = () => {
    if (!session.breakStartTime) return

    const breakStart = new Date(session.breakStartTime)
    const breakEnd = new Date()
    const breakDuration = Math.floor((breakEnd.getTime() - breakStart.getTime()) / 60000)

    const newSession = { ...session }
    if (session.breakType === "lunch") {
      newSession.totalLunchTime += breakDuration
    } else {
      newSession.totalBreakTime += breakDuration
    }
    newSession.breakActive = false
    newSession.breakType = null
    newSession.breakStartTime = null

    setSession(newSession)
    setSuccessMessage(`${session.breakType === "lunch" ? "Lunch" : "Break"} ended!`)
    setTimeout(() => setSuccessMessage(""), 3000)
  }

  const isClockedIn = !!session.clockInTime

  return (
    <div className="w-full max-w-3xl mx-auto glass-effect-strong rounded-3xl p-10 space-y-8 border-2 border-primary/20">
      <div className="text-center space-y-3 pb-6 border-b border-white/10">
        <h2 className="text-4xl font-bold gradient-text">Time Clock</h2>
        <p className="text-muted-foreground/80">
          Welcome, <span className="font-semibold text-foreground">{userName}</span>
        </p>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center gap-3 p-4 bg-primary/15 border border-primary/40 rounded-xl animate-in fade-in backdrop-blur-sm">
          <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
          <p className="text-sm font-semibold text-primary">{successMessage}</p>
        </div>
      )}

      <div className="text-center space-y-3">
        <div className="text-7xl font-black text-primary font-mono tracking-tight">{currentTime}</div>
        <p className="text-muted-foreground/70 text-sm uppercase tracking-widest font-semibold">Current Time</p>
      </div>

      <div className="bg-gradient-to-br from-white/5 to-white/[0.02] p-10 rounded-2xl border border-white/10 text-center space-y-6">
        {isClockedIn ? (
          <div className="space-y-6">
            <div className="flex items-center justify-center gap-3">
              <div className="w-3 h-3 bg-primary rounded-full animate-pulse shadow-lg shadow-primary/50" />
              <p className="text-sm text-muted-foreground/80 font-bold uppercase tracking-widest">CLOCKED IN</p>
            </div>
            <p className="text-6xl font-black text-primary font-mono">{elapsedTime}</p>
            <p className="text-sm text-muted-foreground/70">Work Time (excluding breaks)</p>

            {/* Break/Lunch Status */}
            {session.breakActive && (
              <div className="mt-4 p-4 bg-accent/15 border border-accent/40 rounded-xl backdrop-blur-sm">
                <p className="text-sm font-bold text-accent uppercase tracking-wide">
                  On {session.breakType === "lunch" ? "Lunch Break" : "Break"}
                </p>
              </div>
            )}

            {/* Break Summary */}
            <div className="grid grid-cols-2 gap-4 mt-6 text-sm">
              <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                <p className="text-muted-foreground/70 text-xs uppercase tracking-wide mb-2">Break Time</p>
                <p className="font-bold text-lg text-foreground">{session.totalBreakTime}m</p>
              </div>
              <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                <p className="text-muted-foreground/70 text-xs uppercase tracking-wide mb-2">Lunch Time</p>
                <p className="font-bold text-lg text-foreground">{session.totalLunchTime}m</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3">
              <AlertCircle className="w-5 h-5 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground/70 font-bold uppercase tracking-widest">NOT CLOCKED IN</p>
            </div>
            <p className="text-6xl font-black text-muted-foreground/40 font-mono">--:--:--</p>
          </div>
        )}
      </div>

      <div className="space-y-4 pt-4">
        {!isClockedIn ? (
          <Button
            onClick={handleClockIn}
            className="w-full h-16 text-lg bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-bold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all duration-300"
          >
            <Clock className="w-6 h-6 mr-3" />
            Clock In
          </Button>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              {!session.breakActive ? (
                <>
                  <Button
                    onClick={() => handleBreakStart("break")}
                    className="h-14 text-base font-semibold bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/30 rounded-xl transition-all"
                  >
                    <Coffee className="w-5 h-5 mr-2" />
                    Break
                  </Button>
                  <Button
                    onClick={() => handleBreakStart("lunch")}
                    className="h-14 text-base font-semibold bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/30 rounded-xl transition-all"
                  >
                    <Utensils className="w-5 h-5 mr-2" />
                    Lunch
                  </Button>
                </>
              ) : (
                <Button
                  onClick={handleBreakEnd}
                  className="col-span-2 h-14 text-base bg-gradient-to-r from-accent to-accent/80 hover:from-accent/90 hover:to-accent/70 text-white font-bold rounded-xl shadow-lg shadow-accent/30 hover:shadow-xl hover:shadow-accent/40 transition-all"
                >
                  End {session.breakType === "lunch" ? "Lunch" : "Break"}
                </Button>
              )}
            </div>

            <Button
              onClick={handleClockOut}
              className="w-full h-14 text-base bg-destructive hover:bg-destructive/90 text-white font-bold rounded-xl shadow-lg shadow-destructive/30 hover:shadow-xl hover:shadow-destructive/40 transition-all"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Clock Out
            </Button>
          </>
        )}
      </div>

      <div className="text-center text-xs text-muted-foreground/50 border-t border-white/10 pt-6 font-mono">
        <p>Station: Main Entrance • Device ID: POINTEUSE-001</p>
      </div>
    </div>
  )
}
