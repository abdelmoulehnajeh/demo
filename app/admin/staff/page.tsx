"use client"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { Plus, Search, Trash2, Edit2, Loader2 } from "lucide-react"
import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { DepartmentManager } from "@/components/admin/department-manager"
import { UserDepartmentAssignment } from "@/components/admin/user-department-assignment"
import { EditUserModal } from "@/components/admin/edit-user-modal"
import { DeleteUserModal } from "@/components/admin/delete-user-modal"
import { toast } from "sonner"

interface Staff {
  id: number
  name: string
  email: string
  id_zkteco: string
  department: string | null
  role: string
}

export default function AdminStaffPage() {
  const { logout } = useAuth()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState("")
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState<string[]>([])
  const [departmentFilter, setDepartmentFilter] = useState<string>("")
  const [editingUser, setEditingUser] = useState<number | null>(null)
  const [deletingUser, setDeletingUser] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    fetchStaff()
    fetchDepartments()
  }, [])

  const fetchStaff = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/admin/staff/all")
      const data = await response.json()
      if (data.success) {
        setStaffList(data.staff)
      } else {
        toast.error("Failed to load staff")
      }
    } catch (error) {
      console.error("[v0] Error fetching staff:", error)
      toast.error("Error loading staff data")
    } finally {
      setLoading(false)
    }
  }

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

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const handleEditClick = (userId: number) => {
    setEditingUser(userId)
  }

  const handleDeleteClick = (user: Staff) => {
    setDeletingUser({ id: user.id, name: user.name })
  }

  const filteredStaff = staffList.filter(
    (staff) =>
      (staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        false) &&
      (!departmentFilter || staff.department === departmentFilter),
  )

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-8">
        <div className="space-y-2">
          <h1 className="text-5xl md:text-6xl font-black gradient-text">Staff Management</h1>
          <p className="text-muted-foreground/80 text-lg">Manage all hospital staff members and departments</p>
        </div>

        {/* Department Management Sections */}
        <div className="space-y-6">
          <div className="w-full">
            <DepartmentManager onDepartmentsChange={() => fetchDepartments()} />
          </div>
          <div className="w-full">
            <UserDepartmentAssignment onAssignmentComplete={() => fetchStaff()} />
          </div>
        </div>

        {/* Search and Add */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/50 pointer-events-none" />
            <Input
              placeholder="Search by name, email, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-12 bg-white/5 border-white/10 focus:border-primary/50 focus:bg-white/10 rounded-xl transition-all"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-4 h-12 rounded-xl bg-white/5 border border-white/10 focus:border-primary/50 text-foreground transition-all cursor-pointer"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <Button className="h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all">
            <Plus className="w-5 h-5 mr-2" />
            Add Staff
          </Button>
        </div>

        {/* Staff Table */}
        <div className="glass-effect-strong rounded-2xl p-8">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Hospital Staff</h2>
              <p className="text-sm text-muted-foreground/70">
                Total: {filteredStaff.length} of {staffList.length} staff members
              </p>
            </div>
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Name</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Email</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">ID Zkteco</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Department</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Role</th>
                      <th className="text-left py-4 px-4 font-bold text-foreground/90">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-muted-foreground">
                          No staff members found
                        </td>
                      </tr>
                    ) : (
                      filteredStaff.map((staff) => (
                        <tr
                          key={staff.id}
                          className="border-b border-white/5 hover:bg-white/5 transition-colors duration-200"
                        >
                          <td className="py-4 px-4 font-semibold text-foreground">{staff.name}</td>
                          <td className="py-4 px-4 text-muted-foreground/80">{staff.email}</td>
                          <td className="py-4 px-4 font-mono text-xs text-muted-foreground/70">{staff.id_zkteco}</td>
                          <td className="py-4 px-4">
                            <span className="inline-block px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-medium">
                              {staff.department || "Unassigned"}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-muted-foreground/80">{staff.role}</td>
                          <td className="py-4 px-4">
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="hover:bg-white/10 hover:text-primary transition-colors"
                                onClick={() => handleEditClick(staff.id)}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="hover:bg-destructive/20 hover:text-destructive transition-colors"
                                onClick={() => handleDeleteClick(staff)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {editingUser && (
          <EditUserModal
            userId={editingUser}
            isOpen={!!editingUser}
            onClose={() => setEditingUser(null)}
            onSuccess={fetchStaff}
            departments={departments}
          />
        )}

        {deletingUser && (
          <DeleteUserModal
            userId={deletingUser.id}
            userName={deletingUser.name}
            isOpen={!!deletingUser}
            onClose={() => setDeletingUser(null)}
            onSuccess={fetchStaff}
          />
        )}

        <div className="flex justify-center pt-4">
          <Link href="/admin/dashboard">
            <Button
              variant="outline"
              size="lg"
              className="bg-transparent hover:bg-muted/50 border-border/50 transition-all"
            >
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </ProtectedRoute>
  )
}
