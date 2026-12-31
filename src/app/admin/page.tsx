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

type OptionItem = { label: string; text: string }

const DEFAULT_OPTIONS: OptionItem[] = [
  { label: 'A', text: '' },
  { label: 'B', text: '' },
  { label: 'C', text: '' },
  { label: 'D', text: '' },
]

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [checked, setChecked] = useState(false)

  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [filterExam, setFilterExam] = useState('ALL')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [examName, setExamName] = useState('Kiểm tra 15 phút')
  const [content, setContent] = useState('')
  const [type, setType] = useState('single_choice')
  const [options, setOptions] = useState<OptionItem[]>(DEFAULT_OPTIONS)
  const [correctSingle, setCorrectSingle] = useState('A')
  const [correctMultiple, setCorrectMultiple] = useState<string[]>(['A'])
  const [correctTF, setCorrectTF] = useState('true')
  const [saving, setSaving] = useState(false)

  async function loadQuestions() {
    setLoading(true)
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .order('exam_name', { ascending: true })
      .order('created_at', { ascending: false })
    if (!error && data) setQuestions(data)
    setLoading(false)
  }

  useEffect(() => {
    setCurrentUser(getCurrentUser())
    setChecked(true)
    loadQuestions()
  }, [])

  if (checked && currentUser?.role === 'student') {
    return (
      <main className="min-h-screen p-8 bg-gray-50 text-center">
        <h1 className="text-xl font-bold text-red-600 mb-4">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mb-4">
          Chỉ Giáo viên hoặc Quản trị viên mới được quản trị câu hỏi.
        </p>
        <a href="/" className="text-blue-600 underline">
          ← Về trang chủ
        </a>
      </main>
    )
  }

  function resetForm() {
    setEditingId(null)
    setContent('')
    setType('single_choice')
    setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o })))
    setCorrectSingle('A')
    setCorrectMultiple(['A'])
    setCorrectTF('true')
  }

  function startEdit(q: Question) {
    setEditingId(q.id)
    setExamName(q.exam_name || 'Kỳ thi chung')
    setContent(q.content)
    setType(q.type)
    if (Array.isArray(q.options) && q.options.length > 0) {
      setOptions(q.options)
    } else {
      setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o })))
    }
    if (q.type === 'multiple_choice' && Array.isArray(q.correct_answer)) {
      setCorrectMultiple(q.correct_answer)
    } else if (q.type === 'single_choice') {
      setCorrectSingle(String(q.correct_answer || 'A'))
    } else if (q.type === 'true_false') {
      setCorrectTF(String(q.correct_answer || 'true'))
    }
  }

  function updateOptionText(index: number, text: string) {
    setOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, text } : opt))
    )
  }

  function toggleMultiple(label: string) {
    setCorrectMultiple((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    )
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) {
      alert('Vui lòng nhập nội dung câu hỏi!')
      return
    }
    if (!examName.trim()) {
      alert('Vui lòng nhập tên kỳ thi / bài kiểm tra!')
      return
    }

    let finalOptions: any = null
    let finalAnswer: any = null

    if (type === 'single_choice' || type === 'multiple_choice') {
      const cleaned = options.filter((o) => o.text.trim() !== '')
      if (cleaned.length < 2) {
        alert('Cần ít nhất 2 đáp án!')
        return
      }
      finalOptions = cleaned

      if (type === 'single_choice') {
        if (!cleaned.some((o) => o.label === correctSingle)) {
          alert('Đáp án đúng phải nằm trong các đáp án đã nhập!')
          return
        }
        finalAnswer = correctSingle
      } else {
        const validMultiple = correctMultiple.filter((lbl) =>
          cleaned.some((o) => o.label === lbl)
        )
        if (validMultiple.length === 0) {
          alert('Chọn ít nhất 1 đáp án đúng!')
          return
        }
        finalAnswer = validMultiple
      }
    } else if (type === 'true_false') {
      finalAnswer = correctTF
    }

    setSaving(true)
    const payload = {
      exam_name: examName.trim(),
      content: content.trim(),
      type,
      options: finalOptions,
      correct_answer: finalAnswer,
    }

    if (editingId) {
      const { error } = await supabase
        .from('questions')
        .update(payload)
        .eq('id', editingId)
      if (error) alert('Lỗi khi sửa: ' + error.message)
    } else {
      const { error } = await supabase.from('questions').insert(payload)
      if (error) alert('Lỗi khi thêm: ' + error.message)
    }

    setSaving(false)
    resetForm()
    loadQuestions()
  }

  async function handleDelete(id: string) {
    if (!confirm('Bạn có chắc muốn xóa câu hỏi này không?')) return
    const { error } = await supabase.from('questions').delete().eq('id', id)
    if (error) alert('Lỗi khi xóa: ' + error.message)
    else loadQuestions()
  }

  const examList = Array.from(
    new Set(questions.map((q) => q.exam_name || 'Kỳ thi chung'))
  ).filter(Boolean)

  const filteredQuestions =
    filterExam === 'ALL'
      ? questions
      : questions.filter((q) => (q.exam_name || 'Kỳ thi chung') === filterExam)

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-blue-700 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
          <a href="/" className="font-bold text-sm sm:text-base hover:underline">
            ← Trang chủ
          </a>
          <span className="font-extrabold text-sm sm:text-base truncate">
            Hệ thống kiểm tra Online_BLSoft
          </span>
          <div className="flex gap-3 text-xs sm:text-sm">
            <a href="/stats" className="underline">Thống kê</a>
            <a href="/exam" className="underline">Làm bài</a>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-xl sm:text-2xl font-extrabold text-blue-700 mb-4">
          Quản trị ngân hàng câu hỏi theo Kỳ thi
        </h1>

        <form
          onSubmit={handleSave}
          className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-slate-200 mb-8 space-y-4"
        >
          <h2 className="font-bold text-lg text-slate-800">
            {editingId ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}
          </h2>

          <div>
            <label className="block text-sm font-semibold mb-1">
              Thuộc Kỳ thi / Bài kiểm tra:
            </label>
            <input
              type="text"
              className="border border-slate-300 p-3 rounded-lg w-full text-base"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="Ví dụ: Kiểm tra 15 phút, Thi giữa kỳ I..."
              list="exam-suggestions"
            />
            <datalist id="exam-suggestions">
              {examList.map((ex) => (
                <option key={ex} value={ex} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">
              Nội dung câu hỏi:
            </label>
            <textarea
              className="border border-slate-300 p-3 rounded-lg w-full text-base"
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung câu hỏi..."
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">
              Loại câu hỏi:
            </label>
            <select
              className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="single_choice">Trắc nghiệm 1 đáp án đúng</option>
              <option value="multiple_choice">Trắc nghiệm nhiều đáp án đúng</option>
              <option value="true_false">Đúng / Sai</option>
              <option value="essay">Tự luận</option>
            </select>
          </div>

          {(type === 'single_choice' || type === 'multiple_choice') && (
            <div className="space-y-2">
              <label className="block text-sm font-semibold">Các đáp án:</label>
              {options.map((opt, idx) => (
                <div key={opt.label} className="flex items-center gap-2">
                  <span className="font-bold w-6 shrink-0">{opt.label}.</span>
                  <input
                    type="text"
                    className="border border-slate-300 p-2.5 rounded-lg flex-1 text-base"
                    value={opt.text}
                    onChange={(e) => updateOptionText(idx, e.target.value)}
                    placeholder={`Nội dung đáp án ${opt.label}`}
                  />
                </div>
              ))}

              {type === 'single_choice' && (
                <div className="mt-2">
                  <label className="block text-sm font-semibold mb-1">
                    Đáp án đúng:
                  </label>
                  <select
                    className="border border-slate-300 p-2.5 rounded-lg bg-white text-base"
                    value={correctSingle}
                    onChange={(e) => setCorrectSingle(e.target.value)}
                  >
                    {options.map((o) => (
                      <option key={o.label} value={o.label}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {type === 'multiple_choice' && (
                <div className="mt-2">
                  <label className="block text-sm font-semibold mb-1">
                    Chọn các đáp án đúng:
                  </label>
                  <div className="flex gap-5 mt-1">
                    {options.map((o) => (
                      <label key={o.label} className="flex items-center gap-1.5 text-base">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-blue-600"
                          checked={correctMultiple.includes(o.label)}
                          onChange={() => toggleMultiple(o.label)}
                        />
                        {o.label}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {type === 'true_false' && (
            <div>
              <label className="block text-sm font-semibold mb-1">
                Đáp án đúng:
              </label>
              <select
                className="border border-slate-300 p-2.5 rounded-lg bg-white text-base"
                value={correctTF}
                onChange={(e) => setCorrectTF(e.target.value)}
              >
                <option value="true">Đúng</option>
                <option value="false">Sai</option>
              </select>
            </div>
          )}

          {type === 'essay' && (
            <p className="text-sm text-gray-500">
              Câu tự luận sẽ không chấm tự động, giáo viên chấm sau.
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 text-base"
            >
              {saving
                ? 'Đang lưu...'
                : editingId
                ? 'Cập nhật câu hỏi'
                : 'Thêm câu hỏi'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-slate-200 px-5 py-3 rounded-xl font-semibold text-slate-700"
              >
                Hủy sửa
              </button>
            )}
          </div>
        </form>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
          <h2 className="text-lg sm:text-xl font-bold">
            Danh sách câu hỏi ({filteredQuestions.length})
          </h2>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium shrink-0">Lọc kỳ thi:</label>
            <select
              className="border border-slate-300 p-2 rounded-lg text-sm bg-white flex-1 sm:flex-none"
              value={filterExam}
              onChange={(e) => setFilterExam(e.target.value)}
            >
              <option value="ALL">Tất cả kỳ thi</option>
              {examList.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="text-gray-500">Đang tải...</p>
        ) : filteredQuestions.length === 0 ? (
          <p className="text-gray-500">Không có câu hỏi nào.</p>
        ) : (
          <div className="space-y-3">
            {filteredQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full mb-1">
                    {q.exam_name || 'Kỳ thi chung'}
                  </span>
                  <p className="font-semibold text-slate-800 break-words">
                    Câu {idx + 1}: {q.content}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Loại: {q.type}</p>
                </div>
                <div className="flex gap-2 shrink-0 self-end sm:self-start">
                  <button
                    onClick={() => startEdit(q)}
                    className="bg-amber-500 text-white px-3 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(q.id)}
                    className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}