// <NEW FILE> Utility service for triggering attendance sync
export async function triggerAutoSync() {
  try {
    console.log("[v0] 🔄 Triggering auto-sync...")

    const response = await fetch("/api/zkteco/auto-sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (!data.success) {
      console.error("[v0] Auto-sync failed:", data.error)
      return {
        success: false,
        error: data.error,
      }
    }

    console.log("[v0] ✅ Auto-sync completed:", data.summary)
    return {
      success: true,
      summary: data.summary,
      devices: data.devices,
    }
  } catch (error) {
    console.error("[v0] Auto-sync error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
