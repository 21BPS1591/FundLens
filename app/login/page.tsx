import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LoginForm } from '@/components/auth/LoginForm'

export const metadata = { title: 'Sign in — FundLens' }

export default async function LoginPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/watchlist')

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        FundLens provides analytics and research only. This is not investment advice.
      </p>
    </div>
  )
}
