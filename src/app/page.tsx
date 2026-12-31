'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Question = {
  id: string
  content: string
  type: string
  options: any
  correct_answer: any
}

export default function Home() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchQuestions() {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Lỗi khi tải câu hỏi:', error)
      } else {
        setQuestions(data || [])
      }
      setLoading(false)
    }
    fetchQuestions()
  }, [])

  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <h1 className="text-3xl font-bold mb-6 text-blue-600">
        Ngân hàng câu hỏi
      </h1>

      {loading ? (
        <p>Đang tải câu hỏi...</p>
      ) : questions.length === 0 ? (
        <p>Chưa có câu hỏi nào. Hãy thêm câu hỏi trong Supabase.</p>
      ) : (
        <ul className="space-y-4">
          {questions.map((q) => (
            <li
              key={q.id}
              className="p-4 bg-white rounded shadow border-l-4 border-blue-500"
            >
              <p className="font-semibold">{q.content}</p>
              <p className="text-sm text-gray-500 mt-1">
                Loại: {q.type}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}