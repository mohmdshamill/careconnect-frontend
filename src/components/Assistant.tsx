import { MessageCircle, Send, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useMatch } from "react-router-dom";
import { api } from "../lib/api";
import { ChatBooking } from "./ChatBooking";

interface Turn { role: "user" | "assistant"; content: string; actions?: { label: string; to: string }[] }

const GREETING: Turn = {
  role: "assistant",
  content: "Hello. I can help you book a token or a home visit, find a medicine, or answer questions about CareConnect. I can't diagnose or prescribe.",
};
const SUGGESTIONS = ["Book a home checkup", "How do I cancel?"];
const WANTS_BOOKING = /\b(book|need|want|get)\b.*\b(token|doctor|appointment)\b|available doctors?/i;

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([GREETING]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const [booking, setBooking] = useState(false);
  // On a hospital page, booking starts with that hospital.
  const hospitalId = useMatch("/hospitals/:id")?.params.id;

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy, open, booking]);

  const send = async (message: string) => {
    if (!message.trim() || busy) return;
    if (WANTS_BOOKING.test(message) && !/how|cancel|home/i.test(message)) {
      setText("");
      return setBooking(true);
    }
    const next: Turn[] = [...turns, { role: "user", content: message.trim() }];
    setTurns(next);
    setText("");
    setBusy(true);
    try {
      const history = next.slice(1).slice(-12).map(({ role, content }) => ({ role, content: content.slice(0, 2000) }));
      const res = await api<{ reply: string; actions: Turn["actions"] }>("/assistant/chat", { body: { messages: history } });
      setTurns([...next, { role: "assistant", content: res.reply.slice(0, 2000), actions: res.actions }]);
    } catch (e) {
      setTurns([...next, { role: "assistant", content: (e as Error).message }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="CareConnect assistant"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className="fixed inset-x-3 bottom-22 z-50 flex h-[min(560px,70vh)] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-2xl sm:left-auto sm:w-96"
          >
            <div className="bg-pine-800 px-5 py-4 text-white">
              <p className="font-display font-bold">CareConnect assistant</p>
              <p className="text-xs text-pine-200">In an emergency, call 108.</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {turns.map((t, i) => (
                <div key={i} className={t.role === "user" ? "flex justify-end" : ""}>
                  <div className="max-w-[85%]">
                    <p className={`rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${t.role === "user" ? "rounded-br-md bg-pine-800 text-white" : "rounded-bl-md bg-pine-50"}`}>
                      {t.content}
                    </p>
                    {t.actions?.map((a) => (
                      <Link key={a.to} to={a.to} onClick={() => setOpen(false)} className="mt-2 mr-2 inline-block rounded-full border border-pine-500 px-3 py-1 text-xs font-bold text-pine-800 hover:bg-pine-100">
                        {a.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              {busy && <p className="text-sm text-muted">Typing…</p>}
              {booking ? (
                <ChatBooking key={hospitalId} hospitalId={hospitalId} onClose={() => setBooking(false)} />
              ) : (
                <button onClick={() => setBooking(true)} className="rounded-full bg-pine-800 px-3.5 py-1.5 text-xs font-bold text-white">
                  {hospitalId ? "Book a token at this hospital" : "Book a token"}
                </button>
              )}
              {turns.length === 1 && !booking && (
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-pine-500">
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <div ref={end} />
            </div>
            <form onSubmit={(e: FormEvent) => (e.preventDefault(), send(text))} className="flex gap-2 border-t border-line p-3">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask about bookings, medicines…" aria-label="Message" className="field" />
              <button type="submit" disabled={busy || !text.trim()} aria-label="Send message" className="grid size-11 shrink-0 place-items-center rounded-xl bg-pine-800 text-white disabled:opacity-40">
                <Send className="size-4.5" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close assistant" : "Open assistant"} className="fixed right-4 bottom-4 z-50 grid size-14 place-items-center rounded-full bg-marigold text-ink shadow-lg transition hover:scale-105">
        {open ? <X /> : <MessageCircle />}
      </button>
    </div>
  );
}
