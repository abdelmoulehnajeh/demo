"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { X } from "lucide-react"

interface EditUserModalProps {
  userId: number
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  departments: string[]
}

interface UserData {
  id: number
  name: string
  email: string
  id_zkteco: string
  department: string | null
  role: string
}

export function EditUserModal({ userId, isOpen, onClose, onSuccess, departments }: EditUserModalProps) {
  const [loading, setLoading] = useState(false)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [formData, setFormData] = useState({ name: "", email: "", department: "", role: "" })

  useEffect(() => {
    if (isOpen && userId) {
      fetchUser()
    }
  }, [isOpen, userId])

  const fetchUser = async () => {
    try {
      const response = await fetch(`/api/admin/staff/${userId}`)
      const data = await response.json()

      if (data.success) {
        setUserData({
          id: data.id,
          name: data.name,
          email: data.email,
          id_zkteco: data.id_zkteco,
          department: data.department || null,
          role: data.role,
        })
        setFormData({
          name: data.name,
          email: data.email,
          department: data.department || "",
          role: data.role,
        })
      } else {
        toast.error(data.error || "Failed to load user details")
      }
    } catch (error) {
      console.error("[v0] Error fetching user:", error)
      toast.error("Failed to load user details")
    }
  }

  const handleSave = async () => {
    if (!formData.name || !formData.email) {
      toast.error("Name and email are required")
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/admin/staff/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (data.success) {
        toast.success("User updated successfully")
        onSuccess()
        onClose()
      } else {
        toast.error(data.error || "Failed to update user")
      }
    } catch (error) {
      console.error("[v0] Error updating user:", error)
      toast.error("Error updating user")
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background rounded-xl border border-white/10 p-8 max-w-md w-full mx-4 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Edit User</h2>
          <button onClick={onClose} className="hover:opacity-50 transition-opacity">
            <X className="w-5 h-5" />
          </button>
        </div>

        {userData ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Full name"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Email address"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-primary/50 transition-colors"
              >
                <option value="">Select department</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Role</label>
              <Input
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="User role"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={loading} className="flex-1 bg-primary hover:bg-primary/90">
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-4">Loading user data...</div>
        )}
      </div>
    </div>
  )
}
