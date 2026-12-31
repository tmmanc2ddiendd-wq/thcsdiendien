import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

function checkKey(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  return Boolean(process.env.AI_API_KEY && key === process.env.AI_API_KEY)
}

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

  if (role) query = query.eq('role', role)
  if (className) query = query.eq('class_name', className)
  if (keyword) {
    query = query.or(`full_name.ilike.%${keyword}%,email.ilike.%${keyword}%`)
  }

  const { data, error } = await query
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ users: data || [] })
}

export async function POST(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const fullName = body?.full_name ? String(body.full_name).trim() : ''
  const email = body?.email ? String(body.email).trim() : ''
  const role = body?.role ? String(body.role).trim() : 'student'
  const password = body?.password ? String(body.password).trim() : '123456'
  const className = body?.class_name ? String(body.class_name).trim() : ''

  if (!fullName) {
    return NextResponse.json({ error: 'Thiếu full_name' }, { status: 400 })
  }

  const payload = {
    full_name: fullName,
    email: email || null,
    role,
    password,
    class_name: className || null,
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

export async function PUT(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const id = body?.id ? String(body.id) : ''
  if (!id) {
    return NextResponse.json({ error: 'Thiếu id người dùng' }, { status: 400 })
  }

  const updateData: Record<string, string | null> = {}

  if (body.full_name !== undefined) {
    const v = String(body.full_name).trim()
    if (!v) return NextResponse.json({ error: 'full_name không được trống' }, { status: 400 })
    updateData.full_name = v
  }
  if (body.email !== undefined) {
    const v = body.email ? String(body.email).trim() : ''
    updateData.email = v || null
  }
  if (body.role !== undefined) {
    updateData.role = String(body.role).trim()
  }
  if (body.password !== undefined) {
    const v = body.password ? String(body.password).trim() : ''
    updateData.password = v || '123456'
  }
  if (body.class_name !== undefined) {
    const v = body.class_name ? String(body.class_name).trim() : ''
    updateData.class_name = v || null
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

export async function DELETE(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  let id = searchParams.get('id')

  if (!id) {
    try {
      const body = await req.json()
      id = body?.id ? String(body.id) : null
    } catch {
      id = null
    }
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