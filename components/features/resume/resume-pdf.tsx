import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { cleanUrl, type ResumeSections, type TemplateId } from "./types";

function styles(t: TemplateId) {
  const accent = t === "modern" ? "#5b3df5" : "#000000";
  const base = t === "compact" ? 9 : 10;
  return StyleSheet.create({
    page: { padding: t === "compact" ? 28 : 36, fontSize: base, fontFamily: t === "classic" ? "Times-Roman" : "Helvetica", color: "#111", lineHeight: 1.35 },
    name: { fontSize: 20, fontFamily: t === "classic" ? "Times-Bold" : "Helvetica-Bold", color: accent, textAlign: t === "modern" ? "left" : "center" },
    contact: { fontSize: base - 1, color: "#555", marginTop: 2, textAlign: t === "modern" ? "left" : "center" },
    heading: { fontSize: base + 0.5, fontFamily: t === "classic" ? "Times-Bold" : "Helvetica-Bold", color: accent, textTransform: "uppercase", letterSpacing: 0.8, borderBottomWidth: 0.8, borderBottomColor: accent, paddingBottom: 1.5, marginTop: t === "compact" ? 7 : 10, marginBottom: 3 },
    row: { flexDirection: "row", justifyContent: "space-between" },
    bold: { fontFamily: t === "classic" ? "Times-Bold" : "Helvetica-Bold" },
    muted: { color: "#555" },
    bullet: { flexDirection: "row", marginLeft: 6, marginTop: 1 },
    dot: { width: 8 },
    item: { marginBottom: t === "compact" ? 3 : 5 },
  });
}

export function ResumePdf({ sections: s, template }: { sections: ResumeSections; template: TemplateId }) {
  const st = styles(template);
  const p = s.personal;
  const contact = [p.email, p.phone, p.location, p.linkedin && cleanUrl(p.linkedin), p.github && cleanUrl(p.github), p.website && cleanUrl(p.website)].filter(Boolean).join("  •  ");
  const bullets = (items: { id: string; text: string }[]) =>
    items
      .filter((b) => b.text.trim())
      .map((b) => (
        <View key={b.id} style={st.bullet} wrap={false}>
          <Text style={st.dot}>•</Text>
          <Text style={{ flex: 1 }}>{b.text}</Text>
        </View>
      ));

  return (
    <Document title={`${p.fullName || "Resume"}`} author={p.fullName}>
      <Page size="A4" style={st.page}>
        <Text style={st.name}>{p.fullName || "Your Name"}</Text>
        {contact ? <Text style={st.contact}>{contact}</Text> : null}
        {p.summary ? (
          <>
            <Text style={st.heading}>Summary</Text>
            <Text>{p.summary}</Text>
          </>
        ) : null}
        {s.education.length ? (
          <>
            <Text style={st.heading}>Education</Text>
            {s.education.map((e) => (
              <View key={e.id} style={[st.row, st.item]} wrap={false}>
                <View style={{ flex: 1 }}>
                  <Text style={st.bold}>{e.institution}</Text>
                  <Text>
                    {[e.degree, e.field].filter(Boolean).join(", ")}
                    {e.score ? ` · ${e.score}` : ""}
                  </Text>
                </View>
                <Text style={st.muted}>{[e.startYear, e.endYear].filter(Boolean).join(" – ")}</Text>
              </View>
            ))}
          </>
        ) : null}
        {s.experience.length ? (
          <>
            <Text style={st.heading}>Experience</Text>
            {s.experience.map((e) => (
              <View key={e.id} style={st.item}>
                <View style={st.row}>
                  <Text style={{ flex: 1 }}>
                    <Text style={st.bold}>{e.role}</Text>
                    {e.company ? `, ${e.company}` : ""}
                    {e.location ? ` · ${e.location}` : ""}
                  </Text>
                  <Text style={st.muted}>{[e.start, e.end].filter(Boolean).join(" – ")}</Text>
                </View>
                {bullets(e.bullets)}
              </View>
            ))}
          </>
        ) : null}
        {s.projects.length ? (
          <>
            <Text style={st.heading}>Projects</Text>
            {s.projects.map((pr) => (
              <View key={pr.id} style={st.item}>
                <View style={st.row}>
                  <Text style={{ flex: 1 }}>
                    <Text style={st.bold}>{pr.name}</Text>
                    {pr.techStack ? ` | ${pr.techStack}` : ""}
                  </Text>
                  {pr.link ? (
                    <Link src={pr.link} style={st.muted}>
                      {cleanUrl(pr.link)}
                    </Link>
                  ) : null}
                </View>
                {bullets(pr.bullets)}
              </View>
            ))}
          </>
        ) : null}
        {s.skills.some((k) => k.items.trim()) ? (
          <>
            <Text style={st.heading}>Skills</Text>
            {s.skills
              .filter((k) => k.items.trim())
              .map((k) => (
                <Text key={k.id}>
                  {k.category ? <Text style={st.bold}>{k.category}: </Text> : null}
                  {k.items}
                </Text>
              ))}
          </>
        ) : null}
        {s.achievements.some((a) => a.text.trim()) ? (
          <>
            <Text style={st.heading}>Achievements</Text>
            {bullets(s.achievements)}
          </>
        ) : null}
        {s.certifications.length ? (
          <>
            <Text style={st.heading}>Certifications</Text>
            {s.certifications.map((c) => (
              <Text key={c.id}>
                <Text style={st.bold}>{c.name}</Text>
                {c.issuer ? `, ${c.issuer}` : ""}
                {c.year ? ` (${c.year})` : ""}
              </Text>
            ))}
          </>
        ) : null}
      </Page>
    </Document>
  );
}
