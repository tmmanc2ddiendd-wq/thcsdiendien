'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, type AuthUser } from '@/lib/auth'

type UserItem = {
  id: string
  full_name: string
  email: string | null
  role: string
  class_name: string | null
}

type Assignment = {
  id: string
  user_id: string
  student_name: string
  exam_name: string
  created_at: string
}

export default function AssignmentsPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [checked, setChecked] = useState(false)

  const [examList, setExamList] = useState<string[]>([])
  const [students, setStudents] = useState<UserItem[]>([])
  const [classList, setClassList] = useState<string[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)

  // Chế độ phân công: theo lớp hoặc từng học sinh
  const [assignMode, setAssignMode] = useState<'class' | 'student'>('class')
  const [selectedExam, setSelectedExam] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [saving, setSaving] = useState(false)

  // Bộ lọc danh sách đã phân công
  const [filterExam, setFilterExam] = useState('ALL')
  const [filterClass, setFilterClass] = useState('ALL')

  async function loadData() {
    setLoading(true)

    const [qRes, uRes, aRes] = await Promise.all([
      supabase.from('questions').select('exam_name'),
      supabase.from('users').select('*').eq('role', 'student'),
      supabase
        .from('exam_assignments')
        .select('*')
        .order('exam_name', { ascending: true })
        .order('student_name', { ascending: true }),
    ])

    if (qRes.data) {
      const exams = Array.from(
        new Set(qRes.data.map((q: any) => q.exam_name || 'Kỳ thi chung'))
      ).filter(Boolean) as string[]
      setExamList(exams)
      if (exams.length > 0 && !selectedExam) setSelectedExam(exams[0])
    }

    if (uRes.data) {
      const list: UserItem[] = uRes.data
      setStudents(list)

      const classes = Array.from(
        new Set(
          list
            .map((s) => s.class_name?.trim())
            .filter((c): c is string => Boolean(c))
        )
      ).sort()
      setClassList(classes)
      if (classes.length > 0 && !selectedClass) setSelectedClass(classes[0])
      if (list.length > 0 && !selectedStudentId) setSelectedStudentId(list[0].id)
    }

    if (aRes.data) setAssignments(aRes.data)

    setLoading(false)
  }

  useEffect(() => {
    setCurrentUser(getCurrentUser())
    setChecked(true)
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (checked && currentUser?.role === 'student') {
    return (
      <main className="min-h-screen p-8 bg-gray-50 text-center">
        <h1 className="text-xl font-bold text-red-600 mb-4">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mb-4">
          Chỉ Giáo viên hoặc Quản trị viên mới được phân công học sinh vào kỳ thi.
        </p>
        <a href="/" className="text-blue-600 underline">
          ← Về trang chủ
        </a>
      </main>
    )
  }

  function getStudentClass(studentId: string): string {
    const st = students.find((s) => s.id === studentId)
    return st?.class_name?.trim() || 'Chưa xếp lớp'
  }

  async function handleAssignByClass(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedExam) {
      alert('Chưa có kỳ thi để chọn!')
      return
    }
    if (!selectedClass) {
      alert('Chưa có nhóm/lớp nào được tạo. Hãy nhờ Admin vào Quản lý người dùng để gán lớp cho học sinh trước.')
      return
    }

    const classStudents = students.filter(
      (s) => (s.class_name?.trim() || 'Chưa xếp lớp') === selectedClass
    )

    if (classStudents.length === 0) {
      alert('Lớp này chưa có học sinh!')
      return
    }

    const alreadyAssignedUserIds = new Set(
      assignments
        .filter((a) => a.exam_name === selectedExam)
        .map((a) => a.user_id)
    )

    const toInsert = classStudents
      .filter((s) => !alreadyAssignedUserIds.has(s.id))
      .map((s) => ({
        user_id: s.id,
        student_name: s.full_name,
        exam_name: selectedExam,
      }))

    if (toInsert.length === 0) {
      alert('Cả lớp này đã được phân công vào kỳ thi này rồi!')
      return
    }

    setSaving(true)
    const { error } = await supabase.from('exam_assignments').insert(toInsert)
    setSaving(false)

    if (error) {
      alert('Lỗi khi phân công lớp: ' + error.message)
    } else {
      alert(
        `Đã phân công ${toInsert.length} học sinh lớp "${selectedClass}" vào kỳ thi "${selectedExam}".` +
          (classStudents.length - toInsert.length > 0
            ? ` (${classStudents.length - toInsert.length} em đã có sẵn)`
            : '')
      )
      await loadData()
    }
  }

  async function handleAssignSingle(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedExam) {
      alert('Chưa có kỳ thi để chọn!')
      return
    }
    if (!selectedStudentId) {
      alert('Vui lòng chọn học sinh!')
      return
    }

    const student = students.find((s) => s.id === selectedStudentId)
    if (!student) {
      alert('Không tìm thấy học sinh!')
      return
    }

    setSaving(true)
    const { error } = await supabase.from('exam_assignments').insert({
      user_id: student.id,
      student_name: student.full_name,
      exam_name: selectedExam,
    })
    setSaving(false)

    if (error) {
      if (error.code === '23505') {
        alert('Học sinh này đã được phân công vào kỳ thi này rồi!')
      } else {
        alert('Lỗi khi phân công: ' + error.message)
      }
    } else {
      await loadData()
    }
  }

  async function handleRemove(id: string) {
    if (!confirm('Bỏ phân công học sinh khỏi kỳ thi này?')) return
    const { error } = await supabase
      .from('exam_assignments')
      .delete()
      .eq('id', id)
    if (error) alert('Lỗi khi xóa phân công: ' + error.message)
    else await loadData()
  }

  async function handleRemoveClassFromExam() {
    if (filterExam === 'ALL' || filterClass === 'ALL') {
      alert('Hãy chọn cụ thể 1 Kỳ thi và 1 Nhóm/Lớp ở bộ lọc bên dưới trước khi bỏ phân công cả lớp.')
      return
    }
    if (!confirm(`Bỏ phân công cả lớp "${filterClass}" khỏi kỳ thi "${filterExam}"?`)) return

    const ids = students
      .filter((s) => (s.class_name?.trim() || 'Chưa xếp lớp') === filterClass)
      .map((s) => s.id)

    if (ids.length === 0) {
      alert('Lớp này không có học sinh!')
      return
    }

    const { error } = await supabase
      .from('exam_assignments')
      .delete()
      .eq('exam_name', filterExam)
      .in('user_id', ids)

    if (error) {
      alert('Lỗi khi bỏ phân công lớp: ' + error.message)
    } else {
      await loadData()
    }
  }

  const filterClassOptions = Array.from(
    new Set([
      ...classList,
      ...students
        .filter((s) => !s.class_name?.trim())
        .map(() => 'Chưa xếp lớp'),
    ])
  )

  const filteredAssignments = assignments.filter((a) => {
    const okExam = filterExam === 'ALL' || a.exam_name === filterExam
    const stClass = getStudentClass(a.user_id)
    const okClass = filterClass === 'ALL' || stClass === filterClass
    return okExam && okClass
  })

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-teal-700 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
          <a href="/" className="font-bold text-sm sm:text-base hover:underline">
            ← Trang chủ
          </a>
          <span className="font-extrabold text-sm sm:text-base truncate">
            Hệ thống kiểm tra Online_BLSoft
          </span>
          <div className="flex gap-3 text-xs sm:text-sm">
            <a href="/admin" className="underline">Câu hỏi</a>
            <a href="/stats" className="underline">Thống kê</a>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-xl sm:text-2xl font-extrabold text-teal-700 mb-2">
          Phân công học sinh vào kỳ thi
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          Phân công theo cả Nhóm/Lớp hoặc từng học sinh. Học sinh chỉ thấy các kỳ thi được phân công.
        </p>

        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-slate-200 mb-8 space-y-4">
          <div className="flex gap-2 border-b pb-3">
            <button
              type="button"
              onClick={() => setAssignMode('class')}
              className={`px-4 py-2 rounded-lg text-sm font-bold ${
                assignMode === 'class'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Phân công theo Nhóm/Lớp
            </button>
            <button
              type="button"
              onClick={() => setAssignMode('student')}
              className={`px-4 py-2 rounded-lg text-sm font-bold ${
                assignMode === 'student'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Phân công từng Học sinh
            </button>
          </div>

          {assignMode === 'class' ? (
            <form onSubmit={handleAssignByClass} className="space-y-4">
              <h2 className="font-bold text-lg text-slate-800">
                Gán cả Nhóm/Lớp vào kỳ thi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Chọn Kỳ thi / Bài kiểm tra:
                  </label>
                  <select
                    className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
                    value={selectedExam}
                    onChange={(e) => setSelectedExam(e.target.value)}
                  >
                    {examList.length === 0 ? (
                      <option value="">Chưa có kỳ thi nào</option>
                    ) : (
                      examList.map((ex) => (
                        <option key={ex} value={ex}>{ex}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Chọn Nhóm/Lớp:
                  </label>
                  <select
                    className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                  >
                    {classList.length === 0 ? (
                      <option value="">Chưa có lớp (hãy gán lớp cho học sinh)</option>
                    ) : (
                      classList.map((c) => (
                        <option key={c} value={c}>Lớp {c}</option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || examList.length === 0 || classList.length === 0}
                className="w-full sm:w-auto bg-teal-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-teal-700 text-base disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : 'Phân công cả lớp vào kỳ thi'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAssignSingle} className="space-y-4">
              <h2 className="font-bold text-lg text-slate-800">
                Gán từng Học sinh vào kỳ thi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Chọn Kỳ thi / Bài kiểm tra:
                  </label>
                  <select
                    className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
                    value={selectedExam}
                    onChange={(e) => setSelectedExam(e.target.value)}
                  >
                    {examList.length === 0 ? (
                      <option value="">Chưa có kỳ thi nào</option>
                    ) : (
                      examList.map((ex) => (
                        <option key={ex} value={ex}>{ex}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Chọn Học sinh:
                  </label>
                  <select
                    className="border border-slate-300 p-3 rounded-lg w-full text-base bg-white"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                  >
                    {students.length === 0 ? (
                      <option value="">Chưa có học sinh trong hệ thống</option>
                    ) : (
                      students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name}
                          {s.class_name?.trim() ? ` - Lớp ${s.class_name}` : ' - Chưa xếp lớp'}
                          {s.email ? ` (${s.email})` : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || examList.length === 0 || students.length === 0}
                className="w-full sm:w-auto bg-teal-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-teal-700 text-base disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : 'Phân công học sinh này'}
              </button>
            </form>
          )}

          {students.length === 0 && (
            <p className="text-sm text-amber-600">
              Chưa có học sinh nào. Hãy nhờ Admin vào mục “Quản lý người dùng” để tạo tài khoản học sinh và gán lớp trước.
            </p>
          )}
        </div>

        {/* DANH SÁCH ĐÃ PHÂN CÔNG */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
          <h2 className="text-lg sm:text-xl font-bold">
            Danh sách đã phân công ({filteredAssignments.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="border border-slate-300 p-2 rounded-lg text-sm bg-white"
              value={filterExam}
              onChange={(e) => setFilterExam(e.target.value)}
            >
              <option value="ALL">Tất cả kỳ thi</option>
              {examList.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>

            <select
              className="border border-slate-300 p-2 rounded-lg text-sm bg-white"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="ALL">Tất cả lớp</option>
              {filterClassOptions.map((c) => (
                <option key={c} value={c}>{c === 'Chưa xếp lớp' ? c : `Lớp ${c}`}</option>
              ))}
            </select>

            {filterExam !== 'ALL' && filterClass !== 'ALL' && (
              <button
                onClick={handleRemoveClassFromExam}
                className="bg-red-600 text-white px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold"
              >
                Bỏ cả lớp khỏi kỳ thi
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <p className="text-gray-500">Đang tải dữ liệu...</p>
        ) : filteredAssignments.length === 0 ? (
          <p className="text-gray-500">Chưa có học sinh nào được phân công.</p>
        ) : (
          <div className="space-y-3">
            {filteredAssignments.map((a) => (
              <div
                key={a.id}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="inline-block bg-teal-100 text-teal-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                      {a.exam_name}
                    </span>
                    <span className="inline-block bg-purple-100 text-purple-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                      {getStudentClass(a.user_id) === 'Chưa xếp lớp'
                        ? 'Chưa xếp lớp'
                        : `Lớp ${getStudentClass(a.user_id)}`}
                    </span>
                  </div>
                  <p className="font-bold text-slate-800">{a.student_name}</p>
                </div>
                <button
                  onClick={() => handleRemove(a.id)}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold self-end sm:self-center shrink-0"
                >
                  Bỏ phân công
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}