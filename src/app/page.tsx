'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, logout, type AuthUser } from '@/lib/auth'

type Attempt = {
  id: string
  student_name: string
  exam_name: string
  score: number
  submitted_at: string
}

export default function Home() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [loading, setLoading] = useState(true)
  const [filterExam, setFilterExam] = useState('ALL')

  useEffect(() => {
    setUser(getCurrentUser())

    async function fetchLeaderboard() {
      const { data, error } = await supabase
        .from('attempts')
        .select('*')
        .order('score', { ascending: false })
        .order('submitted_at', { ascending: true })
        .limit(500)

      if (!error && data) setAttempts(data)
      setLoading(false)
    }
    fetchLeaderboard()
  }, [])

  const exams = Array.from(new Set(attempts.map((a) => a.exam_name))).filter(Boolean)

  const filtered =
    filterExam === 'ALL'
      ? attempts
      : attempts.filter((a) => a.exam_name === filterExam)

  const seenStudents = new Set<string>()
  const topStudents: Attempt[] = []
  for (const a of filtered) {
    const key = a.student_name.trim().toLowerCase()
    if (!seenStudents.has(key)) {
      seenStudents.add(key)
      topStudents.push(a)
    }
    if (topStudents.length >= 20) break
  }

  const role = user?.role || 'student'

  return (
    <div className="min-h-screen flex flex-col">
      {/* THANH ĐẦU TRANG */}
      <header className="bg-blue-700 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="font-extrabold text-base sm:text-lg tracking-tight">
            Hệ thống kiểm tra Online_BLSoft
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-3 text-sm">
            <span className="bg-blue-600/60 px-2.5 py-1 rounded-full">
              {user?.full_name} ·{' '}
              {role === 'admin'
                ? 'Admin'
                : role === 'teacher'
                ? 'Giáo viên'
                : 'Học sinh'}
            </span>
            <button
              onClick={logout}
              className="bg-white text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg font-semibold text-xs sm:text-sm"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-center text-blue-700">
          Bảng xếp hạng học sinh
        </h1>
        <p className="text-center text-gray-600 text-sm sm:text-base mt-1 mb-6">
          Top học sinh có điểm cao nhất theo từng kỳ thi / bài kiểm tra
        </p>

        {/* NÚT CHỨC NĂNG */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:justify-center gap-3 mb-6">
          <a
            href="/exam"
            className="text-center bg-green-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-green-700 shadow-sm"
          >
            Vào thi ➔
          </a>

          {(role === 'teacher' || role === 'admin') && (
            <>
              <a
                href="/admin"
                className="text-center bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 shadow-sm"
              >
                Câu hỏi
              </a>
              <a
                href="/assignments"
                className="text-center bg-teal-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-teal-700 shadow-sm"
              >
                Phân thi
              </a>
              <a
                href="/stats"
                className="text-center bg-indigo-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-indigo-700 shadow-sm"
              >
                Thống kê
              </a>
            </>
          )}

          {role === 'admin' && (
            <a
              href="/users"
              className="text-center bg-purple-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-purple-700 shadow-sm"
            >
              Người dùng
            </a>
          )}
        </div>

        {/* BỘ LỌC */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6">
          <label className="block text-sm font-semibold mb-1 text-slate-700">
            Lọc theo kỳ thi:
          </label>
          <select
            className="border border-slate-300 p-3 rounded-lg w-full sm:w-1/2 text-base bg-white"
            value={filterExam}
            onChange={(e) => setFilterExam(e.target.value)}
          >
            <option value="ALL">Tất cả kỳ thi</option>
            {exams.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-8">Đang tải bảng xếp hạng...</p>
        ) : topStudents.length === 0 ? (
          <p className="text-center text-gray-500 py-8">Chưa có dữ liệu cho kỳ thi này.</p>
        ) : (
          <>
            {/* BẢNG TRÊN PC */}
            <div className="hidden md:block bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-blue-600 text-white">
                  <tr>
                    <th className="p-3 text-left">Hạng</th>
                    <th className="p-3 text-left">Học sinh</th>
                    <th className="p-3 text-left">Kỳ thi</th>
                    <th className="p-3 text-right">Điểm</th>
                  </tr>
                </thead>
                <tbody>
                  {topStudents.map((a, index) => (
                    <tr key={a.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="p-3 font-bold">#{index + 1}</td>
                      <td className="p-3 font-medium">{a.student_name}</td>
                      <td className="p-3 text-gray-600">{a.exam_name}</td>
                      <td className="p-3 text-right font-bold text-blue-600">
                        {a.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* THẺ TRÊN ĐIỆN THOẠI */}
            <div className="md:hidden space-y-3">
              {topStudents.map((a, index) => (
                <div
                  key={a.id}
                  className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate">
                      #{index + 1} · {a.student_name}
                    </div>
                    <div className="text-xs text-gray-500 truncate">{a.exam_name}</div>
                  </div>
                  <div className="shrink-0 bg-blue-50 text-blue-700 font-extrabold px-3 py-1.5 rounded-lg text-base">
                    {a.score} đ
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}