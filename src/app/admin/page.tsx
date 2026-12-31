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

  useEffect(() => {
    const u = getCurrentUser()
    setCurrentUser(u)
  }, [])
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)

  // Trạng thái form
  const [editingId, setEditingId] = useState<string | null>(null)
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
      .order('created_at', { ascending: false })
    if (!error && data) setQuestions(data)
    setLoading(false)
  }

  useEffect(() => {
    loadQuestions()
  }, [])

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
    } else if (type === 'essay') {
      finalOptions = null
      finalAnswer = null
    }

    setSaving(true)
    const payload = {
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
    if (error) {
      alert('Lỗi khi xóa: ' + error.message)
    } else {
      loadQuestions()
    }
  }
  if (currentUser && currentUser.role === 'student') {
    return (
      <main className="min-h-screen p-8 bg-gray-50 text-center">
        <h1 className="text-xl font-bold text-red-600 mb-4">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mb-4">Chỉ Giáo viên hoặc Quản trị viên mới được quản trị câu hỏi.</p>
        <a href="/" className="text-blue-600 underline">← Về trang chủ</a>
      </main>
    )
  }
  return (
    <main className="min-h-screen p-6 bg-gray-50 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <a href="/" className="text-blue-600 underline">
          ← Về trang chủ
        </a>
        <a href="/exam" className="text-green-600 underline">
          Đi làm bài thi →
        </a>
      </div>

      <h1 className="text-2xl font-bold mb-4 text-blue-600">
        Quản trị ngân hàng câu hỏi
      </h1>

      {/* FORM THÊM / SỬA */}
      <form
        onSubmit={handleSave}
        className="bg-white p-4 rounded shadow mb-8 space-y-4"
      >
        <h2 className="font-semibold text-lg">
          {editingId ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}
        </h2>

        <div>
          <label className="block text-sm font-medium mb-1">Nội dung câu hỏi:</label>
          <textarea
            className="border p-2 rounded w-full"
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Nhập nội dung câu hỏi..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Loại câu hỏi:</label>
          <select
            className="border p-2 rounded w-full"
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
            <label className="block text-sm font-medium">Các đáp án:</label>
            {options.map((opt, idx) => (
              <div key={opt.label} className="flex items-center gap-2">
                <span className="font-bold w-6">{opt.label}.</span>
                <input
                  type="text"
                  className="border p-2 rounded flex-1"
                  value={opt.text}
                  onChange={(e) => updateOptionText(idx, e.target.value)}
                  placeholder={`Nội dung đáp án ${opt.label}`}
                />
              </div>
            ))}
            {type === 'single_choice' && (
              <div className="mt-2">
                <label className="block text-sm font-medium">Đáp án đúng:</label>
                <select
                  className="border p-2 rounded"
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
                <label className="block text-sm font-medium">
                  Chọn các đáp án đúng:
                </label>
                <div className="flex gap-4 mt-1">
                  {options.map((o) => (
                    <label key={o.label} className="flex items-center gap-1">
                      <input
                        type="checkbox"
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
            <label className="block text-sm font-medium">Đáp án đúng:</label>
            <select
              className="border p-2 rounded"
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

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 text-white px-4 py-2 rounded font-semibold hover:bg-blue-700"
          >
            {saving ? 'Đang lưu...' : editingId ? 'Cập nhật câu hỏi' : 'Thêm câu hỏi'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-300 px-4 py-2 rounded"
            >
              Hủy sửa
            </button>
          )}
        </div>
      </form>

      {/* DANH SÁCH CÂU HỎI */}
      <h2 className="text-xl font-bold mb-3">
        Danh sách câu hỏi ({questions.length})
      </h2>

      {loading ? (
        <p>Đang tải...</p>
      ) : questions.length === 0 ? (
        <p className="text-gray-500">Chưa có câu hỏi nào.</p>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="bg-white p-4 rounded shadow flex justify-between gap-4">
              <div>
                <p className="font-semibold">
                  Câu {idx + 1}: {q.content}
                </p>
                <p className="text-xs text-gray-500 mt-1">Loại: {q.type}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => startEdit(q)}
                  className="bg-yellow-500 text-white px-3 py-1 rounded text-sm"
                >
                  Sửa
                </button>
                <button
                  onClick={() => handleDelete(q.id)}
                  className="bg-red-600 text-white px-3 py-1 rounded text-sm"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}