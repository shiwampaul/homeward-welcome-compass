export function BrowseHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-3xl font-semibold text-balance md:text-4xl">{title}</h1>
      <p className="leading-relaxed text-muted-foreground text-pretty">{subtitle}</p>
    </div>
  )
}
