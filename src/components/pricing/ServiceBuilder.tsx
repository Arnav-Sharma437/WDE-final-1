/**
 * The service calculator (follows the client's pricing reference: selectable service tiles, yes/no extras, options
 * that appear only when relevant, and a live quote kept beside the choices).
 *
 * - Each of the service's components is a tile: name, price (or "Custom quote"), one line of description. Selecting it
 *   reveals only what is relevant to it: how many, how many months or which scope, and what it includes.
 * - Optional extras are yes/no switches; ready-made packages are optional tiles.
 * - "Your selection" lists every chosen line with its amount (or "Custom quote") and the estimated total, and stays in
 *   view (a bar along the bottom on phones). "Add to project" puts the selection in the cart; coming back to the page
 *   loads what is already in the cart for this service, and "Update project" replaces it (edit later).
 * - Amounts come only from approved prices (the studio's admin): nothing is invented. Unpriced items say so.
 *   In demo mode the demo price book is used and labelled as such.
 * - `focus` (category pages): the calculator groups shown first; the service's other groups and its packages
 *   stay one click away under "More options" (opened automatically when something there is selected).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  describeSelection,
  formatMoney,
  newSelection,
  normaliseSelection,
  pricingFor,
  quoteItem,
} from "../../pricing/engine";
import type {
  ItemKind,
  OfferingDef,
  PackageDef,
  PriceBook,
  Selection,
} from "../../pricing/types";
import type { ServiceSlug } from "../../content/services";
import { useProject } from "../../project/ProjectContext";
import { exampleFor, workById } from "../../content/c2/work";
import { chapterFor } from "../../content/c2/chapters";
import { useSite } from "../../project/SiteContext";
import { DraftNotice, LineControls } from "./Configurator";
import "../../styles/service-builder.css";

const keyOf = (s: { kind: ItemKind; itemId: string }) =>
  `${s.kind}:${s.itemId}`;
const short = (unit: string) =>
  unit.replace(/^per /, "/ ").replace(/ \(.*\)$/, "");

/** The price a tile shows: the approved price per unit, "From" for scoped items, or "Custom quote". */
function priceLabel(
  slug: ServiceSlug,
  kind: ItemKind,
  def: OfferingDef | PackageDef,
  book: PriceBook,
): { text: string; custom: boolean } {
  if (
    kind !== "package" &&
    "control" in def &&
    def.control === "scope" &&
    def.scopes?.length
  ) {
    const rates = def.scopes
      .map((s) => book.rates[s.id])
      .filter((r): r is number => typeof r === "number");
    if (!rates.length) return { text: "Custom quote", custom: true };
    return {
      text: `From ${formatMoney(Math.min(...rates), book.currency)}`,
      custom: false,
    };
  }
  const unit =
    quoteItem(newSelection(slug, kind, def.id), book).lines[0]?.unitAmount ??
    null;
  if (unit === null) return { text: "Custom quote", custom: true };
  const per =
    kind === "package"
      ? "billing" in def && def.billing === "monthly"
        ? " / month"
        : ""
      : "unit" in def
        ? ` ${short(def.unit)}`
        : "";
  return { text: `${formatMoney(unit, book.currency)}${per}`, custom: false };
}

