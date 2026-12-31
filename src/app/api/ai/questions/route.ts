import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

function checkKey(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  if (!process.env.AI_API_KEY || key !== process.env.AI_API_KEY) {
    return false
  }
  return true
}

// Lấy danh sách câu hỏi (có thể lọc ?exam_name=...)
export async function GET(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const examName = searchParams.get('exam_name')

  let query = supabase.from('questions').select('*')
  if (examName) query = query.eq('exam_name', examName)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ questions: data })
}

// Thêm câu hỏi mới
export async function POST(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const { content, type, options, correct_answer, exam_name } = body

  if (!content || !type) {
    return NextResponse.json({ error: 'Thiếu content hoặc type' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('questions')
    .insert({
      content,
      type,
      options,
      correct_answer,
      exam_name: exam_name?.trim() || 'Kỳ thi chung',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Đã thêm câu hỏi', question: data })
}

// Sửa câu hỏi
export async function PUT(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const { id, content, type, options, correct_answer, exam_name } = body

  if (!id) {
    return NextResponse.json({ error: 'Thiếu id câu hỏi' }, { status: 400 })
  }

  const updateData: any = {}
  if (content !== undefined) updateData.content = content
  if (type !== undefined) updateData.type = type
  if (options !== undefined) updateData.options = options
  if (correct_answer !== undefined) updateData.correct_answer = correct_answer
  if (exam_name !== undefined) updateData.exam_name = exam_name

  const { data, error } = await supabase
    .from('questions')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Đã sửa câu hỏi', question: data })
}

// Xóa câu hỏi
export async function DELETE(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  let id = searchParams.get('id')

  if (!id) {
    try {
      const body = await req.json()
      id = body.id
    } catch {}
  }

  if (!id) {
    return NextResponse.json({ error: 'Thiếu id câu hỏi' }, { status: 400 })
  }

  const { error } = await supabase.from('questions').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Đã xóa câu hỏi', id })
}