import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import ModalCards from '../components/ModalCards.jsx';
import { ANNIVERSARY_SPARKS } from '../data/anniversarySparks.js';

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// Turn the markdown-rendered event HTML into React nodes. Content headings stay
// plain headings — the TechText effect is reserved for page headings.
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
    gradientColor: event.anniversary ? '#d39e2f' : index % 2 === 0 ? '#c8acd6' : '#433d8b',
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
      gradientColor="#c8acd6"
      backdropGradientPosition="50% 12%"
      closeOnBackdropClick
      closeOnEscape
      showCloseButton
      className="cc-event-cards"
      modalClassName="cc-event-modal"
      backdropClassName="cc-event-modal__backdrop"
      renderCardTitle={(card) => <span className="cc-event-card__title">{card.title}</span>}
      renderCardMeta={(card) => <EventCardMeta event={card.event} />}
      renderCardDecor={(card) =>
        card.event.anniversary ? (
          <span className="cc-mc-card__decor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ANNIVERSARY_SPARKS }} />
        ) : null
      }
      renderModalContent={(card) => <EventModalContent event={card.event} descriptionHtml={card.descriptionHtml} />}
      getCardAriaLabel={(card) =>
        `${card.title} — ${card.event.date}, ${card.event.time}, ${card.event.venue}. Open event details`
      }
      cardClassName={(card) => (card.event.anniversary ? 'anniversary-card' : '')}
    />
  );

  return () => root.unmount();
}