function Tile({
  slug,
  kind,
  def,
  sel,
  book,
  maxMonths,
  onToggle,
  onChange,
  image,
}: {
  slug: ServiceSlug;
  kind: ItemKind;
  def: OfferingDef | PackageDef;
  sel: Selection | undefined;
  book: PriceBook;
  maxMonths: number;
  onToggle: () => void;
  onChange: (u: (s: Selection) => Selection) => void;
  /** An example of this kind of work, shown above the option. */
  image?: string;
}) {
  const on = !!sel;
  const price = priceLabel(slug, kind, def, book);
  const desc = "description" in def ? def.description : null;
  const includes =
    "includes" in def
      ? def.includes
      : "deliverables" in def
        ? def.deliverables
        : [];
  const id = `bt-${kind}-${def.id}`;
  return (
    <div className={`bt${on ? " is-on" : ""}${image ? " bt--pic" : ""}`}>
      {image && (
        // The picture is a larger click target; the button below is the control keyboards and screen readers use.
        <span className="bt__img" aria-hidden="true" onClick={onToggle}>
          <img src={image} width={1600} height={1600} alt="" loading="lazy" decoding="async" />
        </span>
      )}
      <button
        type="button"
        className="bt__head"
        role="checkbox"
        aria-checked={on}
        aria-describedby={desc ? `${id}-d` : undefined}
        onClick={onToggle}
      >
        <span className="bt__check" aria-hidden="true">
          {on ? "✓" : ""}
        </span>
        <span className="bt__name">{def.label}</span>
        <span className={`bt__price${price.custom ? " is-custom" : ""}`}>
          {price.text}
        </span>
      </button>
      {desc && (
        <p className="bt__desc" id={`${id}-d`}>
          {desc}
        </p>
      )}
      {on && sel && (
        <div className="bt__more">
          <LineControls
            sel={sel}
            onChange={onChange}
            maxMonths={maxMonths}
            idBase={id}
          />
          {includes.length > 0 && (
            <ul className="bt__incl">
              {includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function ServiceBuilder({
  slug,
  name,
  focus,
}: {
  slug: ServiceSlug;
  name: string;
  focus?: readonly string[];
}) {
  const service = pricingFor(slug);
  const groups = service.categories.filter((c) =>
    service.offerings.some((o) => o.category === c.id),
  );
  const lead = focus?.length
    ? focus.map((id) => groups.find((c) => c.id === id)).filter((c) => !!c)
    : groups.slice(0, 2);
  const rest = groups.filter((c) => !lead.includes(c));
  const project = useProject();
  const site = useSite();
  const book = site.book;
  const maxMonths = book.maxMonths;
  const [draft, setDraft] = useState<Selection[]>([]);
  const [sheet, setSheet] = useState(false);
  const loaded = useRef(false);

  // Coming back to edit: start from what is already in the project for this service.
  const inCart = useMemo(
    () =>
      project.items
        .filter((i) => i.selection.slug === slug)
        .map((i) => i.selection),
    [project.items, slug],
  );
  useEffect(() => {
    if (!project.ready || loaded.current) return;
    loaded.current = true;
    setDraft(inCart);
  }, [project.ready, inCart]);

  const byKey = useMemo(
    () => new Map(draft.map((s) => [keyOf(s), s])),
    [draft],
  );
  const toggle = (kind: ItemKind, id: string) =>
    setDraft((d) =>
      d.some((s) => keyOf(s) === `${kind}:${id}`)
        ? d.filter((s) => keyOf(s) !== `${kind}:${id}`)
        : [...d, newSelection(slug, kind, id)],
    );
  const change =
    (kind: ItemKind, id: string) => (u: (s: Selection) => Selection) =>
      setDraft((d) =>
        d.map((s) =>
          keyOf(s) === `${kind}:${id}`
            ? (normaliseSelection(u(s), maxMonths) ?? s)
            : s,
        ),
      );

  const lines = draft.map((s) => ({
    sel: s,
    q: quoteItem(s, book),
    d: describeSelection(s),
  }));
  const priced = lines.filter((l) => l.q.amount !== null);
  const custom = lines.length - priced.length;
  const total = priced.reduce((t, l) => t + (l.q.amount ?? 0), 0);
  const editing = inCart.length > 0;
  const sameAsCart =
    editing &&
    JSON.stringify(inCart.map(keyOf).sort()) ===
      JSON.stringify(draft.map(keyOf).sort()) &&
    inCart.every((c) => {
      const d = byKey.get(keyOf(c));
      return (
        d &&
        d.quantity === c.quantity &&
        d.months === c.months &&
        d.scopeId === c.scopeId
      );
    });
  const restIds = new Set(rest.map((c) => c.id));
  const moreSelected = draft.some(
    (s) =>
      s.kind === "package" ||
      (s.kind === "offering" &&
        restIds.has(
          service.offerings.find((o) => o.id === s.itemId)?.category ?? "",
        )),
  );
  const save = () => {
    project.replaceService(slug, draft);
    setSheet(false);
  };

  const group = (c: (typeof groups)[number]) => (
    <section key={c.id} className="bgroup" aria-labelledby={`bg-${c.id}`}>
      <h3 id={`bg-${c.id}`} className="bgroup__h">
        {c.title}
      </h3>
      <p className="bgroup__intro">{c.intro}</p>
      <div className="bgroup__grid">
        {service.offerings
          .filter((o) => o.category === c.id)
          .map((o, k) => (
            <Tile
              image={exampleFor(slug, o.label, c.id, k).image}
              key={o.id}
              slug={slug}
              kind="offering"
              def={o}
              sel={byKey.get(`offering:${o.id}`)}
              book={book}
              maxMonths={maxMonths}
              onToggle={() => toggle("offering", o.id)}
              onChange={change("offering", o.id)}
            />
          ))}
      </div>
    </section>
  );

  const summary = (
    <div className="bq" aria-live="polite">
      <p className="bq__eyebrow">Your selection</p>
      {lines.length === 0 ? (
        <p className="bq__empty">
          Choose the parts of {name} you need. Prices update as you go.
        </p>
      ) : (
        <ul className="bq__lines">
          {lines.map((l) => (
            <li key={keyOf(l.sel)} className="bq__line">
              <span className="bq__label">
                {l.d.title}
                {l.d.details.length > 0 && (
                  <span className="bq__detail">{l.d.details.join(" · ")}</span>
                )}
              </span>
              <span
                className={`bq__amount${l.q.amount === null ? " is-custom" : ""}`}
              >
                {l.q.amount === null
                  ? "Custom quote"
                  : formatMoney(l.q.amount, book.currency)}
              </span>
              <button
                type="button"
                className="bq__remove"
                aria-label={`Remove ${l.d.title}`}
                onClick={() => toggle(l.sel.kind, l.sel.itemId)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="bq__total">
        <span>Estimated total</span>
        <strong>
          {priced.length
            ? formatMoney(total, book.currency)
            : lines.length
              ? "To be quoted"
              : "—"}
        </strong>
      </div>
      {custom > 0 && (
        <p className="bq__note">
          {priced.length
            ? `Plus ${custom} item${custom === 1 ? "" : "s"} quoted after a short brief.`
            : `Every item here is quoted after a short brief: the studio confirms the price before any work begins.`}
        </p>
      )}
      {book.tax && priced.length > 0 && (
        <p className="bq__note">
          {book.tax.inclusive
            ? `Includes ${book.tax.label}.`
            : `Plus ${book.tax.label} at ${book.tax.percent}%.`}
        </p>
      )}
      <button
        type="button"
        className="bq__cta"
        onClick={save}
        disabled={(!editing && lines.length === 0) || sameAsCart}
      >
        {editing
          ? sameAsCart
            ? "In your project"
            : lines.length
              ? "Update project"
              : "Remove from project"
          : "Add to project"}
      </button>
      {project.items.length > 0 && (
        <Link to="/project" className="bq__link">
          Review your project ({project.items.length}) →
        </Link>
      )}
      {lines.length > 0 && (
        <button
          type="button"
          className="bq__clear"
          onClick={() => setDraft([])}
        >
          Clear selection
        </button>
      )}
    </div>
  );

  return (
    <section className="builder" id="configure" aria-labelledby="builder-h">
      <div className="container builder__grid">
        <div className="builder__main">
          <h2 id="builder-h" className="builder__h">
            Build your {name} package
          </h2>
          <p className="builder__lead">
            Select what you need. Each choice shows its options and the total
            updates instantly. Pictures show examples from our studio work and concepts.
          </p>
          {site.config?.demo ? (
            <p className="builder__demo">
              Demo prices: €1 per item, for testing the calculator, cart and
              booking. These are not WDE’s prices and no money is taken.
            </p>
          ) : (
            Object.keys(book.rates).length === 0 && (
              <p className="builder__demo">
                Prices are being finalised: every item can be quoted now.{" "}
                <Link to="/demo">Try the calculator with demo prices →</Link>
              </p>
            )
          )}
          <DraftNotice />
          {lead.map(group)}
          {service.addons.length > 0 && (
            <section className="bgroup" aria-labelledby="bg-extras">
              <h3 id="bg-extras" className="bgroup__h">
                Optional extras
              </h3>
              <ul className="bextras">
                {service.addons.map((a) => {
                  const on = byKey.has(`addon:${a.id}`);
                  const price = priceLabel(slug, "addon", a, book);
                  return (
                    <li key={a.id} className={`bx${on ? " is-on" : ""}`}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        className="bx__row"
                        onClick={() => toggle("addon", a.id)}
                      >
                        <span className="bx__name">
                          {a.label}
                          <span className="bx__desc">{a.description}</span>
                        </span>
                        <span className="bx__state">
                          {on ? "Yes" : "No"} ·{" "}
                          {price.custom ? "Custom quote" : `+${price.text}`}
                        </span>
                        <span className="bx__switch" aria-hidden="true" />
                      </button>
                      {on &&
                        byKey.get(`addon:${a.id}`) &&
                        a.control !== "once" && (
                          <div className="bx__more">
                            <LineControls
                              sel={byKey.get(`addon:${a.id}`)!}
                              onChange={change("addon", a.id)}
                              maxMonths={maxMonths}
                              idBase={`bx-${a.id}`}
                            />
                          </div>
                        )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {(rest.length > 0 || service.packages.length > 0) && (
            <details className="bmore" open={moreSelected || undefined}>
              <summary>
                More {name} options{" "}
                <span>
                  (
                  {rest.reduce(
                    (t, c) =>
                      t +
                      service.offerings.filter((o) => o.category === c.id)
                        .length,
                    0,
                  ) + service.packages.length}
                  )
                </span>
              </summary>
              {rest.map(group)}
              {service.packages.length > 0 && (
                <section className="bgroup" aria-labelledby="bg-packages">
                  <h3 id="bg-packages" className="bgroup__h">
                    Ready-made packages
                  </h3>
                  <p className="bgroup__intro">
                    Optional: a set of components chosen together, priced as
                    one.
                  </p>
                  <div className="bgroup__grid">
                    {service.packages.map((p) => (
                      <Tile
                        key={p.id}
                        slug={slug}
                        kind="package"
                        image={workById(chapterFor(slug)!.cover)?.image}
                        def={p}
                        sel={byKey.get(`package:${p.id}`)}
                        book={book}
                        maxMonths={maxMonths}
                        onToggle={() => toggle("package", p.id)}
                        onChange={change("package", p.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </details>
          )}
        </div>
        <aside className="builder__side" aria-label="Your selection">
          {summary}
        </aside>
      </div>

      {/* Phones and tablets: the total stays along the bottom; the full selection opens as a sheet */}
      <div className="bbar">
        <button
          type="button"
          className="bbar__btn"
          aria-expanded={sheet}
          aria-controls="bsheet"
          onClick={() => setSheet((v) => !v)}
        >
          <span>
            {lines.length} selected ·{" "}
            <strong>
              {priced.length
                ? formatMoney(total, book.currency)
                : lines.length
                  ? "To be quoted"
                  : "—"}
            </strong>
            {custom > 0 && priced.length > 0 ? " + quote" : ""}
          </span>
          <span className="bbar__review">{sheet ? "Close" : "Review"}</span>
        </button>
      </div>
      {sheet && (
        <div
          className="bsheet"
          id="bsheet"
          role="dialog"
          aria-label="Your selection"
        >
          {summary}
        </div>
      )}
    </section>
  );
}
