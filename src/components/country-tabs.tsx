import { Link } from "@tanstack/react-router";
import type { Contact } from "@/lib/country.server";

export function CountryTabs() {
  const tab = "rounded-lg px-4 py-2 font-medium text-muted-foreground";
  const active = { className: "bg-card text-foreground shadow-sm" };
  return (
    <nav aria-label="My country" className="flex w-fit rounded-xl bg-muted p-1 text-sm">
      <Link to="/benefits" className={tab} activeProps={active}>
        Your benefits
      </Link>
      <Link to="/rules" className={tab} activeProps={active}>
        Rules and limits
      </Link>
    </nav>
  );
}

export function verifiedLabel(date: string | null) {
  return date
    ? `Last verified ${new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
    : "Not yet verified";
}

export function SourceLine({ url, verified }: { url: string | null; verified: string | null }) {
  return (
    <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
      <span>{verifiedLabel(verified)}</span>
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
          Official source
        </a>
      )}
    </p>
  );
}

export function Contacts({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="contacts-heading">
      <h2 id="contacts-heading" className="text-lg font-semibold">
        Embassy and emergency contacts
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {contacts.map((c) => (
          <li key={c.id} className="flex flex-col gap-1 rounded-2xl bg-secondary p-4">
            <span className="font-medium">{c.title}</span>
            {c.details && <span className="text-sm text-muted-foreground">{c.details}</span>}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="font-mono text-lg font-semibold text-primary">
                {c.phone}
              </a>
            )}
            {c.url && (
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline-offset-4 hover:underline">
                Visit website
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
