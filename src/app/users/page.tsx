'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, type AuthUser } from '@/lib/auth'

type UserItem = {
  id: string
  full_name: string
  email: string | null
  role: string
  password: string | null
  created_at: string
}

export default function UsersPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [checked, setChecked] = useState(false)

  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('student')
  const [password, setPassword] = useState('123456')
  const [editingId, setEditingId] = useState<string | null>(null)

  async function loadUsers() {
    setLoading(true)
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setUsers(data)
    setLoading(false)
  }

  useEffect(() => {
    setCurrentUser(getCurrentUser())
    setChecked(true)
    loadUsers()
  }, [])

  if (checked && currentUser?.role !== 'admin') {
    return (
      <main className="min-h-screen p-8 bg-gray-50 text-center">
        <h1 className="text-xl font-bold text-red-600 mb-4">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mb-4">Chỉ Quản trị viên (Admin) mới được quản lý người dùng.</p>
        <a href="/" className="text-blue-600 underline">← Về trang chủ</a>
      </main>
    )
  }

  function resetForm() {
    setEditingId(null)
    setFullName('')
    setEmail('')
    setRole('student')
    setPassword('123456')
  }

  function startEdit(u: UserItem) {
    setEditingId(u.id)
    setFullName(u.full_name)
    setEmail(u.email || '')
    setRole(u.role)
    setPassword(u.password || '123456')
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) {
      alert('Vui lòng nhập họ tên!')
      return
    }

    const payload = {
      full_name: fullName.trim(),
      email: email.trim() || null,
      role,
      password: password.trim() || '123456',
    }

    if (editingId) {
      const { error } = await supabase
        .from('users')
        .update(payload)
        .eq('id', editingId)
      if (error) alert('Lỗi sửa: ' + error.message)
    } else {
      const { error } = await supabase.from('users').insert(payload)
      if (error) alert('Lỗi thêm: ' + error.message)
    }

    resetForm()
    loadUsers()
  }

  async function handleDelete(id: string) {
    if (!confirm('Xóa người dùng này?')) return
    await supabase.from('users').delete().eq('id', id)
    loadUsers()
  }

  return (
    <main className="min-h-screen p-6 bg-gray-50 max-w-3xl mx-auto">
      <div className="flex justify-between mb-6">
        <a href="/" className="text-blue-600 underline">← Trang chủ</a>
        <a href="/admin" className="text-blue-600 underline">Quản trị câu hỏi →</a>
      </div>

      <h1 className="text-2xl font-bold mb-4 text-blue-600">Quản lý người dùng</h1>

      <form onSubmit={handleSave} className="bg-white p-4 rounded shadow mb-6 space-y-3">
        <h2 className="font-semibold">
          {editingId ? 'Sửa người dùng' : 'Thêm người dùng mới'}
        </h2>
        <input
          type="text"
          className="border p-2 rounded w-full"
          placeholder="Họ và tên"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <input
          type="email"
          className="border p-2 rounded w-full"
          placeholder="Email (dùng để đăng nhập, không bắt buộc)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="text"
          className="border p-2 rounded w-full"
          placeholder="Mật khẩu (mặc định 123456)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <select
          className="border p-2 rounded w-full"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="student">Học sinh</option>
          <option value="teacher">Giáo viên</option>
          <option value="admin">Quản trị viên (Admin)</option>
        </select>

        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
            {editingId ? 'Cập nhật' : 'Thêm'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="bg-gray-300 px-4 py-2 rounded">
              Hủy
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p>Đang tải...</p>
      ) : users.length === 0 ? (
        <p className="text-gray-500">Chưa có người dùng nào.</p>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="bg-white p-3 rounded shadow flex justify-between items-center">
              <div>
                <p className="font-semibold">{u.full_name}</p>
                <p className="text-sm text-gray-500">
                  {u.email || 'Không có email'} — Vai trò: {u.role} — Mật khẩu: {u.password || '123456'}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startEdit(u)} className="bg-yellow-500 text-white px-3 py-1 rounded text-sm">
                  Sửa
                </button>
                <button onClick={() => handleDelete(u.id)} className="bg-red-600 text-white px-3 py-1 rounded text-sm">
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}