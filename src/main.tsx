import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import {
  CircleUserRound,
  Check,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { useStore, db } from "./store";
import { landscape } from "./landscape";
import {
  date,
  key,
  shift,
  due,
  count,
  streak,
  mark,
  icons,
  blank,
  parse,
  type Data,
  type Habit,
  type Task,
} from "./model";
import "./style.css";
const week = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
  tabs = ["Hoje", "Agenda", "Progresso"];
const fmt = (d: string) =>
  date(d).toLocaleDateString("pt-BR", { dateStyle: "medium" });
function Banner({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => landscape(ref.current!.getContext("2d")), []);
  return (
    <section>
      <canvas ref={ref} width={540} height={110} />
      <div>{children}</div>
    </section>
  );
}
function App({ user }: { user: User | null }) {
  const { query, mutation } = useStore(user?.id || "");
  const [today, setToday] = useState(() => key()),
    [sel, select] = useState(today),
    [page, go] = useState(0),
    [month, setMonth] = useState(today.slice(0, 7));
  const [editor, setEditor] = useState<{
    k: "h" | "t";
    i: number;
    snapshot: Data;
    rev: number;
  } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const timer = setInterval(() => {
      const d = key();
      if (d !== today) {
        setToday(d);
        if (sel === today) select(d);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [sel, today]);
  if (!query.data)
    return (
      <main className="p-10">
        {query.isError ? (
          <>
            <p>Falha ao carregar seus dados.</p>
            <Button onClick={() => query.refetch()}>Tentar novamente</Button>
            {user && <Button onClick={() => db?.auth.signOut()}>Sair</Button>}
          </>
        ) : (
          "Carregando…"
        )}
      </main>
    );
  const { payload: data, revision } = query.data;
  function save(payload: Data, rev = revision) {
    if (mutation.isPending) return;
    mutation.mutate({ payload, revision: rev });
    dialog.current?.close();
  }
  function open(k?: "h" | "t", i = -1) {
    setEditor(k ? { k, i, snapshot: data, rev: revision } : null);
    dialog.current?.showModal();
  }
  const total = (p: string) => data.h.reduce((s, h) => s + count(h, p), 0),
    xp = total("") * 10,
    level = 1 + Math.floor(xp / 100),
    period = page === 2 ? month : sel.slice(0, 7);
  const list = data.h.filter((h) => page === 2 || due(h, sel)),
    tasks = data.t
      .filter((t) => page === 1 || !t.done)
      .sort(
        (a, b) =>
          Number(!!a.done) - Number(!!b.done) || a.date.localeCompare(b.date),
      );
  function item(a: Habit | Task) {
    const h = "log" in a,
      i = h ? data.h.indexOf(a) : data.t.indexOf(a),
      done = h ? a.log.includes(sel) : !!a.done;
    return (
      <article key={i}>
        {page !== 2 && (
          <button
            aria-label={"Concluir " + a.name}
            aria-pressed={done}
            disabled={mutation.isPending || (h && sel > today)}
            className={"check " + (done ? "done" : "")}
            onClick={() => {
              const next = structuredClone(data);
              if (h) next.h[i] = mark(a, sel, today);
              else next.t[i].done = !done;
              save(next);
            }}
          >
            {done && <Check size={20} />}
          </button>
        )}
        <span className="icon">{h ? a.icon : "📌"}</span>
        <div>
          <b>{a.name}</b>
          <small>
            {h
              ? page === 2
                ? `${count(a, period)} no mês · ${count(a, period.slice(0, 4))} no ano · ${a.log.length} no total`
                : (a.days.length === 7
                    ? "Todos os dias"
                    : a.days.map((d) => week[d]).join(", ")) + " · +10 XP"
              : fmt(a.date) + (!done && a.date < today ? " · Atrasada" : "")}
          </small>
        </div>
        {h && a.fire && (
          <span title="Ofensiva atual" className="fire">
            🔥 {streak(a, today)}
          </span>
        )}
        <button
          aria-label={"Editar " + a.name}
          className="more"
          onClick={() => open(h ? "h" : "t", i)}
        >
          <Ellipsis size={18} />
        </button>
      </article>
    );
  }
  const agenda = (
    <div className="card">
      <div className="row">
        <h2>{page ? "Tarefas" : "Próximas tarefas"}</h2>
        <Button variant="link" onClick={() => open("t")}>
          ＋ Tarefa
        </Button>
      </div>
      {tasks.length ? (
        tasks.slice(0, page ? Infinity : 4).map(item)
      ) : (
        <div className="empty">
          <span>🗓️</span>Nenhuma tarefa pendente
        </div>
      )}
      {!page && (
        <Button variant="link" onClick={() => go(1)}>
          Ver agenda →
        </Button>
      )}
    </div>
  );
  const current = editor?.snapshot.h[editor.i] || blank(),
    task = editor?.snapshot.t[editor.i];
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor) return;
    const { k, i, snapshot, rev } = editor,
      next = structuredClone(snapshot),
      form = new FormData(e.currentTarget),
      name = String(form.get("title")).trim(),
      days = form.getAll("days").map(Number);
    if (!name || (k === "h" && !days.length))
      return alert("Informe um nome e escolha os dias do hábito.");
    const pos = i < 0 ? next[k].length : i;
    if (k === "h")
      next.h[pos] = {
        ...current,
        name,
        icon: String(form.get("icon")),
        fire: form.has("fire"),
        days,
      };
    else next.t[pos] = { ...task, name, date: String(form.get("date")) };
    save(next, rev);
  }
  return (
    <>
      <header>
        <div>
          <strong>
            <i>ϟ</i> Ritmo
          </strong>
          <nav>
            {tabs.map((t, i) => (
              <button
                key={t}
                className={page === i ? "active" : ""}
                onClick={() => {
                  go(i);
                  select(today);
                }}
              >
                {t}
              </button>
            ))}
          </nav>
          <button aria-label="Conta e backup" onClick={() => open()}>
            <CircleUserRound />
          </button>
        </div>
      </header>
      <main>
        <Banner>
          <b>★　Nível {level}</b>
          <h1>{page ? tabs[page] : "Meu dia"}</h1>
          <span>
            {page === 1
              ? "Suas tarefas com data marcada"
              : page === 2
                ? "Seu histórico de hábitos"
                : total(today) +
                  " de " +
                  data.h.filter((h) => due(h, today)).length +
                  " hábitos concluídos hoje"}
          </span>
          <progress value={xp % 100} max={100} />
          <small>
            {xp % 100} / 100 XP · Nível {level + 1}
          </small>
        </Banner>
        {mutation.isError && (
          <p role="alert" className="mb-4 text-red-700">
            Não foi possível salvar. Confira a conexão e o histórico atualizado
            antes de repetir a alteração.
          </p>
        )}
        {page === 1 ? (
          agenda
        ) : (
          <div className="grid">
            <div className="card">
              <div className="row">
                <h2>{page ? "Meus hábitos" : "Hábitos do dia"}</h2>
                <Button onClick={() => open("h")}>＋ Novo hábito</Button>
              </div>
              {page ? (
                <input
                  aria-label="Período"
                  type="month"
                  value={month}
                  onChange={(e) => e.target.value && setMonth(e.target.value)}
                />
              ) : (
                <>
                  <div className="row mt-3">
                    <button
                      aria-label="Semana anterior"
                      onClick={() => select(shift(sel, -7))}
                    >
                      <ChevronLeft />
                    </button>
                    <button onClick={() => select(today)}>
                      {fmt(sel)} · {sel === today ? "Hoje" : "Voltar a hoje"}
                    </button>
                    <button
                      aria-label="Próxima semana"
                      onClick={() => select(shift(sel, 7))}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                  <div className="week">
                    {week.map((w, i) => {
                      const d = shift(sel, i - date(sel).getDay());
                      return (
                        <button
                          key={w}
                          className={sel === d ? "chosen" : ""}
                          onClick={() => select(d)}
                        >
                          {w}
                          <b>{date(d).getDate()}</b>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              {list.length ? (
                list.map(item)
              ) : (
                <p className="empty">Sem hábitos para este período.</p>
              )}
            </div>
            <aside>
              <div className="card">
                <div className="row">
                  <h2>Hábitos concluídos</h2>
                  {!page && (
                    <Button
                      variant="link"
                      onClick={() => {
                        setMonth(period);
                        go(2);
                      }}
                    >
                      Detalhes →
                    </Button>
                  )}
                </div>
                <div className="stats">
                  {[
                    [period, "Mês"],
                    [period.slice(0, 4), "Ano"],
                    ["", "Total"],
                  ].map(([p, l]) => (
                    <div key={l}>
                      <b>{total(p)}</b>
                      <small>{l}</small>
                    </div>
                  ))}
                </div>
              </div>
              {page ? (
                <div className="card">
                  🔥 A ofensiva conta os dias programados em sequência. Dias de
                  descanso preservam a série. Cada conclusão vale 10 XP.
                </div>
              ) : (
                agenda
              )}
            </aside>
          </div>
        )}
        <div className="row my-6">
          <small>
            {mutation.isPending
              ? "Salvando…"
              : user
                ? "Conta conectada"
                : "Dados neste navegador"}
          </small>
          <Button variant="link" onClick={() => open()}>
            Conta e backup
          </Button>
        </div>
      </main>
      <dialog ref={dialog} onClose={() => setEditor(null)}>
        <div className="row">
          <h2>
            {editor
              ? editor.i < 0
                ? editor.k === "h"
                  ? "Novo hábito"
                  : "Nova tarefa"
                : "Editar"
              : "Conta e backup"}
          </h2>
          <button aria-label="Fechar" onClick={() => dialog.current?.close()}>
            ✕
          </button>
        </div>
        {editor ? (
          <form onSubmit={submit}>
            <label>
              Nome
              <input
                required
                maxLength={100}
                name="title"
                defaultValue={editor.snapshot[editor.k][editor.i]?.name}
              />
            </label>
            {editor.k === "h" ? (
              <>
                <label>
                  Ícone
                  <select name="icon" defaultValue={current.icon}>
                    {icons.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                Dias da semana
                <div className="days">
                  {week.map((w, d) => (
                    <label key={w}>
                      {w}
                      <input
                        type="checkbox"
                        name="days"
                        value={d}
                        defaultChecked={current.days.includes(d)}
                      />
                    </label>
                  ))}
                </div>
                <label>
                  <input
                    type="checkbox"
                    name="fire"
                    defaultChecked={current.fire}
                  />{" "}
                  🔥 Acompanhar ofensiva
                </label>
                <small>
                  Alterar os dias recalcula a sequência. As conclusões continuam
                  no histórico.
                </small>
              </>
            ) : (
              <label>
                Data
                <input
                  type="date"
                  required
                  name="date"
                  defaultValue={task?.date || sel}
                />
              </label>
            )}
            <div className="row mt-4">
              {editor.i >= 0 && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    if (confirm("Excluir este item e seu histórico?")) {
                      const next = structuredClone(editor.snapshot);
                      next[editor.k].splice(editor.i, 1);
                      save(next, editor.rev);
                    }
                  }}
                >
                  Excluir
                </Button>
              )}
              <Button disabled={mutation.isPending}>Salvar</Button>
            </div>
          </form>
        ) : (
          <>
            <p>
              {user
                ? user.email
                : "Os registros locais ficam neste navegador. Para transferi-los, exporte o backup e importe após entrar."}
            </p>
            {user ? (
              <Button onClick={() => db?.auth.signOut()}>Sair</Button>
            ) : db ? (
              <Button
                onClick={async () => {
                  const { error } = await db!.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: location.origin },
                  });
                  if (error) alert(error.message);
                }}
              >
                Entrar com Google
              </Button>
            ) : (
              <small>
                Sincronização indisponível até configurar o Supabase.
              </small>
            )}
            <hr className="my-4 border-gray-200" />
            <Button
              variant="link"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(data)], {
                    type: "application/json",
                  }),
                );
                a.download = "ritmo-" + today + ".json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              Exportar backup
            </Button>
            <label>
              Importar backup JSON
              <input
                type="file"
                accept=".json"
                disabled={mutation.isPending}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    const next = parse(await f.text());
                    if (
                      confirm(
                        "Substituir os dados " +
                          (user ? "desta conta" : "locais") +
                          " pelos do arquivo?",
                      )
                    )
                      save(next);
                  } catch {
                    alert("Arquivo inválido.");
                  }
                }}
              />
            </label>
          </>
        )}
      </dialog>
    </>
  );
}
function Root() {
  const [user, set] = useState<User | null | undefined>(db ? undefined : null);
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((_, s) => set(s?.user ?? null));
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  return user === undefined ? (
    <p>Carregando…</p>
  ) : (
    <App key={user?.id || "local"} user={user} />
  );
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, gcTime: 0 } },
});
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <Root />
  </QueryClientProvider>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
