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
  class_name: string | null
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
  const [className, setClassName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filterClass, setFilterClass] = useState('ALL')

  async function loadUsers() {
    setLoading(true)
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('class_name', { ascending: true })
      .order('full_name', { ascending: true })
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
        <p className="mb-4">
          Chỉ Quản trị viên (Admin) mới được quản lý người dùng.
        </p>
        <a href="/" className="text-blue-600 underline">
          ← Về trang chủ
        </a>
      </main>
    )
  }

  function resetForm() {
    setEditingId(null)
    setFullName('')
    setEmail('')
    setRole('student')
    setPassword('123456')
    setClassName('')
  }

  function startEdit(u: UserItem) {
    setEditingId(u.id)
    setFullName(u.full_name)
    setEmail(u.email || '')
    setRole(u.role)
    setPassword(u.password || '123456')
    setClassName(u.class_name || '')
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
      class_name: className.trim() || null,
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

  const classList = Array.from(
    new Set(
      users
        .map((u) => u.class_name?.trim())
        .filter((c): c is string => Boolean(c))
    )
  ).sort()

  const filteredUsers =
    filterClass === 'ALL'
      ? users
      : filterClass === '__EMPTY__'
      ? users.filter((u) => !u.class_name?.trim())
      : users.filter((u) => u.class_name?.trim() === filterClass)

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-purple-700 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <a href="/" className="font-bold text-sm sm:text-base hover:underline">
            ← Trang chủ
          </a>
          <span className="font-extrabold text-sm sm:text-base truncate">
            Hệ thống kiểm tra Online_BLSoft
          </span>
          <a href="/assignments" className="text-xs sm:text-sm underline">
            Phân công
          </a>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-xl sm:text-2xl font-extrabold text-purple-700 mb-4">
          Quản lý người dùng
        </h1>

        <form
          onSubmit={handleSave}
          className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-slate-200 mb-6 space-y-3"
        >
          <h2 className="font-bold text-lg">
            {editingId ? 'Sửa người dùng' : 'Thêm người dùng mới'}
          </h2>
          <input
            type="text"
            className="border border-slate-300 p-3 rounded-lg w-full text-base"
            placeholder="Họ và tên"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <input
            type="email"
            className="border border-slate-300 p-3 rounded-lg w-full text-base"
            placeholder="Email (dùng để đăng nhập, không bắt buộc)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="text"
            className="border border-slate-300 p-3 rounded-lg w-full text-base"
            placeholder="Mật khẩu (mặc định 123456)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <select
            className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="student">Học sinh</option>
            <option value="teacher">Giáo viên</option>
            <option value="admin">Quản trị viên (Admin)</option>
          </select>

          <div>
            <label className="block text-sm font-semibold mb-1 text-slate-700">
              Nhóm / Lớp (dành cho Học sinh, ví dụ: 10A1, 12A3):
            </label>
            <input
              type="text"
              className="border border-slate-300 p-3 rounded-lg w-full text-base"
              placeholder="Ví dụ: 10A1"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              list="class-suggestions"
            />
            <datalist id="class-suggestions">
              {classList.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="submit"
              className="bg-purple-600 text-white px-5 py-3 rounded-xl font-bold text-base"
            >
              {editingId ? 'Cập nhật' : 'Thêm'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-slate-200 px-5 py-3 rounded-xl font-semibold"
              >
                Hủy
              </button>
            )}
          </div>
        </form>

        {/* BỘ LỌC THEO LỚP */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
          <h2 className="text-lg font-bold">
            Danh sách người dùng ({filteredUsers.length})
          </h2>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium shrink-0">Lọc theo lớp:</label>
            <select
              className="border border-slate-300 p-2 rounded-lg text-sm bg-white flex-1 sm:flex-none"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="ALL">Tất cả</option>
              {classList.map((c) => (
                <option key={c} value={c}>
                  Lớp {c}
                </option>
              ))}
              <option value="__EMPTY__">Chưa xếp lớp</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Đang tải...</p>
        ) : filteredUsers.length === 0 ? (
          <p className="text-gray-500">Chưa có người dùng nào.</p>
        ) : (
          <div className="space-y-2.5">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-slate-800">{u.full_name}</p>
                    {u.role === 'student' && (
                      <span className="bg-purple-100 text-purple-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                        {u.class_name?.trim() ? `Lớp ${u.class_name}` : 'Chưa xếp lớp'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-gray-500 break-words mt-1">
                    {u.email || 'Không có email'} · Vai trò: {u.role} · Mật khẩu:{' '}
                    {u.password || '123456'}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => startEdit(u)}
                    className="bg-amber-500 text-white px-3 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(u.id)}
                    className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}