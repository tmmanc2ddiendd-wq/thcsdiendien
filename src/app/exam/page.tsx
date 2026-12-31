'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, type AuthUser } from '@/lib/auth'

type Question = {
  id: string
  content: string
  type: string
  options: any
  correct_answer: any
  exam_name: string
}

export default function ExamPage() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [allQuestions, setAllQuestions] = useState<Question[]>([])
  const [examList, setExamList] = useState<string[]>([])
  const [selectedExam, setSelectedExam] = useState('')
  const [studentName, setStudentName] = useState('')
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const current = getCurrentUser()
      setUser(current)
      if (current) setStudentName(current.full_name)

      const { data: qData } = await supabase.from('questions').select('*')
      const list = qData || []
      setAllQuestions(list)

      const allExamsInBank = Array.from(
        new Set(list.map((q) => q.exam_name || 'Kỳ thi chung'))
      ).filter(Boolean)

      let allowedExams: string[] = []

      if (current?.role === 'student') {
        // Học sinh CHỈ thấy các kỳ thi đã được phân công
        const { data: assignData } = await supabase
          .from('exam_assignments')
          .select('exam_name')
          .eq('user_id', current.id)

        const assignedNames = Array.from(
          new Set((assignData || []).map((a: any) => a.exam_name))
        ).filter(Boolean) as string[]

        // Chỉ giữ những kỳ thi vừa được phân công vừa có câu hỏi trong ngân hàng
        allowedExams = allExamsInBank.filter((ex) => assignedNames.includes(ex))
      } else {
        // Giáo viên / Admin xem được tất cả để kiểm tra
        allowedExams = allExamsInBank
      }

      setExamList(allowedExams)
      if (allowedExams.length > 0) setSelectedExam(allowedExams[0])

      setLoading(false)
    }
    load()
  }, [])

  const questions = allQuestions.filter(
    (q) => (q.exam_name || 'Kỳ thi chung') === selectedExam
  )

  function handleAnswer(qId: string, value: any) {
    setAnswers((prev) => ({ ...prev, [qId]: value }))
  }

  async function handleSubmit() {
    if (!studentName.trim()) {
      alert('Vui lòng nhập họ tên học sinh trước khi nộp bài!')
      return
    }
    if (!selectedExam) {
      alert('Chưa chọn kỳ thi hoặc bạn không có kỳ thi được phân công!')
      return
    }

    // Chặn thêm 1 lớp bảo vệ: học sinh không được nộp kỳ thi ngoài danh sách cho phép
    if (user?.role === 'student' && !examList.includes(selectedExam)) {
      alert('Bạn không được phân công vào kỳ thi này!')
      return
    }

    setSubmitting(true)

    let correctCount = 0
    let gradableCount = 0

    questions.forEach((q) => {
      if (q.type === 'essay') return
      gradableCount++
      const studentAns = answers[q.id]
      const correctAns = q.correct_answer

      if (Array.isArray(correctAns)) {
        const s = Array.isArray(studentAns) ? [...studentAns].sort() : []
        const c = [...correctAns].sort()
        if (JSON.stringify(s) === JSON.stringify(c)) correctCount++
      } else {
        if (String(studentAns) === String(correctAns)) correctCount++
      }
    })

    const score =
      gradableCount > 0
        ? Number(((correctCount / gradableCount) * 10).toFixed(1))
        : 0

    const { error } = await supabase.from('attempts').insert({
      student_name: studentName.trim(),
      exam_name: selectedExam,
      score,
      total_questions: questions.length,
      answers,
    })

    setSubmitting(false)
    if (error) {
      alert('Lỗi khi lưu điểm: ' + error.message)
    } else {
      setResult(
        `Nộp bài thành công kỳ thi "${selectedExam}"! Điểm: ${score}/10 (${correctCount}/${gradableCount} câu đúng)`
      )
    }
  }

  if (loading) return <p className="p-8 text-center">Đang tải đề thi...</p>

  const isStudent = user?.role === 'student'

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-blue-700 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <a href="/" className="font-bold text-sm sm:text-base hover:underline">
            ← Bảng xếp hạng
          </a>
          <span className="font-extrabold text-sm sm:text-base truncate">
            Hệ thống kiểm tra Online_BLSoft
          </span>
          {(user?.role === 'teacher' || user?.role === 'admin') && (
            <a href="/admin" className="text-xs sm:text-sm underline shrink-0">
              Quản trị
            </a>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-xl sm:text-2xl font-extrabold text-blue-700 mb-4">
          Làm bài thi
        </h1>

        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-slate-200 mb-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1 text-slate-700">
              Họ và tên học sinh:
            </label>
            <input
              type="text"
              className={`border border-slate-300 p-3 rounded-lg w-full text-base ${
                isStudent ? 'bg-slate-100 text-slate-600' : ''
              }`}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              readOnly={isStudent}
              placeholder="Ví dụ: Nguyễn Văn A"
            />
            {isStudent && (
              <p className="text-xs text-gray-500 mt-1">
                Tên được lấy theo tài khoản đăng nhập của bạn.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1 text-slate-700">
              {isStudent
                ? 'Kỳ thi được phân công cho bạn:'
                : 'Chọn Kỳ thi / Bài kiểm tra:'}
            </label>

            {examList.length === 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-sm text-amber-800">
                {isStudent
                  ? 'Bạn chưa được phân công vào kỳ thi nào (hoặc kỳ thi chưa có câu hỏi). Vui lòng liên hệ Giáo viên / Quản trị viên.'
                  : 'Chưa có kỳ thi nào trong ngân hàng câu hỏi.'}
              </div>
            ) : (
              <select
                className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
                value={selectedExam}
                onChange={(e) => {
                  setSelectedExam(e.target.value)
                  setAnswers({})
                  setResult(null)
                }}
              >
                {examList.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {examList.length === 0 ? null : questions.length === 0 ? (
          <p className="text-gray-500 text-center py-6">
            Kỳ thi này chưa có câu hỏi.
          </p>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-slate-200"
              >
                <p className="font-bold text-slate-800 mb-3 text-base leading-relaxed">
                  Câu {idx + 1}: {q.content}
                </p>

                {q.type === 'single_choice' && Array.isArray(q.options) && (
                  <div className="space-y-2">
                    {q.options.map((opt: any, i: number) => (
                      <label
                        key={i}
                        className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt.label}
                          onChange={() => handleAnswer(q.id, opt.label)}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span>
                          <strong>{opt.label}.</strong> {opt.text}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {q.type === 'multiple_choice' && Array.isArray(q.options) && (
                  <div className="space-y-2">
                    {q.options.map((opt: any, i: number) => (
                      <label
                        key={i}
                        className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          value={opt.label}
                          onChange={(e) => {
                            const prev = Array.isArray(answers[q.id])
                              ? answers[q.id]
                              : []
                            if (e.target.checked)
                              handleAnswer(q.id, [...prev, opt.label])
                            else
                              handleAnswer(
                                q.id,
                                prev.filter((x: string) => x !== opt.label)
                              )
                          }}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span>
                          <strong>{opt.label}.</strong> {opt.text}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {q.type === 'true_false' && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center justify-center gap-2 p-3 rounded-lg border border-slate-200 hover:bg-blue-50 cursor-pointer font-medium">
                      <input
                        type="radio"
                        name={q.id}
                        value="true"
                        onChange={() => handleAnswer(q.id, 'true')}
                        className="w-4 h-4 accent-blue-600"
                      />
                      Đúng
                    </label>
                    <label className="flex items-center justify-center gap-2 p-3 rounded-lg border border-slate-200 hover:bg-blue-50 cursor-pointer font-medium">
                      <input
                        type="radio"
                        name={q.id}
                        value="false"
                        onChange={() => handleAnswer(q.id, 'false')}
                        className="w-4 h-4 accent-blue-600"
                      />
                      Sai
                    </label>
                  </div>
                )}

                {q.type === 'essay' && (
                  <textarea
                    className="border border-slate-300 p-3 rounded-lg w-full text-base"
                    rows={4}
                    placeholder="Nhập bài làm tự luận của bạn..."
                    onChange={(e) => handleAnswer(q.id, e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {examList.length > 0 && questions.length > 0 && (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="mt-6 w-full sm:w-auto bg-blue-600 text-white px-6 py-3.5 rounded-xl font-bold hover:bg-blue-700 shadow-sm text-base"
          >
            {submitting ? 'Đang nộp bài...' : 'Nộp bài & Xem điểm'}
          </button>
        )}

        {result && (
          <div className="mt-4 p-4 bg-green-50 border border-green-300 rounded-xl text-green-800 font-semibold">
            {result}
            <div className="mt-2">
              <a href="/" className="text-blue-600 underline text-sm">
                Xem bảng xếp hạng →
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}