'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, logout, type AuthUser } from '@/lib/auth'

type Attempt = {
  id: string
  student_name: string
  exam_name: string
  semester: string
  school_year: string
  score: number
  submitted_at: string
}

export default function Home() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [loading, setLoading] = useState(true)

  const [filterYear, setFilterYear] = useState('ALL')
  const [filterSemester, setFilterSemester] = useState('ALL')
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

  const years = Array.from(new Set(attempts.map((a) => a.school_year))).filter(Boolean)
  const semesters = Array.from(new Set(attempts.map((a) => a.semester))).filter(Boolean)
  const exams = Array.from(new Set(attempts.map((a) => a.exam_name))).filter(Boolean)

  const filtered = attempts.filter((a) => {
    const okYear = filterYear === 'ALL' || a.school_year === filterYear
    const okSem = filterSemester === 'ALL' || a.semester === filterSemester
    const okExam = filterExam === 'ALL' || a.exam_name === filterExam
    return okYear && okSem && okExam
  })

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
    <main className="min-h-screen p-6 bg-gray-50 max-w-4xl mx-auto">
      {/* THANH NGƯỜI DÙNG */}
      <div className="bg-white p-3 rounded shadow mb-6 flex justify-between items-center flex-wrap gap-2">
        <div className="text-sm">
          Xin chào, <strong>{user?.full_name}</strong> (
          {role === 'admin'
            ? 'Quản trị viên'
            : role === 'teacher'
            ? 'Giáo viên'
            : 'Học sinh'}
          )
        </div>
        <button
          onClick={logout}
          className="bg-gray-200 hover:bg-gray-300 px-3 py-1 rounded text-sm font-medium"
        >
          Đăng xuất
        </button>
      </div>

      <h1 className="text-3xl font-bold mb-2 text-blue-600 text-center">
        Bảng xếp hạng học sinh
      </h1>
      <p className="text-center text-gray-600 mb-6">
        Top học sinh có điểm cao nhất theo kỳ thi, học kỳ, năm học
      </p>

      {/* NÚT CHỨC NĂNG THEO PHÂN QUYỀN */}
      <div className="text-center mb-6 flex justify-center gap-4 flex-wrap">
        {(role === 'student' || role === 'teacher' || role === 'admin') && (
          <a
            href="/exam"
            className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-green-700"
          >
            Vào thi ➔
          </a>
        )}

        {(role === 'teacher' || role === 'admin') && (
          <a
            href="/admin"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700"
          >
            Câu hỏi
          </a>
        )}

        {role === 'admin' && (
          <a
            href="/users"
            className="inline-block bg-purple-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-purple-700"
          >
            Người dùng
          </a>
        )}
      </div>

      {/* BỘ LỌC */}
      <div className="bg-white p-4 rounded shadow mb-6 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Năm học:</label>
          <select
            className="border p-2 rounded w-full"
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
          >
            <option value="ALL">Tất cả năm học</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Học kỳ:</label>
          <select
            className="border p-2 rounded w-full"
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
          >
            <option value="ALL">Tất cả học kỳ</option>
            {semesters.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Kỳ thi:</label>
          <select
            className="border p-2 rounded w-full"
            value={filterExam}
            onChange={(e) => setFilterExam(e.target.value)}
          >
            <option value="ALL">Tất cả kỳ thi</option>
            {exams.map((ex) => (
              <option key={ex} value={ex}>{ex}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-center">Đang tải bảng xếp hạng...</p>
      ) : topStudents.length === 0 ? (
        <p className="text-center text-gray-500">
          Chưa có dữ liệu phù hợp bộ lọc. Hãy vào làm bài thi để thêm kết quả!
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded shadow overflow-hidden text-sm">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="p-3 text-left">Hạng</th>
                <th className="p-3 text-left">Học sinh</th>
                <th className="p-3 text-left">Kỳ thi</th>
                <th className="p-3 text-left">Học kỳ</th>
                <th className="p-3 text-left">Năm học</th>
                <th className="p-3 text-right">Điểm</th>
              </tr>
            </thead>
            <tbody>
              {topStudents.map((a, index) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="p-3 font-bold">#{index + 1}</td>
                  <td className="p-3 font-medium">{a.student_name}</td>
                  <td className="p-3 text-gray-600">{a.exam_name}</td>
                  <td className="p-3 text-gray-600">{a.semester}</td>
                  <td className="p-3 text-gray-600">{a.school_year}</td>
                  <td className="p-3 text-right font-bold text-blue-600">
                    {a.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}