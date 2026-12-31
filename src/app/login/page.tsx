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
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700 p-4">
      <form
        onSubmit={handleLogin}
        className="bg-white p-6 sm:p-8 rounded-2xl shadow-xl w-full max-w-md space-y-5"
      >
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-100 text-blue-600 font-extrabold text-xl mb-3">
            BL
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-blue-700 leading-snug">
            Hệ thống kiểm tra Online_BLSoft
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Đăng nhập bằng Email hoặc Họ tên tài khoản
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Tài khoản:
          </label>
          <input
            type="text"
            className="border border-gray-300 p-3 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
            placeholder="admin@school.vn hoặc Quản trị viên"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Mật khẩu:
          </label>
          <input
            type="password"
            className="border border-gray-300 p-3 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
            placeholder="Mật khẩu (mặc định 123456)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold text-base hover:bg-blue-700 active:scale-[0.99] transition"
        >
          {loading ? 'Đang kiểm tra...' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  )
}