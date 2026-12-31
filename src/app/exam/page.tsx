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

export default function ExamPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [studentName, setStudentName] = useState('')
  const [examName, setExamName] = useState('Kỳ thi thử')
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('questions').select('*')
      setQuestions(data || [])
      setLoading(false)
    }
    load()
  }, [])

  function handleAnswer(qId: string, value: any) {
    setAnswers((prev) => ({ ...prev, [qId]: value }))
  }

  async function handleSubmit() {
    if (!studentName.trim()) {
      alert('Vui lòng nhập họ tên học sinh trước khi nộp bài!')
      return
    }
    setSubmitting(true)
    let correctCount = 0
    let gradableCount = 0

    questions.forEach((q) => {
      if (q.type === 'essay') return // tự luận chưa chấm tự động
      gradableCount++
      const studentAns = answers[q.id]
      const correctAns = q.correct_answer

      if (Array.isArray(correctAns)) {
        // Trắc nghiệm nhiều đáp án
        const s = Array.isArray(studentAns) ? [...studentAns].sort() : []
        const c = [...correctAns].sort()
        if (JSON.stringify(s) === JSON.stringify(c)) correctCount++
      } else {
        // Trắc nghiệm 1 đáp án hoặc Đúng/Sai
        if (String(studentAns) === String(correctAns)) correctCount++
      }
    })

    const score = gradableCount > 0 ? Number(((correctCount / gradableCount) * 10).toFixed(1)) : 0

    const { error } = await supabase.from('attempts').insert({
      student_name: studentName.trim(),
      exam_name: examName,
      score,
      total_questions: questions.length,
      answers,
    })

    setSubmitting(false)
    if (error) {
      alert('Lỗi khi lưu điểm: ' + error.message)
    } else {
      setResult(`Nộp bài thành công! Điểm của bạn: ${score}/10 (${correctCount}/${gradableCount} câu đúng)`)
    }
  }

  if (loading) return <p className="p-8">Đang tải đề thi...</p>

  return (
    <main className="min-h-screen p-6 bg-gray-50 max-w-3xl mx-auto">
      <a href="/" className="text-blue-600 underline">← Về trang chủ / Bảng xếp hạng</a>
      <h1 className="text-2xl font-bold mt-4 mb-4">Làm bài thi</h1>

      <div className="bg-white p-4 rounded shadow mb-6 space-y-3">
        <div>
          <label className="block text-sm font-medium">Họ và tên học sinh:</label>
          <input
            type="text"
            className="border p-2 rounded w-full"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Ví dụ: Nguyễn Văn A"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Tên kỳ thi:</label>
          <input
            type="text"
            className="border p-2 rounded w-full"
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
          />
        </div>
      </div>

      {questions.length === 0 && <p>Chưa có câu hỏi trong ngân hàng.</p>}

      <div className="space-y-6">
        {questions.map((q, idx) => (
          <div key={q.id} className="bg-white p-4 rounded shadow">
            <p className="font-semibold mb-2">
              Câu {idx + 1}: {q.content}
            </p>

            {/* Trắc nghiệm 1 đáp án */}
            {q.type === 'single_choice' && Array.isArray(q.options) && (
              <div className="space-y-1">
                {q.options.map((opt: any, i: number) => (
                  <label key={i} className="block cursor-pointer">
                    <input
                      type="radio"
                      name={q.id}
                      value={opt.label}
                      onChange={() => handleAnswer(q.id, opt.label)}
                      className="mr-2"
                    />
                    {opt.label}. {opt.text}
                  </label>
                ))}
              </div>
            )}

            {/* Trắc nghiệm nhiều đáp án */}
            {q.type === 'multiple_choice' && Array.isArray(q.options) && (
              <div className="space-y-1">
                {q.options.map((opt: any, i: number) => (
                  <label key={i} className="block cursor-pointer">
                    <input
                      type="checkbox"
                      value={opt.label}
                      onChange={(e) => {
                        const prev = Array.isArray(answers[q.id]) ? answers[q.id] : []
                        if (e.target.checked) handleAnswer(q.id, [...prev, opt.label])
                        else handleAnswer(q.id, prev.filter((x: string) => x !== opt.label))
                      }}
                      className="mr-2"
                    />
                    {opt.label}. {opt.text}
                  </label>
                ))}
              </div>
            )}

            {/* Đúng / Sai */}
            {q.type === 'true_false' && (
              <div className="space-y-1">
                <label className="block cursor-pointer">
                  <input
                    type="radio"
                    name={q.id}
                    value="true"
                    onChange={() => handleAnswer(q.id, 'true')}
                    className="mr-2"
                  />
                  Đúng
                </label>
                <label className="block cursor-pointer">
                  <input
                    type="radio"
                    name={q.id}
                    value="false"
                    onChange={() => handleAnswer(q.id, 'false')}
                    className="mr-2"
                  />
                  Sai
                </label>
              </div>
            )}

            {/* Tự luận */}
            {q.type === 'essay' && (
              <textarea
                className="border p-2 rounded w-full"
                rows={3}
                placeholder="Nhập bài làm tự luận của bạn..."
                onChange={(e) => handleAnswer(q.id, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      {questions.length > 0 && (
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="mt-6 bg-blue-600 text-white px-6 py-3 rounded font-semibold hover:bg-blue-700"
        >
          {submitting ? 'Đang nộp bài...' : 'Nộp bài & Xem điểm'}
        </button>
      )}

      {result && (
        <div className="mt-4 p-4 bg-green-100 border border-green-400 rounded text-green-800 font-semibold">
          {result}
        </div>
      )}
    </main>
  )
}