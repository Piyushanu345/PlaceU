import { cn } from "@/lib/utils/cn";
import { cleanUrl, type ResumeSections, type TemplateId } from "./types";

/** HTML live preview. Mirrors the PDF layout closely. */
export function ResumePreview({ sections: s, template }: { sections: ResumeSections; template: TemplateId }) {
  const p = s.personal;
  const accent = template === "modern" ? "text-[#5b3df5]" : "text-black";
  const heading = cn(
    "mt-3 mb-1 border-b pb-0.5 text-[11px] font-bold tracking-wider uppercase",
    template === "classic" && "font-serif border-black text-black",
    template === "modern" && "border-[#5b3df5]/40 text-[#5b3df5]",
    template === "compact" && "mt-2 border-black text-black",
  );
  const contact = [p.email, p.phone, p.location, p.linkedin && cleanUrl(p.linkedin), p.github && cleanUrl(p.github), p.website && cleanUrl(p.website)].filter(Boolean);
  const bulletList = (items: { id: string; text: string }[]) =>
    items.filter((b) => b.text.trim()).length > 0 && (
      <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
        {items.filter((b) => b.text.trim()).map((b) => (
          <li key={b.id}>{b.text}</li>
        ))}
      </ul>
    );

  return (
    <div className={cn("mx-auto aspect-[1/1.414] w-full max-w-[640px] overflow-hidden bg-white p-[6%] text-black shadow-xl ring-1 ring-black/5", template === "compact" ? "text-[9px] leading-snug" : "text-[10px] leading-normal")}>
      <div className={cn(template === "modern" ? "text-left" : "text-center")}>
        <h2 className={cn("text-[20px] font-bold", template === "classic" && "font-serif", accent)}>{p.fullName || "Your Name"}</h2>
        {contact.length > 0 && <p className="mt-0.5 text-[9px] text-neutral-600">{contact.join("  •  ")}</p>}
      </div>
      {p.summary && (
        <>
          <h3 className={heading}>Summary</h3>
          <p>{p.summary}</p>
        </>
      )}
      {s.education.length > 0 && (
        <>
          <h3 className={heading}>Education</h3>
          {s.education.map((e) => (
            <div key={e.id} className="mb-1 flex justify-between gap-2">
              <div>
                <p className="font-semibold">{e.institution}</p>
                <p>{[e.degree, e.field].filter(Boolean).join(", ")}{e.score && ` · ${e.score}`}</p>
              </div>
              <p className="shrink-0 text-neutral-600">{[e.startYear, e.endYear].filter(Boolean).join(" – ")}</p>
            </div>
          ))}
        </>
      )}
      {s.experience.length > 0 && (
        <>
          <h3 className={heading}>Experience</h3>
          {s.experience.map((e) => (
            <div key={e.id} className="mb-1.5">
              <div className="flex justify-between gap-2">
                <p>
                  <span className="font-semibold">{e.role}</span>
                  {e.company && `, ${e.company}`}
                  {e.location && <span className="text-neutral-600"> · {e.location}</span>}
                </p>
                <p className="shrink-0 text-neutral-600">{[e.start, e.end].filter(Boolean).join(" – ")}</p>
              </div>
              {bulletList(e.bullets)}
            </div>
          ))}
        </>
      )}
      {s.projects.length > 0 && (
        <>
          <h3 className={heading}>Projects</h3>
          {s.projects.map((pr) => (
            <div key={pr.id} className="mb-1.5">
              <div className="flex justify-between gap-2">
                <p>
                  <span className="font-semibold">{pr.name}</span>
                  {pr.techStack && <span className="text-neutral-600"> | {pr.techStack}</span>}
                </p>
                {pr.link && <p className="shrink-0 truncate text-neutral-600">{cleanUrl(pr.link)}</p>}
              </div>
              {bulletList(pr.bullets)}
            </div>
          ))}
        </>
      )}
      {s.skills.some((k) => k.items.trim()) && (
        <>
          <h3 className={heading}>Skills</h3>
          {s.skills.filter((k) => k.items.trim()).map((k) => (
            <p key={k.id}>
              {k.category && <span className="font-semibold">{k.category}: </span>}
              {k.items}
            </p>
          ))}
        </>
      )}
      {s.achievements.some((a) => a.text.trim()) && (
        <>
          <h3 className={heading}>Achievements</h3>
          {bulletList(s.achievements)}
        </>
      )}
      {s.certifications.length > 0 && (
        <>
          <h3 className={heading}>Certifications</h3>
          {s.certifications.map((c) => (
            <p key={c.id}>
              <span className="font-semibold">{c.name}</span>
              {c.issuer && `, ${c.issuer}`}
              {c.year && <span className="text-neutral-600"> ({c.year})</span>}
            </p>
          ))}
        </>
      )}
    </div>
  );
}
