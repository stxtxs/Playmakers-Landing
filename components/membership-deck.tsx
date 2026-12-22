'use client';

import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import Image from 'next/image';
import { Art } from '@/components/art';
import { cssFilter } from '@/components/figma-image';
import { Lines } from '@/components/lines';
import { src } from '@/lib/assets';
import { cn } from '@/lib/utils';
import type { Offer } from '@/lib/content';

/**
 * The stacked card deck in Membership Offers.
 *
 * Not the Carousel: nothing scrolls. Three cards sit on top of each other and
 * swap depth. The artboard's three measure out as
 *   card 1  1040x643 @ x78  y1922
 *   card 2  1040x613 @ x233 y1937
 *   card 3  1040x583 @ x388 y1952
 * — exactly linear, +155x / +15y / -30h per step back, so one formula driven by
 * a slot index does all three.
 *
 * Every number below is an artboard pixel through --k. Positions inside a card
 * are measured from its own origin (78, 1922):
 *   details   76 left, 66 top          photo     606 left, 434x642
 *   title     Teko 400/56, ls 0.1em    body      +131, Inter 400/18, lh 31
 *   points    +331, 68 apart           tag       910 left, 73 top
 *
 * The card is TWO stacked artworks, not one. "Item card" is an opaque white
 * base and "Gradient colouring" sits on it — and that gradient is only 88%
 * opaque at one end, so painting it alone lets the cards behind show straight
 * through. That was why the deck looked translucent and the text appeared
 * doubled: it was the card behind bleeding through the front one.
 */
/**
 * True while the deck is in its stacked, one-card-at-a-time state.
 *
 * Read from the same media query the CSS uses, so the two cannot disagree —
 * the accessibility attributes below depend on it and a mismatch means cards
 * that are visible but hidden from assistive tech.
 */
const STACKED = '(min-width: 64rem)';
const subscribeMQ = (onChange: () => void) => {
  const mq = window.matchMedia(STACKED);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};
const useIsStacked = () =>
  useSyncExternalStore(subscribeMQ, () => window.matchMedia(STACKED).matches, () => true);

