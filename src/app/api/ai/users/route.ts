import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

function checkKey(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  if (!process.env.AI_API_KEY || key !== process.env.AI_API_KEY) {
    return false
  }
  return true
}

// Lấy danh sách người dùng
export async function GET(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ users: data })
}

// Thêm người dùng
export async function POST(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const { full_name, email, role } = body

  if (!full_name) {
    return NextResponse.json({ error: 'Thiếu full_name' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('users')
    .insert({
      full_name,
      email: email || null,
      role: role || 'student',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Đã thêm người dùng', user: data })
}

// Sửa người dùng
export async function PUT(req: NextRequest) {
  if (!checkKey(req)) {
    return NextResponse.json({ error: 'Sai hoặc thiếu API Key' }, { status: 401 })
  }

  const body = await req.json()
  const { id, full_name, email, role } = body

  if (!id) {
    return NextResponse.json({ error: 'Thiếu id người dùng' }, { status: 400 })
  }

  const updateData: any = {}
  if (full_name !== undefined) updateData.full_name = full_name
  if (email !== undefined) updateData.email = email
  if (role !== undefined) updateData.role = role

  const { data, error } = await supabase
    .from('users')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Đã sửa người dùng', user: data })
}

// Xóa người dùng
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
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Đã xóa người dùng', id })
}