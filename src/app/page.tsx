"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_CARTA_LENGTH, type CartaPublica } from "@/lib/santa";

type TabBuzon = "postal" | "recientes";

interface SugerenciaRapida {
  etiqueta: string;
  emoji: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: readonly SugerenciaRapida[] = [
  {
    etiqueta: "Agradecer por este año",
    emoji: "🎄",
    texto:
      "Querido Santa, este año quiero darte las gracias por los momentos bonitos que viví con mi familia y amigos. Deseo que esta Navidad traiga mucha paz y alegría a todos.",
  },
  {
    etiqueta: "Preguntar por Rodolfo y los elfos",
    emoji: "🦌",
    texto:
      "Querido Santa, ¿cómo están Rodolfo y los elfos en el taller? Espero que estén tomando chocolate caliente y preparando el trineo para una noche mágica.",
  },
  {
    etiqueta: "Contar una buena acción",
    emoji: "⭐",
    texto:
      "Querido Santa, este año me esforcé mucho por ayudar en casa, compartir con quienes más lo necesitan y ser amable cada día. Me haría muy feliz recibir tu saludo.",
  },
  {
    etiqueta: "Pedir un deseo especial",
    emoji: "🎁",
    texto:
      "Querido Santa, más que juguetes, este año quiero pedir salud, unión y muchas sonrisas para mi hogar. Prometo dejar galletas y leche junto al árbol.",
  },
];

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return "Recién recibida";
  }
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(fecha);
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [tabActiva, setTabActiva] = useState<TabBuzon>("postal");
  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);

  const [postalActual, setPostalActual] = useState<CartaPublica | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaPublica[]>([]);

  const cartaTextareaRef = useRef<HTMLTextAreaElement>(null);

  async function obtenerCartasServidor(): Promise<CartaPublica[]> {
    const res = await fetch("/api/cartas", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("No se pudieron cargar las cartas recientes.");
    }
    const data = (await res.json()) as { cartas?: CartaPublica[] };
    return Array.isArray(data.cartas) ? data.cartas : [];
  }

  async function cargarCartasRecientes() {
    setCargandoRecientes(true);
    setErrorRecientes(null);
    try {
      const cartas = await obtenerCartasServidor();
      setCartasRecientes(cartas);
    } catch {
      setErrorRecientes(
        "No fue posible consultar el buzón de cartas recientes en este momento."
      );
    } finally {
      setCargandoRecientes(false);
    }
  }

  useEffect(() => {
    let cancelado = false;

    obtenerCartasServidor()
      .then((cartas) => {
        if (!cancelado) {
          setCartasRecientes(cartas);
          setErrorRecientes(null);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setErrorRecientes(
            "No fue posible consultar el buzón de cartas recientes en este momento."
          );
        }
      })
      .finally(() => {
        if (!cancelado) {
          setCargandoRecientes(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, []);

  function aplicarSugerencia(texto: string) {
    setErrorFormulario(null);
    setCarta(texto.slice(0, MAX_CARTA_LENGTH));
    cartaTextareaRef.current?.focus();
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorFormulario(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setErrorFormulario(
        "Por favor completa tu nombre, tu ciudad y tu carta para Santa."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setErrorFormulario(
        `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const esperaVisual = new Promise((resolve) => setTimeout(resolve, 650));
      const [res] = await Promise.all([
        fetch("/api/carta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            carta: cartaLimpia,
          }),
        }),
        esperaVisual,
      ]);

      const data = (await res.json()) as {
        respuesta?: string;
        carta?: CartaPublica;
        error?: string;
      };

      const respuestaTexto =
        typeof data.respuesta === "string" && data.respuesta.trim()
          ? data.respuesta.trim()
          : data.carta?.respuesta;

      if (!res.ok || !respuestaTexto) {
        setErrorFormulario(
          data.error ?? "Ocurrió un problema al enviar tu carta al Polo Norte."
        );
        return;
      }

      const registroMostrar: CartaPublica = data.carta ?? {
        id: `${Date.now()}`,
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        respuesta: respuestaTexto,
        createdAt: new Date().toISOString(),
      };

      setPostalActual(registroMostrar);
      setCartasRecientes((prev) =>
        [
          registroMostrar,
          ...prev.filter((item) => item.id !== registroMostrar.id),
        ].slice(0, 20)
      );
      setCarta("");
    } catch {
      setErrorFormulario(
        "No pudimos comunicarnos con el Polo Norte. Inténtalo nuevamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  function verPostalDeHistorial(registro: CartaPublica) {
    setPostalActual(registro);
    setTabActiva("postal");
  }

  const longitudCarta = carta.length;
  const cercaDelLimite = longitudCarta >= MAX_CARTA_LENGTH - 50;

  return (
    <div className="flex-1 flex flex-col">
      {/* Encabezado festivo colorido */}
      <header className="border-b-4 border-amber-300/75 bg-gradient-to-r from-[#881337]/95 via-[#b91c1c]/95 to-[#14532d]/95 text-white shadow-lg shadow-slate-950/25 backdrop-blur-md">
        <div className="candy-ribbon h-2 w-full" aria-hidden="true" />
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div
              aria-hidden="true"
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-amber-300 text-[#7f1d1d] shadow-md ring-2 ring-white/60"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-7 w-7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.75 7.5v9a2.25 2.25 0 0 1-2.25 2.25h-15A2.25 2.25 0 0 1 2.25 16.5v-9m19.5 0A2.25 2.25 0 0 0 19.5 5.25h-15A2.25 2.25 0 0 0 2.25 7.5m19.5 0-8.69 5.793a2.25 2.25 0 0 1-2.62 0L2.25 7.5"
                />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200">
                Oficina Postal del Polo Norte
              </p>
              <h1 className="font-serif text-2xl font-bold tracking-tight text-white drop-shadow-xs sm:text-3xl">
                La Correspondencia de Santa
              </h1>
            </div>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200/45 bg-white/15 px-4 py-1.5 text-xs font-semibold text-amber-50 backdrop-blur-xs">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]"
            />
            Trineo Expreso activo · Respuesta inmediata
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles sobre el bosque ártico */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
          {/* Panel Izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-5 overflow-hidden rounded-3xl border-2 border-amber-300/65 bg-[#fffdf9]/92 shadow-2xl shadow-slate-950/30 backdrop-blur-md"
          >
            <div className="candy-ribbon h-2 w-full" aria-hidden="true" />
            <div className="p-5 sm:p-7">
              <div className="mb-5 border-b border-amber-900/12 pb-4">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#991b1b]">
                  <span>✉️</span> Envío directo a Laponia
                </div>
                <h2
                  id="titulo-formulario"
                  className="mt-2 font-serif text-xl font-bold text-[#1f2937] sm:text-2xl"
                >
                  Escribe tu carta para Santa
                </h2>
                <p className="mt-1 text-sm text-[#4b5563]">
                  Cuéntale cómo te fue este año, dónde vives y cuál es tu mayor
                  deseo navideño.
                </p>
              </div>

              <form onSubmit={manejarEnvio} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="nombre"
                    className="block text-sm font-bold text-[#1f2937]"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="nombre"
                    name="nombre"
                    type="text"
                    maxLength={80}
                    required
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      if (errorFormulario) setErrorFormulario(null);
                    }}
                    placeholder="Ej. Sofía Martínez"
                    className="mt-1.5 w-full rounded-xl border-2 border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1f2937] placeholder:text-gray-400 shadow-xs transition focus:border-[#b91c1c] focus:outline-none focus:ring-2 focus:ring-[#b91c1c]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ciudad"
                    className="block text-sm font-bold text-[#1f2937]"
                  >
                    Tu ciudad
                  </label>
                  <input
                    id="ciudad"
                    name="ciudad"
                    type="text"
                    maxLength={80}
                    required
                    value={ciudad}
                    onChange={(e) => {
                      setCiudad(e.target.value);
                      if (errorFormulario) setErrorFormulario(null);
                    }}
                    placeholder="Ej. Guadalajara"
                    className="mt-1.5 w-full rounded-xl border-2 border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1f2937] placeholder:text-gray-400 shadow-xs transition focus:border-[#b91c1c] focus:outline-none focus:ring-2 focus:ring-[#b91c1c]/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="carta"
                      className="block text-sm font-bold text-[#1f2937]"
                    >
                      Tu carta para Santa
                    </label>
                    <span
                      aria-live="polite"
                      className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                        cercaDelLimite
                          ? "bg-red-100 text-[#991b1b]"
                          : "bg-amber-100/80 text-[#78350f]"
                      }`}
                    >
                      {longitudCarta} / {MAX_CARTA_LENGTH}
                    </span>
                  </div>
                  <textarea
                    ref={cartaTextareaRef}
                    id="carta"
                    name="carta"
                    rows={5}
                    maxLength={MAX_CARTA_LENGTH}
                    required
                    value={carta}
                    onChange={(e) => {
                      setCarta(e.target.value);
                      if (errorFormulario) setErrorFormulario(null);
                    }}
                    placeholder="Querido Santa, este año quiero contarte..."
                    className="mt-1.5 w-full resize-y rounded-xl border-2 border-amber-900/15 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#1f2937] placeholder:text-gray-400 shadow-xs transition focus:border-[#b91c1c] focus:outline-none focus:ring-2 focus:ring-[#b91c1c]/20"
                  />
                </div>

                {/* Chips de sugerencias rápidas */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#15803d]">
                    Sugerencias rápidas para tu carta
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                      <button
                        key={sugerencia.etiqueta}
                        type="button"
                        onClick={() => aplicarSugerencia(sugerencia.texto)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#14532d] shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-700/50 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-[#15803d]/30 cursor-pointer"
                      >
                        <span aria-hidden="true">{sugerencia.emoji}</span>
                        <span>{sugerencia.etiqueta}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {errorFormulario && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-[#991b1b]"
                  >
                    {errorFormulario}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#991b1b] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-red-900/25 ring-2 ring-amber-300/60 transition hover:from-[#991b1b] hover:to-[#7f1d1d] hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#b91c1c] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"
                    />
                  </svg>
                  {enviando ? "Enviando..." : "Enviar carta al Polo Norte"}
                </button>
              </form>
            </div>
          </section>

          {/* Panel Derecho: Buzón Postal Navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="lg:col-span-7 overflow-hidden rounded-3xl border-2 border-amber-300/65 bg-[#fffdf9]/92 shadow-2xl shadow-slate-950/30 backdrop-blur-md"
          >
            <div className="candy-ribbon h-2 w-full" aria-hidden="true" />
            <div className="p-5 sm:p-7">
              <div className="flex flex-col gap-4 border-b border-amber-900/12 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2
                    id="titulo-buzon"
                    className="font-serif text-xl font-bold text-[#1f2937] sm:text-2xl"
                  >
                    Buzón postal navideño
                  </h2>
                  <p className="mt-0.5 text-sm text-[#4b5563]">
                    Revisa tu postal de respuesta o explora las cartas enviadas.
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Secciones del buzón postal"
                  className="inline-flex rounded-xl border border-amber-900/15 bg-amber-100/70 p-1 self-start sm:self-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tabActiva === "postal"}
                    onClick={() => setTabActiva("postal")}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm cursor-pointer ${
                      tabActiva === "postal"
                        ? "bg-[#b91c1c] text-white shadow-xs"
                        : "text-[#374151] hover:text-[#111827]"
                    }`}
                  >
                    Postal de Santa
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tabActiva === "recientes"}
                    onClick={() => {
                      setTabActiva("recientes");
                      void cargarCartasRecientes();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm cursor-pointer ${
                      tabActiva === "recientes"
                        ? "bg-[#15803d] text-white shadow-xs"
                        : "text-[#374151] hover:text-[#111827]"
                    }`}
                  >
                    Cartas recientes
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
                        tabActiva === "recientes"
                          ? "bg-white/25 text-white"
                          : "bg-amber-900/15 text-[#1f2937]"
                      }`}
                    >
                      {cartasRecientes.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Contenido de pestaña: Postal de Santa */}
              {tabActiva === "postal" && (
                <div role="tabpanel" className="mt-5">
                  {enviando ? (
                    <div
                      aria-live="polite"
                      className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#b91c1c]/35 bg-gradient-to-b from-amber-50 to-red-50/60 p-8 text-center"
                    >
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#b91c1c] text-amber-200 shadow-md">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-8 w-8 animate-bounce"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21.75 7.5v9a2.25 2.25 0 0 1-2.25 2.25h-15A2.25 2.25 0 0 1 2.25 16.5v-9m19.5 0A2.25 2.25 0 0 0 19.5 5.25h-15A2.25 2.25 0 0 0 2.25 7.5m19.5 0-8.69 5.793a2.25 2.25 0 0 1-2.62 0L2.25 7.5"
                          />
                        </svg>
                      </div>
                      <p className="font-serif text-lg font-bold text-[#991b1b]">
                        Los elfos están entregando tu carta...
                      </p>
                      <p className="mt-2 max-w-sm text-sm text-[#4b5563]">
                        Rodolfo está iluminando el camino sobre el bosque nevado
                        para traerte la respuesta de Santa.
                      </p>
                    </div>
                  ) : postalActual ? (
                    <article className="airmail-frame rounded-2xl p-2.5 shadow-md">
                      <div className="rounded-xl bg-[#fffdf9] p-5 sm:p-7">
                        {/* Cabecera de la postal */}
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-amber-900/15 pb-4">
                          <div>
                            <span className="inline-block rounded-md bg-red-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#991b1b]">
                              Correo Aéreo · Polo Norte
                            </span>
                            <p className="mt-2 text-sm font-semibold text-[#1f2937]">
                              Para:{" "}
                              <span className="text-[#991b1b]">
                                {postalActual.nombre}
                              </span>{" "}
                              · {postalActual.ciudad}
                            </p>
                            <p className="text-xs text-[#4b5563]">
                              {formatearFecha(postalActual.createdAt)}
                            </p>
                          </div>

                          {/* Matasellos y estampilla postal */}
                          <div className="flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="hidden sm:flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#15803d]/55 bg-emerald-50/70 text-center text-[9px] font-bold uppercase leading-tight tracking-wider text-[#14532d] -rotate-12"
                            >
                              <span>Polo</span>
                              <span>Norte</span>
                              <span className="text-[8px] font-normal">
                                Expreso
                              </span>
                            </div>
                            <div
                              aria-hidden="true"
                              className="flex h-20 w-16 flex-col items-center justify-between rounded-lg border-2 border-amber-500/70 bg-gradient-to-b from-amber-50 to-amber-100/70 p-1.5 shadow-xs"
                            >
                              <span className="text-[8px] font-bold uppercase tracking-wider text-[#991b1b]">
                                Navidad
                              </span>
                              <svg
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="h-7 w-7 text-[#15803d]"
                              >
                                <path d="M12 2.5 14.4 7.6l5.6.7-4.1 3.9 1 5.6L12 15.1l-4.9 2.7 1-5.6L4 8.3l5.6-.7L12 2.5Z" />
                              </svg>
                              <span className="text-[8px] font-bold text-[#78350f]">
                                25 DIC
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Cuerpo de la respuesta de Santa */}
                        <div className="mt-5 font-serif text-[15px] leading-relaxed text-[#1f2937] whitespace-pre-line sm:text-base">
                          {postalActual.respuesta}
                        </div>

                        {/* Pie de postal */}
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/10 pt-4 text-xs text-[#4b5563]">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#991b1b]">
                            <span aria-hidden="true">🎅</span>
                            Sellado en el Taller de Santa · Polo Norte
                          </span>
                          <span className="font-semibold text-[#15803d]">
                            Respuesta enviada a {postalActual.ciudad}
                          </span>
                        </div>
                      </div>
                    </article>
                  ) : (
                    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-900/15 bg-gradient-to-b from-amber-50/80 to-emerald-50/50 p-8 text-center">
                      <div
                        aria-hidden="true"
                        className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#b91c1c] to-[#15803d] text-white shadow-md"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-8 w-8"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
                          />
                        </svg>
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#1f2937]">
                        Tu buzón está esperando tu primera carta
                      </h3>
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4b5563]">
                        Completa el formulario de la izquierda y presiona{" "}
                        <strong className="font-semibold text-[#991b1b]">
                          &ldquo;Enviar carta al Polo Norte&rdquo;
                        </strong>{" "}
                        para recibir aquí una postal ilustrada de Santa Claus.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Contenido de pestaña: Cartas recientes */}
              {tabActiva === "recientes" && (
                <div role="tabpanel" className="mt-5">
                  {cargandoRecientes ? (
                    <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-amber-900/10 bg-amber-50/60 p-6 text-sm font-medium text-[#4b5563]">
                      Cargando correspondencia reciente...
                    </div>
                  ) : errorRecientes ? (
                    <div
                      role="alert"
                      className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-[#991b1b]"
                    >
                      <p className="font-medium">{errorRecientes}</p>
                      <button
                        type="button"
                        onClick={() => void cargarCartasRecientes()}
                        className="mt-3 rounded-lg bg-[#991b1b] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7f1d1d] cursor-pointer"
                      >
                        Reintentar
                      </button>
                    </div>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-900/15 bg-amber-50/70 p-8 text-center">
                      <p className="font-serif text-lg font-bold text-[#1f2937]">
                        Aún no hay cartas en el buzón
                      </p>
                      <p className="mt-1.5 max-w-sm text-sm text-[#4b5563]">
                        Sé la primera persona en enviar una carta al Polo Norte
                        y aparecerá listada aquí.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-3.5 max-h-[520px] overflow-y-auto pr-1">
                      {cartasRecientes.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-2xl border border-amber-900/15 bg-gradient-to-r from-amber-50/80 to-white p-4 shadow-2xs transition hover:border-[#15803d]/45 hover:shadow-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#1f2937]">
                                {item.nombre}{" "}
                                <span className="font-normal text-[#4b5563]">
                                  desde {item.ciudad}
                                </span>
                              </p>
                              <p className="text-xs text-[#4b5563]">
                                {formatearFecha(item.createdAt)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => verPostalDeHistorial(item)}
                              className="rounded-lg border border-[#b91c1c]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#b91c1c] transition hover:bg-[#b91c1c] hover:text-white cursor-pointer"
                            >
                              Ver postal de Santa
                            </button>
                          </div>

                          <p className="mt-2.5 line-clamp-3 font-serif text-sm leading-relaxed text-[#374151]">
                            {item.respuesta}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
