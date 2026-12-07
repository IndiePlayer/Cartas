import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all application request paths, but skip Next.js internal endpoints
     * and static assets so proxy session refresh does not intercept dev HMR.
     * - favicon.ico (favicon file)
     * - public assets
     */
    '/((?!_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
