type Props = {
  text: string;
  reverse?: boolean;
  className?: string;
  sep?: string;
};

export function Marquee({ text, reverse = false, className = "", sep = "✦" }: Props) {
  return (
    <div aria-hidden="true" className="marquee">
      <div className={`marquee-track ${reverse ? "marquee-reverse" : ""} ${className}`}>
        {Array.from({ length: 4 }).map((_, i) => (
          <span key={i} className="flex shrink-0 items-center gap-5 pr-5 whitespace-nowrap">
            <span>{text}</span>
            <span className="text-[0.55em]">{sep}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
