import { useEffect } from "react";
import { ShoppingBag } from "lucide-react";
import { brl } from "../../lib/format.ts";
import { useNav, usePageState } from "../../lib/nav.tsx";
import { actions, useDB } from "../../lib/store.ts";
import { Button, EmptyState, Img } from "../../ui/controls.tsx";
import { Page } from "../../ui/Page.tsx";

export function CartButton() {
  const nav = useNav();
  const count = useDB().cart.length;
  return (
    <button
      type="button"
      aria-label="Abrir sacola"
      onClick={() => nav.push("cart")}
      className="glass relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full lg:hidden"
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      {count ? <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">{count}</span> : null}
    </button>
  );
}

export function CartScreen() {
  const db = useDB();
  const nav = useNav();
  const { active } = usePageState();
  const lines = db.cart.filter((line) => Number.isFinite(line.price) && line.name);
  const total = lines.reduce((sum, line) => sum + line.price * (line.kind === "service" ? 1 : line.days) + line.deposit, 0);

  useEffect(() => {
    if (!active || !db.me) return;
    const id = sessionStorage.getItem("obra-checkout");
    if (!id) return;
    sessionStorage.setItem("obra-open", id);
    sessionStorage.removeItem("obra-checkout");
    nav.push("item", { id });
  }, [active, db.me, nav]);

  return (
    <Page title="Sacola">
      {lines.length === 0 ? (
        <EmptyState
          mood="wave"
          title="A sacola está vazia"
          text="Escolha um equipamento e guarde aqui. A conta só é pedida na hora de alugar."
          action={
            <Button size="md" onClick={() => nav.switchTab("explore")}>
              Ver equipamentos
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {lines.map((line) => (
            <article key={line.itemId} className="flex items-center gap-3 rounded-[22px] border border-black/8 bg-white p-3">
              <Img src={line.image} alt="" className="size-16 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate type-headline">{line.name}</p>
                <p className="truncate type-footnote text-muted-foreground">
                  {line.businessName} · {line.kind === "service" ? "serviço" : `${line.days} dia${line.days > 1 ? "s" : ""}`}
                </p>
                <p className="mt-1 type-headline">{brl(line.price * (line.kind === "service" ? 1 : line.days))}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <button type="button" className="cursor-pointer type-footnote font-semibold text-muted-foreground" onClick={() => actions.removeFromCart(line.itemId)}>
                  Tirar
                </button>
                <Button
                  size="md"
                  onClick={() => {
                    sessionStorage.setItem("obra-checkout", line.itemId);
                    if (!db.me) actions.askAuth();
                    else nav.push("item", { id: line.itemId });
                  }}
                >
                  Alugar
                </Button>
              </div>
            </article>
          ))}
          <p className="px-1 type-subhead text-muted-foreground">Total estimado {brl(total)}. A caução volta na devolução.</p>
        </div>
      )}
    </Page>
  );
}
