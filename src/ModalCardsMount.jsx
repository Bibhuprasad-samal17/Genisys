import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import ModalCards from './ModalCards.jsx';
import { TechTextHeading } from './TechTextMount.jsx';
import { ANNIVERSARY_SPARKS } from './anniversarySparks.js';

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

// Turn the markdown-rendered event HTML into React nodes so prose headings can
// use the same TechText treatment as the rest of the site.
function renderProseHtml(html) {
  if (!html) return null;
  const doc = new DOMParser().parseFromString(`<div id="cc-prose-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('cc-prose-root');
  if (!root) return null;

  return Array.from(root.childNodes).map((node, index) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent;
      return text && text.trim() ? text : null;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const tag = node.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
      const text = normalizeText(node.textContent);
      if (!text) return null;
      return (
        <TechTextHeading
          key={`h-${index}`}
          as={tag}
          text={text}
          className={`cc-mc-prose-heading cc-mc-prose-heading--${tag}`}
          interactive={false}
          maxLines={3}
        />
      );
    }
    if (VOID_TAGS.has(tag)) return createElement(tag, { key: `el-${index}` });
    return createElement(tag, {
      key: `el-${index}`,
      dangerouslySetInnerHTML: { __html: node.innerHTML }
    });
  });
}

function EventCardMeta({ event }) {
  return (
    <>
      {event.anniversary ? <span className="anniversary-badge">✦ 16 year celebration</span> : null}
      <span className="cc-event-card__when">
        {event.date} · {event.time}
      </span>
      <span className="cc-event-card__where">{event.venue}</span>
    </>
  );
}

function EventModalContent({ event, descriptionHtml }) {
  const metaItems = [
    ['Date', event.meta?.dateLong],
    ['Time', event.meta?.timeLong],
    ['Venue', event.meta?.venueLong],
    ['Hosts', event.meta?.hosts],
    ['Highlights', event.meta?.attendance]
  ].filter(([, value]) => value);

  return (
    <>
      {event.anniversary ? <span className="anniversary-badge">✦ 16 year celebration</span> : null}
      <div className="cc-mc-meta-grid">
        {metaItems.map(([label, value]) => (
          <div className="cc-mc-meta-item" key={label}>
            <div className="cc-mc-meta-label">{label}</div>
            <div className="cc-mc-meta-value">{value}</div>
          </div>
        ))}
      </div>
      <div className="cc-mc-actions">
        <a className="cc-btn-primary cc-mc-action" href={event.href}>
          Open full event page →
        </a>
        <button
          type="button"
          className="cc-btn-ghost cc-mc-action"
          data-share-url={event.href}
          data-share-title={event.title}
        >
          Share event
        </button>
      </div>
      {descriptionHtml ? <div className="cc-prose cc-mc-prose">{renderProseHtml(descriptionHtml)}</div> : null}
    </>
  );
}

export function mountEventModalCards(container, events, { descriptionHtmlFor } = {}) {
  if (!container) return () => {};
  const root = createRoot(container);

  const cards = events.map((event, index) => ({
    id: event.slug,
    imageUrl: event.image,
    title: event.title,
    description: event.meta?.attendance || '',
    gradientColor: event.anniversary ? '#d39e2f' : index % 2 === 0 ? '#5BC0BE' : '#3A506B',
    event,
    descriptionHtml: descriptionHtmlFor ? descriptionHtmlFor(event) : ''
  }));

  root.render(
    <ModalCards
      cards={cards}
      animationVariant="scale"
      animationSpeed="normal"
      theme="dark"
      radius={22}
      inset={5}
      cardAspectRatio="4 / 5"
      modalMaxWidth={920}
      imageHeight={360}
      gradientColor="#5BC0BE"
      backdropGradientPosition="50% 12%"
      closeOnBackdropClick
      closeOnEscape
      showCloseButton
      className="cc-event-cards"
      modalClassName="cc-event-modal"
      backdropClassName="cc-event-modal__backdrop"
      renderCardTitle={(card) => (
        <TechTextHeading as="span" text={card.title} className="cc-event-card__title" maxLines={2} />
      )}
      renderCardMeta={(card) => <EventCardMeta event={card.event} />}
      renderCardDecor={(card) =>
        card.event.anniversary ? (
          <span className="cc-mc-card__decor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ANNIVERSARY_SPARKS }} />
        ) : null
      }
      renderModalTitle={(card) => (
        <TechTextHeading as="h2" text={card.title} className="cc-mc-modal-title" interactive={false} maxLines={3} />
      )}
      renderModalContent={(card) => <EventModalContent event={card.event} descriptionHtml={card.descriptionHtml} />}
      getCardAriaLabel={(card) =>
        `${card.title} — ${card.event.date}, ${card.event.time}, ${card.event.venue}. Open event details`
      }
      cardClassName={(card) => (card.event.anniversary ? 'anniversary-card' : '')}
    />
  );

  return () => root.unmount();
}
