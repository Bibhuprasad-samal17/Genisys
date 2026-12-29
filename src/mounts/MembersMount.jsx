import { createRoot } from 'react-dom/client';
import ReflectiveCard from '../components/ReflectiveCard.jsx';

const CARD_STYLE = {
  '--rc-base': '#2e236c',
  '--rc-shadow': '0 28px 56px -24px rgba(0, 0, 0, 0.86), 0 10px 24px -12px rgba(0, 0, 0, 0.58)',
  '--rc-rim': 'rgba(200, 172, 214, 0.24)',
  '--rc-rim-highlight': 'rgba(255, 255, 255, 0.18)',
};

const LINKEDIN_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
  </svg>
);

const WHATSAPP_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .17 5.33.17 11.88c0 2.09.55 4.14 1.59 5.94L0 24l6.33-1.66a11.86 11.86 0 0 0 5.71 1.45h.01c6.54 0 11.88-5.33 11.88-11.88 0-3.17-1.23-6.16-3.48-8.4z" />
  </svg>
);

function positionKey(position) {
  const value = String(position || 'Member').trim().toLowerCase();
  if (value.startsWith('lead')) return 'lead';
  if (value.startsWith('coordinator')) return 'coordinator';
  return 'member';
}

function MemberCard({ member }) {
  const roleKey = positionKey(member.position);

  return (
    <div className={`cc-member-card-shell cc-member-card-shell--${roleKey}`} role="listitem">
      <ReflectiveCard
        className="cc-member-reflective"
        width="100%"
        height="100%"
        radius={24}
        theme="dark"
        tint="#efe3f5"
        metalness={0.95}
        roughness={0.3}
        blurStrength={7}
        shine={1}
        glare={0.55}
        tiltStrength={10}
        intro
        style={CARD_STYLE}
      >
        <div className="cc-member-card__content">
          <div className="cc-member-card__portrait">
            <img
              src={member.image}
              alt={`${member.name}, ${member.position} at Genisys`}
              loading="lazy"
              decoding="async"
              draggable="false"
            />
            <span className={`cc-member-card__position cc-member-card__position--${roleKey}`}>
              {member.position}
            </span>
          </div>
          <div className="cc-member-card__meta">
            <div className="cc-member-card__identity">
              <h3 className="cc-member-card__name">{member.name}</h3>
              <p className="cc-member-card__year">{member.year}</p>
            </div>
            {member.linkedin || member.whatsapp ? (
              <div className="cc-member-card__socials">
                {member.linkedin ? (
                  <a
                    className="cc-member-card__social cc-member-card__social--linkedin"
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on LinkedIn`}
                    title={`${member.name} on LinkedIn`}
                    data-social="linkedin"
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    {LINKEDIN_ICON}
                  </a>
                ) : null}
                {member.whatsapp ? (
                  <a
                    className="cc-member-card__social cc-member-card__social--whatsapp"
                    href={member.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Chat with ${member.name} on WhatsApp`}
                    title={`Chat with ${member.name} on WhatsApp`}
                    data-social="whatsapp"
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    {WHATSAPP_ICON}
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </ReflectiveCard>
    </div>
  );
}

function MembersGrid({ members }) {
  const indexed = members.map((member, index) => ({
    member,
    index,
    role: positionKey(member.position),
  }));
  const leads = indexed.filter((entry) => entry.role === 'lead').slice(0, 2);
  const leadIndexes = new Set(leads.map((entry) => entry.index));
  const coordinators = indexed.filter(
    (entry) => entry.role === 'coordinator' && !leadIndexes.has(entry.index)
  );
  const rest = indexed.filter(
    (entry) => entry.role !== 'coordinator' && !leadIndexes.has(entry.index)
  );

  return (
    <div className="cc-team">
      <div className="cc-team__leads" role="list" aria-label="Team leads">
        {leads.map(({ member, index }) => (
          <MemberCard key={`lead-${index}-${member.name}`} member={member} />
        ))}
      </div>
      <div className="cc-team__members" role="list" aria-label="Team coordinators and members">
        {[...coordinators, ...rest].map(({ member, index }) => (
          <MemberCard key={`member-${index}-${member.name}`} member={member} />
        ))}
      </div>
    </div>
  );
}

export function mountMembers(container, members) {
  if (!container) return () => {};
  const root = createRoot(container);
  root.render(<MembersGrid members={members} />);
  return () => root.unmount();
}
