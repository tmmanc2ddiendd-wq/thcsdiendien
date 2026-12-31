import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

function checkKey(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  if (!process.env.AI_API_KEY || key !== process.env.AI_API_KEY) {
    return false
  }
  return true
}

// ==========================================
// GET: Lấy danh sách người dùng (có lọc)
// Ví dụ: /api/ai/users?role=student&class_name=10A1&keyword=Nguyen
// ==========================================
export async function GET(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const role = searchParams.get('role')
  const className = searchParams.get('class_name')
  const keyword = searchParams.get('keyword')

  let query = supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })

  if (role) {
    query = query.eq('role', role)
  }
  if (className) {
    query = query.eq('class_name', className)
  }
  if (keyword) {
    query = query.or(
      `full_name.ilike.%${keyword}%,email.ilike.%${keyword}%`
    )
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ users: data || [] })
}

// ==========================================
// POST: Thêm người dùng mới
// ==========================================
export async function POST(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const { full_name, email, role, password, class_name } = body

  if (!full_name || !String(full_name).trim()) {
    return NextResponse.json({ error: 'Thiếu full_name' }, { status: 400 })
  }

  const payload = {
    full_name: String(full_name).trim(),
    email: email && String(email).trim() ? String(email).trim() : null,
    role: role || 'student',
    password: password && String(password).trim() ? String(password).trim() : '123456',
    class_name: class_name && String(class_name).trim() ? String(class_name).trim() : null,
  }

  const { data, error } = await supabase
    .from('users')
    .insert(payload)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ message: 'Đã thêm người dùng', user: data })
}

// ==========================================
// PUT: Sửa thông tin người dùng theo ID
// ==========================================
export async function PUT(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const { id, full_name, email, role, password, class_name } = body

  if (!id) {
    return NextResponse.json({ error: 'Thiếu id người dùng' }, { status: 400 })
  }

  const updateData: Record<string, any> = {}

  if (full_name !== undefined) {
    if (!String(full_name).trim()) {
      return NextResponse.json({ error: 'full_name không được để trống' }, { status: 400 })
    }
    updateData.full_name = String(full_name).trim()
  }
  if (email !== undefined) {
    updateData.email = email && String(email).trim() ? String(email).trim() : null
  }
  if (role !== undefined) {
    updateData.role = role
  }
  if (password !== undefined) {
    updateData.password = password && String(password).trim() ? String(password).trim() : '123456'
  }
  if (class_name !== undefined) {
    updateData.class_name = class_name && String(class_name).trim() ? String(class_name).trim() : null
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: 'Không có trường nào để cập nhật' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('users')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ message: 'Đã sửa người dùng', user: data })
}

// ==========================================
// DELETE: Xóa người dùng theo ID
// Hỗ trợ ?id=... hoặc body JSON { "id": "..." }
// ==========================================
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
    return NextResponse.json({ error: 'Thiếu id người dùng' }, { status: 400 })
  }

  const { error } = await supabase.from('users').delete().eq('id', id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ message: 'Đã xóa người dùng', id })
}