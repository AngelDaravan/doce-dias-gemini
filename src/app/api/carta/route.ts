import { randomUUID } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { guardarCarta, obtenerCartasRecientes } from "@/lib/cartas-store";
import {
  MAX_CAMPO_CORTO_LENGTH,
  MAX_CARTA_LENGTH,
  type CartaPublica,
} from "@/lib/santa";

export const dynamic = "force-dynamic";

const MODELO_GEMINI = "gemini-3.5-flash";

const ai = new GoogleGenAI({
  vertexai: true,
  project: process.env.GOOGLE_CLOUD_PROJECT ?? "",
  location: process.env.VERTEX_AI_LOCATION ?? "global",
});

interface CuerpoCartaRequest {
  nombre?: unknown;
  ciudad?: unknown;
  carta?: unknown;
}

function normalizarCampo(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

export async function GET() {
  try {
    const cartas = await obtenerCartasRecientes();
    return NextResponse.json({ cartas }, { status: 200 });
  } catch (error) {
    console.error("Error al consultar las cartas en Firestore:", error);
    return NextResponse.json(
      { error: "No fue posible consultar las cartas recientes en Firestore." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: CuerpoCartaRequest;

  try {
    body = (await request.json()) as CuerpoCartaRequest;
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser JSON válido." },
      { status: 400 }
    );
  }

  const nombre = normalizarCampo(body?.nombre);
  const ciudad = normalizarCampo(body?.ciudad);
  const carta = normalizarCampo(body?.carta);

  if (!nombre || !ciudad || !carta) {
    return NextResponse.json(
      {
        error:
          "Por favor completa tu nombre, tu ciudad y tu carta para Santa antes de enviarla.",
      },
      { status: 400 }
    );
  }

  if (nombre.length > MAX_CAMPO_CORTO_LENGTH) {
    return NextResponse.json(
      {
        error: `El nombre no puede superar los ${MAX_CAMPO_CORTO_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  if (ciudad.length > MAX_CAMPO_CORTO_LENGTH) {
    return NextResponse.json(
      {
        error: `La ciudad no puede superar los ${MAX_CAMPO_CORTO_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  if (carta.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  let respuesta = "";

  try {
    const result = await ai.models.generateContent({
      model: MODELO_GEMINI,
      contents: `Remitente: ${nombre}\nCiudad: ${ciudad}\nCarta:\n${carta}`,
      config: {
        systemInstruction:
          "Eres Santa Claus respondiendo desde tu taller en el Polo Norte. Redacta una postal navideña cálida, alegre y personal en español dirigida al remitente por su nombre y mencionando su ciudad. Responde con cariño a lo que escribió en su carta, menciona de forma natural a los elfos, a Rodolfo o al trineo, y despídete firmando como Santa Claus. Mantén una extensión de 2 o 3 párrafos breves sin usar formato Markdown.",
      },
    });

    respuesta = result.text?.trim() ?? "";
  } catch (error) {
    console.error("Error al generar la respuesta de Santa con Vertex AI:", error);
    return NextResponse.json(
      {
        error:
          "No se pudo conectar con el taller de Santa en Vertex AI en este momento.",
      },
      { status: 502 }
    );
  }

  if (!respuesta) {
    return NextResponse.json(
      {
        error:
          "Santa no pudo terminar de escribir la postal. Inténtalo de nuevo en unos segundos.",
      },
      { status: 502 }
    );
  }

  let docId: string;
  try {
    docId = await guardarCarta({ nombre, ciudad, carta, respuesta });
  } catch (error) {
    console.error(
      "Error al guardar la carta en Firestore (se devuelve igualmente la respuesta de Santa):",
      error
    );
    docId = randomUUID();
  }

  const postal: CartaPublica = {
    id: docId,
    nombre,
    ciudad,
    respuesta,
    createdAt: new Date().toISOString(),
  };

  return NextResponse.json(
    {
      respuesta,
      carta: postal,
    },
    { status: 201 }
  );
}
