import { Link } from '@tanstack/react-router'
import { BadgeCheck, Plane, ShieldAlert } from 'lucide-react'
import type { Profile } from '@/lib/types'

export function RouteCard({ profile, org }: { profile: Profile; org: string }) {
  const firstName = profile.full_name.split(' ')[0]

  return (
    <section
      aria-label="Your journey"
      className="flex flex-col panel-primary overflow-hidden rounded-3xl bg-primary text-primary-foreground md:flex-row"
    >
      <div className="flex flex-1 flex-col gap-6 p-6 md:p-8">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-primary-foreground/70">Welcome back,</p>
          <h1 className="text-3xl font-semibold md:text-4xl">{firstName}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="font-display text-5xl font-semibold leading-none md:text-6xl">{profile.home.code}</span>
            <span className="mt-1 text-sm text-primary-foreground/70">{profile.home.name}</span>
          </div>
          <div className="flex flex-1 items-center gap-2 text-accent" aria-hidden="true">
            <span className="h-px flex-1 border-t border-dashed border-primary-foreground/40" />
            <Plane className="size-5" />
            <span className="h-px flex-1 border-t border-dashed border-primary-foreground/40" />
          </div>
          <div className="flex flex-col items-end">
            <span className="font-display text-5xl font-semibold leading-none text-accent md:text-6xl">
              {profile.destination.code}
            </span>
            <span className="mt-1 text-sm text-primary-foreground/70">{profile.destination.name}</span>
          </div>
        </div>
        <p className="sr-only">
          From {profile.home.name} to {profile.destination.name}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-4 border-t border-dashed border-primary-foreground/30 p-6 text-sm md:w-72 md:grid-cols-1 md:border-t-0 md:border-l md:p-8">
        <div className="flex flex-col gap-0.5">
          <dt className="text-primary-foreground/60">City</dt>
          <dd className="font-medium">{profile.current_city}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-primary-foreground/60">{profile.user_type === 'student' ? 'University' : 'Workplace'}</dt>
          <dd className="font-medium">{org}</dd>
        </div>
        <div className="col-span-2 flex flex-col gap-0.5 md:col-span-1">
          <dt className="text-primary-foreground/60">Mobile</dt>
          <dd>
            {profile.mobile_verified ? (
              <span className="flex items-center gap-1 font-medium">
                <BadgeCheck className="size-4 text-accent" aria-hidden="true" /> Verified
              </span>
            ) : (
              <Link to="/profile" className="flex items-center gap-1 font-medium underline-offset-4 hover:underline">
                <ShieldAlert className="size-4 text-accent" aria-hidden="true" /> Not verified yet
              </Link>
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}
