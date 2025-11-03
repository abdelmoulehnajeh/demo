"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

interface Staff {
  id: number
  name: string
  email: string
  department: string | null
}

interface UserAssignmentProps {
  onAssignmentComplete?: () => void
}

export function UserDepartmentAssignment({ onAssignmentComplete }: UserAssignmentProps) {
  const [departments, setDepartments] = useState<string[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [selectedDepartment, setSelectedDepartment] = useState<string>("")
  const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  const [departmentStaff, setDepartmentStaff] = useState<Staff[]>([])

  useEffect(() => {
    fetchDepartments()
    fetchAllStaff()
  }, [])

  const fetchDepartments = async () => {
    try {
      const response = await fetch("/api/admin/departments")
      const data = await response.json()
      if (data.success) {
        setDepartments(data.departments)
      }
    } catch (error) {
      console.error("[v0] Error fetching departments:", error)
    }
  }

  const fetchAllStaff = async () => {
    try {
      const response = await fetch("/api/admin/staff/all")
      const data = await response.json()
      if (data.success) {
        setStaff(data.staff)
      }
    } catch (error) {
      console.error("[v0] Error fetching staff:", error)
      toast.error("Failed to fetch staff")
    }
  }

  const handleDepartmentChange = (dept: string) => {
    setSelectedDepartment(dept)
    setSelectedUsers(new Set())
    // This allows reassigning users from other departments
    setDepartmentStaff(staff)
  }

  const handleUserSelect = (userId: number) => {
    const newSelected = new Set(selectedUsers)
    if (newSelected.has(userId)) {
      newSelected.delete(userId)
    } else {
      newSelected.add(userId)
    }
    setSelectedUsers(newSelected)
  }

  const handleSelectAll = () => {
    if (selectedUsers.size === departmentStaff.length) {
      setSelectedUsers(new Set())
    } else {
      const allIds = new Set(departmentStaff.map((s) => s.id))
      setSelectedUsers(allIds)
    }
  }

  const handleAssignUsers = async () => {
    if (!selectedDepartment) {
      toast.error("Please select a department")
      return
    }

    if (selectedUsers.size === 0) {
      toast.error("Please select at least one user")
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/admin/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userIds: Array.from(selectedUsers),
          department: selectedDepartment,
        }),
      })

      const data = await response.json()
      if (data.success) {
        toast.success(`${data.updated} users assigned to ${selectedDepartment}`)
        setSelectedUsers(new Set())
        fetchAllStaff()
        onAssignmentComplete?.()
      }
    } catch (error) {
      console.error("[v0] Error assigning users:", error)
      toast.error("Failed to assign users to department")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="glass-effect-strong rounded-2xl p-6 border-white/10">
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-foreground mb-2">Assign Users to Department</h3>
          <p className="text-sm text-muted-foreground">Select a department and assign multiple users</p>
        </div>

        <div className="space-y-3">
          <Select value={selectedDepartment} onValueChange={handleDepartmentChange}>
            <SelectTrigger className="bg-white/5 border-white/10 focus:border-primary/50">
              <SelectValue placeholder="Select a department..." />
            </SelectTrigger>
            <SelectContent>
              {departments.map((dept) => (
                <SelectItem key={dept} value={dept}>
                  {dept}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedDepartment && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Select Users</label>
                <button
                  onClick={handleSelectAll}
                  className="text-xs text-primary hover:underline"
                  disabled={loading || departmentStaff.length === 0}
                >
                  {selectedUsers.size === departmentStaff.length ? "Deselect All" : "Select All"}
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2 p-3 rounded-lg bg-white/5 border border-white/10">
                {departmentStaff.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No users in database yet</p>
                )}
                {departmentStaff.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-3 p-2 rounded hover:bg-white/10 transition-colors"
                  >
                    <Checkbox
                      id={`user-${user.id}`}
                      checked={selectedUsers.has(user.id)}
                      onCheckedChange={() => handleUserSelect(user.id)}
                      disabled={loading}
                      className="border-white/20"
                    />
                    <label
                      htmlFor={`user-${user.id}`}
                      className="flex-1 cursor-pointer text-sm text-foreground hover:text-foreground/80"
                    >
                      <div className="font-medium">{user.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {user.email}
                        {user.department && <span className="ml-2">({user.department})</span>}
                      </div>
                    </label>
                  </div>
                ))}
              </div>

              {departmentStaff.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {selectedUsers.size} of {departmentStaff.length} selected
                </p>
              )}

              <Button
                onClick={handleAssignUsers}
                disabled={loading || selectedUsers.size === 0}
                className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Assign Users to {selectedDepartment}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
