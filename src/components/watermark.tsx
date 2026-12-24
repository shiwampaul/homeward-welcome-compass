/** A faint globe with flight routes behind every page. Decorative only. */
export function Watermark() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden text-primary">
      <svg
        viewBox="0 0 600 600"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="absolute -right-40 -bottom-48 size-[44rem] opacity-[0.13] md:-right-24 md:-bottom-40 md:size-[56rem]"
      >
        <circle cx="300" cy="300" r="250" />
        <ellipse cx="300" cy="300" rx="250" ry="95" />
        <ellipse cx="300" cy="300" rx="250" ry="180" />
        <ellipse cx="300" cy="300" rx="95" ry="250" />
        <ellipse cx="300" cy="300" rx="180" ry="250" />
        <path d="M50 300h500M300 50v500" />
        <path d="M95 400C170 150 400 90 520 215" strokeWidth="4" strokeDasharray="4 14" strokeLinecap="round" />
        <circle cx="95" cy="400" r="10" fill="currentColor" />
        <path d="M520 215l-34-4 22 26z" fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        className="absolute -top-10 -left-16 size-72 opacity-[0.1]"
      >
        <circle cx="100" cy="100" r="80" />
        <circle cx="100" cy="100" r="64" strokeDasharray="2 10" strokeLinecap="round" />
        <path d="M134 66l-22 46-46 22 22-46z" />
        <circle cx="100" cy="100" r="5" fill="currentColor" />
      </svg>
    </div>
  );
}