export function MembershipDeck({ cards }: { cards: Offer[] }) {
  const [front, setFront] = useState(0);
  // The deck only stacks at lg and up. Below that the three cards are a plain
  // list and every one of them is readable, so nothing may be inert — see the
  // note on the card copy below.
  const stacked = useIsStacked();
  const slotOf = (i: number) => (i - front + cards.length) % cards.length;
  const step = (dir: 1 | -1) => setFront((f) => (f + dir + cards.length) % cards.length);

  return (
    <div className="deck-rig relative">
      {/* Stacked at lg and up; a plain list below it. */}
      <div className="flex flex-col gap-[calc(32*var(--k))] lg:block">
        {cards.map((card, i) => {
          const slot = slotOf(i);
          const isFront = slot === 0;
          return (
            <article
              key={card.n}
              // Only the front card shows its copy, so only it needs to size to
              // it — see .deck-card[data-front] in globals.css.
              data-front={isFront || undefined}
              style={{ '--slot': slot, '--noise-alpha': 0.18 } as CSSProperties}
              className={cn(
                'deck-card noise relative isolate overflow-hidden rounded-[calc(20*var(--k))] shadow-card inset-shadow-glow',
                // The front card stays in flow so the rig takes its height;
                // the others stack behind it. Its copy is centred vertically, so
                // a short card sat on the 643 floor keeps even air above and below.
                isFront ? 'lg:relative lg:flex lg:flex-col lg:justify-center' : 'lg:absolute lg:top-0 lg:left-0'
              )}
            >
              {/* Opaque base first, then the colour over it. */}
              <Art name={`card-offer-${card.n}-base`} fill className="absolute inset-0 -z-20" />
              <Art name={`card-offer-${card.n}-gradient`} fill className="absolute inset-0 -z-10" />

              {/* Photo fills the right 434 of the card. Front card only — it is
                  covered on the others. */}
              {isFront && (
                <div
                  className="absolute inset-y-0 right-0 -z-10 hidden w-[calc(434*var(--k))] opacity-[0.61] lg:block"
                  // SOFT_LIGHT at 0.61 on the artboard. Without the blend the
                  // photo sits on the card as a hard rectangle instead of
                  // sinking into the gradient behind it. The left edge fades
                  // out: the artboard's photo has that fade baked in, the later
                  // per-card photos do not, and a hard edge shows through the
                  // blend as a seam down the card.
                  style={{
                    mixBlendMode: 'soft-light',
                    maskImage: 'linear-gradient(to right, transparent, #000 28%)',
                  }}
                >
                  <Image
                    src={src(card.photo)}
                    alt=""
                    fill
                    sizes="434px"
                    className="object-cover"
                    style={{ filter: cssFilter({ exposure: 0.3, contrast: -0.25, saturation: -1 }) }}
                  />
                </div>
              )}

              {/* inert sits on the copy, not the card: on the card it also
                  killed pointer events, so a card behind could not be clicked
                  forward.
                  
                  And it only applies while the deck is STACKED. Below lg the
                  cards are a plain list, so hiding two of the three from
                  assistive tech made two of the three membership offers
                  unreadable and unselectable on every phone — with no control
                  to promote them, since the arrows and the click-to-front
                  button are lg-only. */}
              <div
                className="p-7 sm:p-9 lg:p-0"
                aria-hidden={stacked && !isFront}
                inert={stacked && !isFront}
              >
                {/* pb matches pt. The artboard's fixed card height used to
                    supply the space under the last bullet; now that the front
                    card sizes to its copy, the padding has to be real or the
                    bullet sits on the card's bottom edge. */}
                <div className="lg:w-[calc(640*var(--k))] lg:pt-[calc(66*var(--k))] lg:pr-[calc(40*var(--k))] lg:pb-[calc(66*var(--k))] lg:pl-[calc(76*var(--k))]">
                  {/* Stacked, the tag strip is hidden and the card loses its
                      number with it. Put the badge back above the title. */}
                  <span className="mb-6 grid size-9 place-items-center rounded-full border-[1.5px] border-white/70 font-label text-[15px] tracking-[0.1em] text-white lg:hidden">
                    {card.n}
                  </span>

                  <h3 className="font-display text-offer-title leading-[0.96] tracking-[0.1em] text-white uppercase">
                    <Lines text={card.title} />
                  </h3>

                  {/* Two paragraphs on cards 2 and 3, one on card 1 — the live
                      page leads each with its own bold phrase. */}
                  {card.paras.map((para) => (
                    <p
                      key={para.leadIn}
                      className="mt-[calc(31*var(--k))] font-sans text-body leading-[1.55] text-white/80"
                    >
                      <strong className="font-semibold text-white">{para.leadIn}</strong>
                      {para.body}
                    </p>
                  ))}

                  <ul className="mt-[calc(31*var(--k))] space-y-[calc(30*var(--k))]">
                    {card.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-[calc(21*var(--k))]">
                        {/* A dark tick on a 34px pink disc. The exported tick is white, which
                            all but vanished on the pink, so it is darkened
                            here rather than redrawn; floored so it stays
                            legible on a phone. */}
                        <span className="grid size-[max(28px,calc(34*var(--k)))] shrink-0 place-items-center rounded-full bg-accent">
                          <Art name="icon-bullet" min={20} className="opacity-75 brightness-0" />
                        </span>
                        <span className="self-center lg:max-w-[calc(560*var(--k))] font-label text-bullet leading-[1.27] text-white">
                          {b}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tag strip — the only part of a card behind that shows. */}
              <div
                aria-hidden
                className="absolute top-[calc(73*var(--k))] right-[calc(78*var(--k))] hidden w-[calc(52*var(--k))] flex-col items-center lg:flex"
              >
                <span className="relative grid size-[calc(52*var(--k))] place-items-center">
                  <Art name="circle-52" className="absolute inset-0" />
                  <span className="relative font-label text-[calc(28*var(--k))] leading-none tracking-[0.1em] text-white">
                    {card.n}
                  </span>
                </span>

                <span className="mt-[calc(34*var(--k))] flex items-start gap-[calc(13*var(--k))]">
                  <span aria-hidden className="h-[calc(331*var(--k))] w-px bg-white/60" />
                  <span
                    className="font-label text-micro leading-none tracking-[0.15em] whitespace-nowrap text-white uppercase"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    {card.tag}
                  </span>
                </span>
              </div>
              {/* A card behind is its own control: click anywhere on the part
                  of it you can see to bring it forward. A real button, so it is
                  reachable by keyboard and announced with the card's subject
                  rather than being a click handler on a div. */}
              {!isFront && (
                <button
                  type="button"
                  onClick={() => setFront(i)}
                  aria-label={`Show ${card.tag}`}
                  className="absolute inset-0 z-20 hidden cursor-pointer lg:block"
                />
              )}
            </article>
          );
        })}
      </div>

      {/* Arrows sit beside the deck, vertically centred on it — x27 and x1459 on
          the artboard, against a deck that runs x78..x1428. Hidden below lg,
          where every card is already visible in a list. */}
      <DeckArrow side="left" onClick={() => step(-1)} />
      <DeckArrow side="right" onClick={() => step(1)} />
    </div>
  );
}

function DeckArrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous offer' : 'Next offer'}
      className={cn(
        'absolute top-1/2 z-10 hidden -translate-y-1/2 p-[calc(12*var(--k))] lg:block',
        'transition-[opacity,scale] duration-[80ms] ease-out',
        'hover:opacity-50 active:opacity-100 motion-safe:active:scale-[0.85]',
        // 40px of clear air between the chevron and the card on both sides.
        // The button is 12 + 16 glyph + 12 = 40 wide, so the offset is 68: at
        // the artboard's own -51/-31 the right-hand button actually overlapped
        // the deck by 9px.
        side === 'left' ? 'left-[calc(-68*var(--k))]' : 'right-[calc(-68*var(--k))]'
      )}
    >
      <Art name={`chevron-offers-${side}`} />
    </button>
  );
}
