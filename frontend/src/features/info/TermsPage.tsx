import { Card } from "../../components/ui/Card";
import { TERMS } from "./content";
import "./InfoPages.css";

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function TermsPage() {
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 880 }}>
        <header className="page-header">
          <span className="eyebrow">Legal</span>
          <h1>Terms &amp; Conditions</h1>
        </header>

        <nav className="terms-nav">
          {TERMS.map((part) => (
            <a key={part.title} href={`#${slug(part.title)}`}>
              {part.title}
            </a>
          ))}
        </nav>

        {TERMS.map((part) => (
          <div key={part.title} id={slug(part.title)} className="terms-part">
            <Card title={part.title}>
              {part.sections.map((section) => (
                <div key={section.heading} className="terms-section">
                  <h3>{section.heading}</h3>
                  {section.paragraphs?.map((p) => <p key={p}>{p}</p>)}
                  {section.list && (
                    <ul>
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
