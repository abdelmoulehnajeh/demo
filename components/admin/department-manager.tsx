"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Trash2, Plus } from "lucide-react"
import { toast } from "sonner"

interface DepartmentManagerProps {
  onDepartmentsChange?: () => void
}

export function DepartmentManager({ onDepartmentsChange }: DepartmentManagerProps) {
  const [departments, setDepartments] = useState<string[]>([])
  const [newDepartment, setNewDepartment] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchDepartments()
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
      toast.error("Failed to fetch departments")
    }
  }

  const handleAddDepartment = async () => {
    if (!newDepartment.trim()) {
      toast.error("Department name cannot be empty")
      return
    }

    if (departments.includes(newDepartment)) {
      toast.error("Department already exists")
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/admin/departments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newDepartment }),
      })

      const data = await response.json()
      if (data.success) {
        setDepartments([...departments, newDepartment].sort())
        setNewDepartment("")
        toast.success(`Department "${newDepartment}" created`)
        setTimeout(() => window.location.reload(), 500)
      }
    } catch (error) {
      console.error("[v0] Error adding department:", error)
      toast.error("Failed to add department")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteDepartment = async (department: string) => {
    if (!confirm(`Are you sure you want to delete "${department}" department? Users will be unassigned.`)) {
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/admin/departments?department=${encodeURIComponent(department)}`, {
        method: "DELETE",
      })

      const data = await response.json()
      if (data.success) {
        setDepartments(departments.filter((d) => d !== department))
        toast.success(data.message)
        setTimeout(() => window.location.reload(), 500)
      }
    } catch (error) {
      console.error("[v0] Error deleting department:", error)
      toast.error("Failed to delete department")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="glass-effect-strong rounded-2xl p-6 border-white/10">
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-foreground mb-2">Department Management</h3>
          <p className="text-sm text-muted-foreground">Create and manage departments</p>
        </div>

        <div className="flex gap-2">
          <Input
            placeholder="Enter new department name..."
            value={newDepartment}
            onChange={(e) => setNewDepartment(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleAddDepartment()}
            className="bg-white/5 border-white/10 focus:border-primary/50"
          />
          <Button
            onClick={handleAddDepartment}
            disabled={loading}
            className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add
          </Button>
        </div>

        <div className="space-y-2">
          {departments.map((dept) => (
            <div
              key={dept}
              className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <span className="font-medium text-foreground">{dept}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteDepartment(dept)}
                disabled={loading}
                className="hover:bg-destructive/20 hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {departments.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No departments yet. Create your first one!</p>
          )}
        </div>
      </div>
    </Card>
  )
}
