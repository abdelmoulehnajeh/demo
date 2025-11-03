"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { AlertTriangle, X } from "lucide-react"

interface DeleteUserModalProps {
  userId: number
  userName: string
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function DeleteUserModal({ userId, userName, isOpen, onClose, onSuccess }: DeleteUserModalProps) {
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/staff/${userId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (data.success) {
        toast.success("User deleted successfully")
        onSuccess()
        onClose()
      } else {
        toast.error(data.error || "Failed to delete user")
      }
    } catch (error) {
      console.error("[v0] Error deleting user:", error)
      toast.error("Error deleting user")
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background rounded-xl border border-white/10 p-8 max-w-md w-full mx-4 space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-destructive/20">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <h2 className="text-2xl font-bold">Delete User</h2>
          </div>
          <button onClick={onClose} className="hover:opacity-50 transition-opacity">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-muted-foreground">
            Are you sure you want to delete <span className="font-semibold text-foreground">{userName}</span>? This
            action cannot be undone and will remove all associated attendance records.
          </p>

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
              Cancel
            </Button>
            <Button onClick={handleDelete} disabled={loading} className="flex-1 bg-destructive hover:bg-destructive/90">
              {loading ? "Deleting..." : "Delete User"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
