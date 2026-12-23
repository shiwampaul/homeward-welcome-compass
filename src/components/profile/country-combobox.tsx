import { useState } from 'react'
import { ChevronsUpDown } from 'lucide-react'
import type { Country } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { cn } from '@/lib/utils'

export function CountryCombobox({
  id,
  countries,
  value,
  onChange,
  invalid,
}: {
  id: string
  countries: Country[]
  value: string
  onChange: (id: string) => void
  invalid?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = countries.find((c) => c.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          className={cn('h-11 w-full justify-between font-normal', !selected && 'text-muted-foreground')}
        >
          {selected ? selected.name : 'Search countries…'}
          <ChevronsUpDown className="size-4 opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder="Type a country…" />
          <CommandList>
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup>
              {countries.map((c) => (
                <CommandItem
                  key={c.id}
                  value={c.name}
                  data-checked={c.id === value}
                  onSelect={() => {
                    onChange(c.id)
                    setOpen(false)
                  }}
                >
                  <span className="w-7 font-mono text-xs text-muted-foreground">{c.code}</span>
                  {c.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
