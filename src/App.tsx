import { useEffect, useState } from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import { clock } from "./lib/format.ts";
import { actions, useDB } from "./lib/store.ts";
import { toast } from "./lib/toast.ts";
import { Onboarding } from "./screens/auth/Onboarding.tsx";
import { isAuthEmbed } from "./screens/auth/embed.ts";
import { ResetPassword } from "./screens/auth/ResetPassword.tsx";
import { BusinessApp } from "./screens/business/BusinessApp.tsx";
import { CustomerApp } from "./screens/customer/CustomerApp.tsx";
import { Button, Spinner } from "./ui/controls.tsx";
import { Mascot } from "./ui/Mascot.tsx";
import { Toaster } from "./ui/Toaster.tsx";

function DeviceChrome() {
  const [time, setTime] = useState(() => clock(Date.now()));
  useEffect(() => {
    const timer = window.setInterval(() => setTime(clock(Date.now())), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div aria-hidden="true" className="vt-chrome pointer-events-none absolute inset-0 z-[95] hidden md:block lg:hidden">
      <div className="absolute inset-x-0 top-0 flex h-[50px] items-center justify-between px-[34px] pt-1">
        <span className="w-[86px] text-center text-[16px] font-semibold tabular-nums">{time}</span>
        <span className="flex items-center gap-1.5">
          <Signal className="size-[17px]" strokeWidth={2.6} />
          <Wifi className="size-[17px]" strokeWidth={2.6} />
          <BatteryFull className="size-[26px]" strokeWidth={1.6} />
        </span>
      </div>
      <div className="absolute top-[11px] left-1/2 h-[35px] w-[124px] -translate-x-1/2 rounded-full bg-foreground" />
      <div className="absolute bottom-[8px] left-1/2 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-foreground/85" />
    </div>
  );
}

function Splash() {
  return (
    <main className="absolute inset-0 flex flex-col items-center justify-center bg-background" aria-busy="true">
      <Mascot mood="idle" size={120} />
      <p className="mt-2 type-title2">Obi Ágil</p>
      <Spinner className="mt-5 size-6 text-primary" />
    </main>
  );
}

function Offline() {
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => void actions.boot(), 3000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <main className="absolute inset-0 flex flex-col items-center justify-center bg-background px-8 text-center">
      <Mascot mood="sad" size={124} />
      <h1 className="mt-4 type-title2">Sem conexão</h1>
      <p className="mt-1.5 max-w-[290px] type-subhead text-muted-foreground">Não conseguimos falar com o servidor do Obi Ágil. Confira a internet e tente de novo.</p>
      <Button
        className="mt-6 max-w-[260px]"
        loading={retrying}
        onClick={async () => {
          setRetrying(true);
          await actions.boot();
          setRetrying(false);
        }}
      >
        Tentar de novo
      </Button>
    </main>
  );
}

export default function App() {
  const db = useDB();
  const me = db.me;
  const embed = isAuthEmbed();
  const [resetToken, setResetToken] = useState(() => new URLSearchParams(window.location.search).get("reset"));

  useEffect(() => {
    void actions.boot();
  }, []);

  useEffect(() => {
    if (db.phase === "booting") return;
    const params = new URLSearchParams(window.location.search);
    const mp = params.get("mp");
    if (!mp) return;
    params.delete("mp");
    const next = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
    toast(mp === "connected" ? "Mercado Pago conectado. Os pagamentos caem na sua conta." : "Não foi possível conectar o Mercado Pago.", mp === "connected" ? "success" : "error");
  }, [db.phase]);

  useEffect(() => {
    const onBack = () => {
      if (document.querySelector('#overlays [role="dialog"]')) window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      else window.dispatchEvent(new CustomEvent("obra:navback"));
    };
    window.addEventListener("obra:back", onBack);
    return () => window.removeEventListener("obra:back", onBack);
  }, []);

  let screen;
  if (db.phase === "booting") screen = <Splash />;
  else if (db.phase === "offline") screen = <Offline />;
  else if (resetToken)
    screen = (
      <ResetPassword
        token={resetToken}
        onDone={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setResetToken(null);
        }}
      />
    );
  else if (me?.role === "business") screen = <BusinessApp key={me.id} />;
  else screen = <CustomerApp />;

  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className={`device ${embed ? "device-plain" : ""}`}>
        {screen}
        {db.authPrompt ? (
          <div className="absolute inset-0 z-[80] flex items-center justify-center bg-[#fafaf9]/85 backdrop-blur-md">
            <div className="h-full w-full bg-background lg:h-auto lg:max-h-[min(760px,calc(100dvh-48px))] lg:w-[440px] lg:overflow-hidden lg:rounded-[28px] lg:border lg:border-black/8 lg:shadow-[0_30px_70px_-36px_rgb(0_0_0/0.45)]">
              <Onboarding key={db.authPrompt} onClose={() => actions.closeAuth()} />
            </div>
          </div>
        ) : null}
        <div id="overlays" className="pointer-events-none absolute inset-0 z-[60] *:pointer-events-auto" />
        <Toaster />
        <DeviceChrome />
      </div>
    </div>
  );
}
