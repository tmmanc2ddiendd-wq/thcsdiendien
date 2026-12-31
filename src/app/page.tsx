'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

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
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchLeaderboard() {
      const { data, error } = await supabase
        .from('attempts')
        .select('*')
        .order('score', { ascending: false })
        .limit(20)

      if (!error && data) setAttempts(data)
      setLoading(false)
    }
    fetchLeaderboard()
  }, [])

  return (
    <main className="min-h-screen p-8 bg-gray-50 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-blue-600 text-center">
        Bảng xếp hạng học sinh
      </h1>
      <p className="text-center text-gray-600 mb-6">
        Top học sinh có điểm cao nhất
      </p>

      <div className="text-center mb-8">
        <a
          href="/exam"
          className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-green-700"
        >
          Vào làm bài thi ngay ➔
        </a>
         <a
          href="/admin"
          className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700"
        >
          Quản trị câu hỏi
        </a>
      </div>

      {loading ? (
        <p className="text-center">Đang tải bảng xếp hạng...</p>
      ) : attempts.length === 0 ? (
        <p className="text-center text-gray-500">
          Chưa có học sinh nào nộp bài. Hãy bấm nút phía trên để thi thử!
        </p>
      ) : (
        <table className="w-full bg-white rounded shadow overflow-hidden">
          <thead className="bg-blue-600 text-white">
            <tr>
              <th className="p-3 text-left">Hạng</th>
              <th className="p-3 text-left">Học sinh</th>
              <th className="p-3 text-left">Kỳ thi</th>
              <th className="p-3 text-right">Điểm</th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((a, index) => (
              <tr key={a.id} className="border-b last:border-0">
                <td className="p-3 font-bold">#{index + 1}</td>
                <td className="p-3">{a.student_name}</td>
                <td className="p-3 text-sm text-gray-600">{a.exam_name}</td>
                <td className="p-3 text-right font-bold text-blue-600">{a.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}