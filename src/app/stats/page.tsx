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
        <p className="mb-4">Chỉ Giáo viên hoặc Quản trị viên mới xem được thống kê điểm.</p>
        <a href="/" className="text-blue-600 underline">← Về trang chủ</a>
      </main>
    )
  }

  // Gom nhóm theo kỳ thi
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
    <main className="min-h-screen p-6 bg-gray-50 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-6 flex-wrap gap-2">
        <a href="/" className="text-blue-600 underline">← Về trang chủ</a>
        <div className="flex gap-4">
          <a href="/admin" className="text-blue-600 underline">Quản trị câu hỏi</a>
          {currentUser?.role === 'admin' && (
            <a href="/users" className="text-purple-600 underline">Quản lý người dùng</a>
          )}
        </div>
      </div>

      <h1 className="text-2xl font-bold mb-2 text-indigo-600">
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
          {/* BẢNG TỔNG HỢP THEO KỲ THI */}
          <div className="bg-white rounded shadow overflow-x-auto mb-8">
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

          {/* CHI TIẾT BÀI LÀM */}
          <div className="flex justify-between items-center mb-3 flex-wrap gap-2">
            <h2 className="text-xl font-bold">Chi tiết bài làm học sinh</h2>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Lọc kỳ thi:</label>
              <select
                className="border p-2 rounded text-sm"
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
              >
                <option value="ALL">Tất cả kỳ thi</option>
                {examNames.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
            </div>
          </div>

          {detailList.length === 0 ? (
            <p className="text-gray-500">Chưa có bài làm nào.</p>
          ) : (
            <div className="bg-white rounded shadow overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-200 text-gray-800">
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
          )}
        </>
      )}
    </main>
  )
}