import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isLoggedIn = Boolean(req.cookies.get('auth_user')?.value)

  // Nếu chưa đăng nhập và không phải đang ở trang /login thì chuyển về /login
  if (!isLoggedIn && pathname !== '/login') {
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Nếu đã đăng nhập mà vào /login thì chuyển về trang chủ
  if (isLoggedIn && pathname === '/login') {
    const url = req.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

// Không chặn file tĩnh và các API (để API cho AI vẫn hoạt động bình thường)
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
}