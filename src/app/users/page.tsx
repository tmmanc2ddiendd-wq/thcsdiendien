'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type UserItem = {
  id: string
  full_name: string
  email: string | null
  role: string
  created_at: string
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('student')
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
    loadUsers()
  }, [])

  function resetForm() {
    setEditingId(null)
    setFullName('')
    setEmail('')
    setRole('student')
  }

  function startEdit(u: UserItem) {
    setEditingId(u.id)
    setFullName(u.full_name)
    setEmail(u.email || '')
    setRole(u.role)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) {
      alert('Vui lòng nhập họ tên!')
      return
    }

    if (editingId) {
      const { error } = await supabase
        .from('users')
        .update({ full_name: fullName.trim(), email: email.trim() || null, role })
        .eq('id', editingId)
      if (error) alert('Lỗi sửa: ' + error.message)
    } else {
      const { error } = await supabase.from('users').insert({
        full_name: fullName.trim(),
        email: email.trim() || null,
        role,
      })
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
        <h2 className="font-semibold">{editingId ? 'Sửa người dùng' : 'Thêm người dùng mới'}</h2>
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
          placeholder="Email (không bắt buộc)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <select
          className="border p-2 rounded w-full"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="student">Học sinh</option>
          <option value="teacher">Giáo viên</option>
          <option value="admin">Quản trị viên</option>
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
                <p className="text-sm text-gray-500">{u.email || 'Không có email'} - {u.role}</p>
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