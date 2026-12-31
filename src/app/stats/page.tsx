'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, type AuthUser } from '@/lib/auth'

type Attempt = {
  id: string
  student_name: string
  exam_name: string
  score: number
  total_questions: number
  submitted_at: string
}

type ExamStat = {
  exam_name: string
  attemptsCount: number
  avgScore: number
  maxScore: number
  minScore: number
}

export default function StatsPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [checked, setChecked] = useState(false)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [selectedExam, setSelectedExam] = useState('ALL')

  useEffect(() => {
    setCurrentUser(getCurrentUser())
    setChecked(true)

    async function load() {
      const [attRes, qRes] = await Promise.all([
        supabase.from('attempts').select('*').order('submitted_at', { ascending: false }),
        supabase.from('questions').select('exam_name'),
      ])

      if (attRes.data) setAttempts(attRes.data)

      if (qRes.data) {
        const counts: Record<string, number> = {}
        qRes.data.forEach((q: any) => {
          const name = q.exam_name || 'Kỳ thi chung'
          counts[name] = (counts[name] || 0) + 1
        })
        setQuestionCounts(counts)
      }

      setLoading(false)
    }
    load()
  }, [])

  if (checked && currentUser?.role !== 'admin' && currentUser?.role !== 'teacher') {
    return (
      <main className="min-h-screen p-8 bg-gray-50 text-center">
        <h1 className="text-xl font-bold text-red-600 mb-4">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mb-4">
          Chỉ Giáo viên hoặc Quản trị viên mới xem được thống kê điểm.
        </p>
        <a href="/" className="text-blue-600 underline">
          ← Về trang chủ
        </a>
      </main>
    )
  }

  const grouped: Record<string, Attempt[]> = {}
  attempts.forEach((a) => {
    const name = a.exam_name || 'Kỳ thi chung'
    if (!grouped[name]) grouped[name] = []
    grouped[name].push(a)
  })

  const examNames = Array.from(
    new Set([...Object.keys(grouped), ...Object.keys(questionCounts)])
  ).filter(Boolean)

  const stats: ExamStat[] = examNames.map((name) => {
    const list = grouped[name] || []
    if (list.length === 0) {
      return {
        exam_name: name,
        attemptsCount: 0,
        avgScore: 0,
        maxScore: 0,
        minScore: 0,
      }
    }
    const scores = list.map((a) => Number(a.score) || 0)
    const sum = scores.reduce((acc, s) => acc + s, 0)
    return {
      exam_name: name,
      attemptsCount: list.length,
      avgScore: Number((sum / list.length).toFixed(2)),
      maxScore: Math.max(...scores),
      minScore: Math.min(...scores),
    }
  })

  const detailList =
    selectedExam === 'ALL'
      ? attempts
      : attempts.filter((a) => (a.exam_name || 'Kỳ thi chung') === selectedExam)

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-indigo-700 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
          <a href="/" className="font-bold text-sm sm:text-base hover:underline">
            ← Trang chủ
          </a>
          <span className="font-extrabold text-sm sm:text-base truncate">
            Hệ thống kiểm tra Online_BLSoft
          </span>
          <div className="flex gap-3 text-xs sm:text-sm">
            <a href="/admin" className="underline">Câu hỏi</a>
            {currentUser?.role === 'admin' && (
              <a href="/users" className="underline">Người dùng</a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6">
        <h1 className="text-xl sm:text-2xl font-extrabold text-indigo-700 mb-1">
          Thống kê điểm Kỳ thi / Bài kiểm tra
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          Dành cho Giáo viên và Quản trị viên
        </p>

        {loading ? (
          <p>Đang tải dữ liệu thống kê...</p>
        ) : stats.length === 0 ? (
          <p className="text-gray-500">Chưa có dữ liệu kỳ thi nào.</p>
        ) : (
          <>
            <h2 className="text-lg font-bold mb-2">Tổng hợp theo kỳ thi</h2>

            {/* BẢNG PC */}
            <div className="hidden md:block bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto mb-8">
              <table className="w-full text-sm">
                <thead className="bg-indigo-600 text-white">
                  <tr>
                    <th className="p-3 text-left">Kỳ thi / Bài kiểm tra</th>
                    <th className="p-3 text-center">Số câu hỏi</th>
                    <th className="p-3 text-center">Lượt làm bài</th>
                    <th className="p-3 text-right">Điểm TB</th>
                    <th className="p-3 text-right">Cao nhất</th>
                    <th className="p-3 text-right">Thấp nhất</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((st) => (
                    <tr key={st.exam_name} className="border-b last:border-0">
                      <td className="p-3 font-semibold">{st.exam_name}</td>
                      <td className="p-3 text-center">
                        {questionCounts[st.exam_name] || 0}
                      </td>
                      <td className="p-3 text-center">{st.attemptsCount}</td>
                      <td className="p-3 text-right font-bold text-indigo-600">
                        {st.attemptsCount > 0 ? st.avgScore : '-'}
                      </td>
                      <td className="p-3 text-right text-green-600 font-semibold">
                        {st.attemptsCount > 0 ? st.maxScore : '-'}
                      </td>
                      <td className="p-3 text-right text-red-500">
                        {st.attemptsCount > 0 ? st.minScore : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* THẺ ĐIỆN THOẠI */}
            <div className="md:hidden space-y-3 mb-8">
              {stats.map((st) => (
                <div
                  key={st.exam_name}
                  className="bg-white p-4 rounded-xl shadow-sm border border-slate-200"
                >
                  <div className="font-bold text-slate-800 mb-2">
                    {st.exam_name}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>Số câu hỏi: <strong>{questionCounts[st.exam_name] || 0}</strong></div>
                    <div>Lượt làm: <strong>{st.attemptsCount}</strong></div>
                    <div>Điểm TB: <strong className="text-indigo-600">{st.attemptsCount > 0 ? st.avgScore : '-'}</strong></div>
                    <div>Cao nhất: <strong className="text-green-600">{st.attemptsCount > 0 ? st.maxScore : '-'}</strong></div>
                    <div>Thấp nhất: <strong className="text-red-500">{st.attemptsCount > 0 ? st.minScore : '-'}</strong></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
              <h2 className="text-lg font-bold">Chi tiết bài làm học sinh</h2>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium shrink-0">Lọc kỳ thi:</label>
                <select
                  className="border border-slate-300 p-2 rounded-lg text-sm bg-white flex-1 sm:flex-none"
                  value={selectedExam}
                  onChange={(e) => setSelectedExam(e.target.value)}
                >
                  <option value="ALL">Tất cả kỳ thi</option>
                  {examNames.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {detailList.length === 0 ? (
              <p className="text-gray-500">Chưa có bài làm nào.</p>
            ) : (
              <>
                {/* BẢNG CHI TIẾT PC */}
                <div className="hidden md:block bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-200 text-slate-800">
                      <tr>
                        <th className="p-3 text-left">Học sinh</th>
                        <th className="p-3 text-left">Kỳ thi</th>
                        <th className="p-3 text-center">Số câu</th>
                        <th className="p-3 text-right">Điểm</th>
                        <th className="p-3 text-right">Thời gian nộp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailList.map((a) => (
                        <tr key={a.id} className="border-b last:border-0">
                          <td className="p-3 font-medium">{a.student_name}</td>
                          <td className="p-3 text-gray-600">
                            {a.exam_name || 'Kỳ thi chung'}
                          </td>
                          <td className="p-3 text-center">{a.total_questions}</td>
                          <td className="p-3 text-right font-bold text-blue-600">
                            {a.score}
                          </td>
                          <td className="p-3 text-right text-gray-500">
                            {new Date(a.submitted_at).toLocaleString('vi-VN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* THẺ CHI TIẾT ĐIỆN THOẠI */}
                <div className="md:hidden space-y-3">
                  {detailList.map((a) => (
                    <div
                      key={a.id}
                      className="bg-white p-4 rounded-xl shadow-sm border border-slate-200"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="font-bold text-slate-800">
                          {a.student_name}
                        </div>
                        <div className="bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-lg text-sm shrink-0">
                          {a.score} đ
                        </div>
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        Kỳ thi: {a.exam_name || 'Kỳ thi chung'} · Số câu:{' '}
                        {a.total_questions}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Nộp lúc: {new Date(a.submitted_at).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}