// Home "Your list. Your rules. Your calendar." marquee: plain industry cards, no links, no arrows.
const ROWS: string[][] = [
  ["SaaS", "Manufacturing", "Logistics", "Construction", "Recruitment", "Business services"],
  ["IT services", "Facility services", "Security software", "Advisory", "Industrial software", "Engineering"],
  ["Logistics", "Advisory", "SaaS", "Facility services", "Manufacturing", "Recruitment"],
];

export default function HomeMarquee() {
  return (
    <div className="bbm" aria-label="Industries we call">
      {ROWS.map((row, i) => (
        <div className="bbm-row" key={i}>
          <div className={i % 2 ? "bbm-track bbm-rev" : "bbm-track"}>
            {[0, 1].map((copy) => (
              <ul className="bbm-set" key={copy} aria-hidden={copy === 1 ? true : undefined}>
                {row.map((name, j) => (
                  <li className="bbm-card" key={j}>
                    <span className="bbm-name">{name}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
