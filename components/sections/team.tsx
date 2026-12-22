import Image from 'next/image';
import { FigmaImage, cssFilter } from '@/components/figma-image';
import { Lines } from '@/components/lines';
import { src } from '@/lib/assets';
import { team, type Member } from '@/lib/content';

/**
 * Team — 1513x1005, a stadium photograph under a navy wash, four 674x248 white
 * cards in a 2x2. Each card is a 254-wide photo butted against a text block.
 *
 * The artboard's "BG Detail" green-square rig is switched off and not built.
 */
export function Team({ members = team.members }: { members?: Member[] }) {
  return (
    <section id="team" className="relative isolate overflow-hidden bg-hero py-[calc(150*var(--k))]">
      {/* fills[0] on the artboard: 45% opacity, exposure -0.62, saturation -1,
          plus a crop. The desaturation is what turns green stadium seats into
          the grey-navy field the design shows. */}
      {/* Desktop only. The crop box is sized from the section, so on a phone
          (one ~2500px-tall column) the 3:2 photo was stretched to fit it and
          warped out of perspective. */}
      <FigmaImage
        src={src('team-bg')}
        className="-z-10 hidden lg:block"
        fill={{
          fillOpacity: 0.45,
          exposure: -0.62,
          saturation: -1,
          transform: [
            [0.727753758430481, 0, 0.11303510516881943],
            [0, 0.7471317648887634, 0.20969663560390472],
          ],
        }}
      />
      {/* Below lg: the same graded photo as a true cover fill over the top of
          the section only (behind the heading and lead), fading out before
          the cards, so it keeps its own proportions. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-[760px] max-h-full opacity-45 lg:hidden"
        style={{
          filter: cssFilter({ exposure: -0.62, saturation: -1 }),
          maskImage: 'linear-gradient(to bottom, #000 45%, transparent)',
        }}
      >
        <Image src={src('team-bg')} alt="" fill sizes="100vw" className="object-cover object-top" />
      </div>
      {/* Four stops off the artboard: clear over the top 45% so the seats read,
          then down to solid navy at the foot of the section. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'linear-gradient(to bottom,' +
            ' rgb(17 17 51 / 0) 0%,' +
            ' rgb(17 17 51 / 0) 45%,' +
            ' rgb(17 17 51 / 0.4) 60%,' +
            ' rgb(17 17 51 / 1) 100%)',
        }}
      />

      <div className="container-page">
        <h2 className="text-center font-display text-section leading-[1.25] tracking-[0.05em] text-white uppercase">
          {team.title}
        </h2>
        <p className="mx-auto mt-[calc(18*var(--k))] lg:max-w-[calc(900*var(--k))] text-center font-sans text-lead font-medium leading-[1.48] text-white/80">
          <Lines text={team.lead} />
        </p>

        <ul className="team-row mt-[calc(115*var(--k))] grid gap-x-[calc(33*var(--k))] gap-y-[calc(36*var(--k))] lg:grid-cols-2">
          {members.map((m, i) => (
            <li key={`${m.name}-${i}`}>
              {/* Stacked on a phone only. The artboard's 38/62 photo-text split is a
                  desktop shape: at 390px it leaves a 113px photo and ~155px of
                  measure for a 150-character bio, about 18 characters a line.
                  It reflows at md rather than lg because the row itself only
                  goes two-up at lg — so between 768 and 1023 a card has the
                  full column, and stacked that makes the photo a ~691-wide,
                  675-tall slab above four lines of text. */}
              {/* Hover: the same small lift and deeper shadow as the step cards. */}
              <article className="team-card flex h-full flex-col overflow-hidden rounded-[calc(16*var(--k))] bg-white transition-[translate,box-shadow] duration-300 ease-out hover:shadow-[0_18px_40px_rgb(0_0_0/0.35)] motion-safe:hover:-translate-y-1.5 md:flex-row">
                {/* 254 of the card's 674 on the artboard; a share rather than a fixed
                    width so it scales with the card. */}
                {/* The artboard ratio is kept through md and only dropped at lg.
                    Stretching to the card's height at md gave a 260x164 box for
                    a portrait crop — object-cover then threw away the top and
                    bottom of every face. At lg the row is two-up and the card
                    has a min-height, so there the photo can fill it. */}
                {/* overflow-hidden + a slight zoom: some uploads (Thomas's) carry
                    rounded transparent corners baked into the file, which showed
                    as white notches against the card. 6% crops past them. */}
                <div className="relative aspect-[254/248] w-full shrink-0 overflow-hidden md:w-[37.686%] lg:aspect-auto lg:self-stretch">
                  <Image
                    src={src(m.photo, 'team-1')}
                    alt={m.name}
                    fill
                    sizes="254px"
                    className="scale-[1.06] object-cover"
                    style={{ filter: cssFilter(m.fill) }}
                  />
                </div>

                <div className="min-w-0 flex-1 px-[max(20px,calc(38*var(--k)))] py-[max(20px,calc(23*var(--k)))]">
                  <p className="inline-block border-b border-dashed border-black/70 pb-[calc(6*var(--k))] font-label text-body-sm leading-[1.3] tracking-[0.1em] text-[#88413d] uppercase">
                    {m.role}
                  </p>
                  <h3 className="mt-[calc(24*var(--k))] font-display text-card-title leading-[1.05] text-black uppercase">
                    {m.name}
                  </h3>
                  <p className="mt-[calc(8*var(--k))] font-sans text-[max(13px,calc(14*var(--k)))] font-medium leading-[1.5] text-black/70">
                    {m.bio}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
