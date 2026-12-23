import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import { Briefcase, GraduationCap, Loader2, LocateFixed, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import type { Country, Profile, UserType } from '@/lib/types'
import { APP_LANGUAGES, COMMON_LANGUAGES } from '@/lib/languages'
import { saveProfileFn } from '@/lib/homeward.functions'
import { validateProfile, type FieldErrors } from '@/lib/profile-schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CountryCombobox } from './country-combobox'
import { cn } from '@/lib/utils'

type Props = {
  countries: Country[]
  email: string
  initial?: Profile | null
  defaultName?: string
  submitLabel: string
  onSaved?: (created: boolean) => void
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string | undefined
  hint?: string | undefined
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export function ProfileForm({ countries, email, initial, defaultName, submitLabel, onSaved }: Props) {
  const queryClient = useQueryClient()
  const save = useServerFn(saveProfileFn)
  const mutation = useMutation({ mutationFn: save })
  const pending = mutation.isPending
  const [errors, setErrors] = useState<FieldErrors>({})
  const [fullName, setFullName] = useState(initial?.full_name ?? defaultName ?? '')
  const [mobileNumber, setMobileNumber] = useState(initial?.mobile_number ?? '')
  const [homeCountryId, setHomeCountryId] = useState(initial?.home_country_id ?? '')
  const [destinationCountryId, setDestinationCountryId] = useState(initial?.destination_country_id ?? '')
  const [currentCity, setCurrentCity] = useState(initial?.current_city ?? '')
  const [userType, setUserType] = useState<UserType>(initial?.user_type ?? 'student')
  const [organization, setOrganization] = useState(initial?.university_name ?? initial?.company_name ?? '')
  const [languages, setLanguages] = useState<string[]>(initial?.languages ?? ['English'])
  const [customLanguage, setCustomLanguage] = useState('')
  const [preferredLanguage, setPreferredLanguage] = useState<string>(initial?.preferred_language ?? 'English')
  const [orgPoint, setOrgPoint] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(false)

  function toggleLanguage(lang: string) {
    setLanguages((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]))
  }

  function addCustomLanguage() {
    const lang = customLanguage.trim()
    if (lang && !languages.includes(lang)) setLanguages((prev) => [...prev, lang])
    setCustomLanguage('')
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error('Location is not available in this browser.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrgPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocating(false)
        toast.success('Location captured')
      },
      () => {
        setLocating(false)
        toast.error("We couldn't read your location. We'll find it from the address instead.")
      },
    )
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const input = {
      fullName,
      mobileNumber,
      homeCountryId,
      destinationCountryId,
      currentCity,
      userType,
      organization,
      languages,
      preferredLanguage,
      orgLat: orgPoint?.lat ?? null,
      orgLng: orgPoint?.lng ?? null,
    }
    const checked = validateProfile(input)
    if (!checked.success) {
      setErrors(checked.fieldErrors)
      toast.error('Please fix the highlighted fields.')
      return
    }
    mutation.mutate(
      { data: input },
      {
        onSuccess: async (result) => {
          if (!result.ok) {
            setErrors(result.fieldErrors)
            toast.error(result.error)
            return
          }
          setErrors({})
          await queryClient.invalidateQueries({ queryKey: ['profile'] })
          await queryClient.invalidateQueries({ queryKey: ['listings'] })
          toast.success('Profile saved')
          onSaved?.(result.created)
        },
        onError: () => toast.error('We could not save your profile. Please try again.'),
      },
    )
  }

  const allLanguageOptions = [...new Set([...COMMON_LANGUAGES, ...languages])]
  const orgLabel = userType === 'student' ? 'University name' : 'Company name'

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8" noValidate>
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">About you</legend>
        <Field id="fullName" label="Full name" error={errors.fullName}>
          <Input
            id="fullName"
            className="h-11"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            aria-invalid={!!errors.fullName || undefined}
            required
          />
        </Field>
        <Field id="email" label="Email address" hint="Verified when you signed in.">
          <Input id="email" className="h-11" value={email} readOnly disabled />
        </Field>
        <Field
          id="mobileNumber"
          label="Mobile number (WhatsApp)"
          error={errors.mobileNumber}
          hint="Include your country code, e.g. +491701234567."
        >
          <Input
            id="mobileNumber"
            className="h-11"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+49 170 1234567"
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value.replace(/[\s-]/g, ''))}
            aria-invalid={!!errors.mobileNumber || undefined}
            required
          />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">Your move</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="homeCountry" label="Home country" error={errors.homeCountryId}>
            <CountryCombobox
              id="homeCountry"
              countries={countries}
              value={homeCountryId}
              onChange={setHomeCountryId}
              invalid={!!errors.homeCountryId}
            />
          </Field>
          <Field id="destinationCountry" label="Country you live in now" error={errors.destinationCountryId}>
            <CountryCombobox
              id="destinationCountry"
              countries={countries}
              value={destinationCountryId}
              onChange={setDestinationCountryId}
              invalid={!!errors.destinationCountryId}
            />
          </Field>
        </div>
        <Field id="currentCity" label="Current city" error={errors.currentCity}>
          <Input
            id="currentCity"
            className="h-11"
            value={currentCity}
            onChange={(e) => setCurrentCity(e.target.value)}
            autoComplete="address-level2"
            aria-invalid={!!errors.currentCity || undefined}
            required
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium" id="userType-label">
            I am a
          </span>
          <div role="radiogroup" aria-labelledby="userType-label" className="grid grid-cols-2 gap-3">
            {(
              [
                { value: 'student', label: 'Student', Icon: GraduationCap },
                { value: 'worker', label: 'Worker', Icon: Briefcase },
              ] as const
            ).map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={userType === value}
                onClick={() => setUserType(value)}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-4 text-left font-medium transition-colors',
                  userType === value
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border bg-card hover:bg-muted',
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <Field
          id="organization"
          label={orgLabel}
          error={errors.organization}
          hint="We use its location to sort rooms and places by distance."
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="organization"
              className="h-11 flex-1"
              value={organization}
              onChange={(e) => {
                setOrganization(e.target.value)
                setOrgPoint(null)
              }}
              placeholder={userType === 'student' ? 'e.g. TU Berlin' : 'e.g. Siemens AG'}
              aria-invalid={!!errors.organization || undefined}
              required
            />
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={useCurrentLocation}
              disabled={locating}
            >
              {locating ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="size-4" aria-hidden="true" />
              )}
              {orgPoint ? 'Location set' : "I'm there now"}
            </Button>
          </div>
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">Languages</legend>
        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium" id="languages-label">
            Languages you speak
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="languages-label">
            {allLanguageOptions.map((lang) => {
              const active = languages.includes(lang)
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleLanguage(lang)}
                  className={cn(
                    'flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-colors',
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card hover:bg-muted',
                  )}
                >
                  {lang}
                  {active && <X className="size-3.5" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2">
            <Input
              aria-label="Add another language"
              placeholder="Add another language"
              className="h-10"
              value={customLanguage}
              onChange={(e) => setCustomLanguage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                  e.preventDefault()
                  addCustomLanguage()
                }
              }}
            />
            <Button type="button" variant="outline" className="h-10" onClick={addCustomLanguage}>
              <Plus className="size-4" aria-hidden="true" />
              Add
            </Button>
          </div>
          {errors.languages && <p className="text-sm text-destructive">{errors.languages}</p>}
        </div>

        <Field id="preferredLanguage" label="App language">
          <Select value={preferredLanguage} onValueChange={(v) => v && setPreferredLanguage(v)}>
            <SelectTrigger id="preferredLanguage" className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APP_LANGUAGES.map((lang) => (
                <SelectItem key={lang} value={lang}>
                  {lang}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </fieldset>

      <Button type="submit" size="lg" className="h-12 text-base" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {submitLabel}
      </Button>
    </form>
  )
}
