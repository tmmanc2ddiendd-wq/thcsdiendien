'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { saveUser } from '@/lib/auth'

export default function LoginPage() {
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!account.trim() || !password.trim()) {
      alert('Vui lòng nhập tài khoản và mật khẩu!')
      return
    }

    setLoading(true)
    const acc = account.trim()

    // Tìm theo email HOẶC họ tên
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .or(`email.eq.${acc},full_name.eq.${acc}`)
      .eq('password', password.trim())
      .limit(1)

    setLoading(false)

    if (error) {
      alert('Lỗi kết nối: ' + error.message)
      return
    }

    if (!data || data.length === 0) {
      alert('Sai tài khoản hoặc mật khẩu!')
      return
    }

    const user = data[0]
    saveUser({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role || 'student',
    })

    window.location.href = '/'
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <form
        onSubmit={handleLogin}
        className="bg-white p-6 rounded-lg shadow-md w-full max-w-sm space-y-4"
      >
        <h1 className="text-2xl font-bold text-center text-blue-600">
          Đăng nhập hệ thống thi
        </h1>
        <p className="text-sm text-gray-500 text-center">
          Nhập Email hoặc Họ tên tài khoản
        </p>

        <div>
          <label className="block text-sm font-medium mb-1">Tài khoản:</label>
          <input
            type="text"
            className="border p-2 rounded w-full"
            placeholder="admin@school.vn hoặc Quản trị viên"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Mật khẩu:</label>
          <input
            type="password"
            className="border p-2 rounded w-full"
            placeholder="Mật khẩu (mặc định 123456)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded font-semibold hover:bg-blue-700"
        >
          {loading ? 'Đang kiểm tra...' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  )
}