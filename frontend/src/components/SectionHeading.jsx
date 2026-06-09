export default function SectionHeading({ eyebrow, title, subtitle, align = "left", size = "default" }) {
  return (
    <div className={`section-heading ${align === "center" ? "has-text-centered" : ""} ${size === "compact" ? "is-compact" : ""}`}>
      {eyebrow ? <span className="section-eyebrow">{eyebrow}</span> : null}
      <h2 className="title is-2 section-title">{title}</h2>
      {subtitle ? <p className="section-subtitle">{subtitle}</p> : null}
    </div>
  );
}
