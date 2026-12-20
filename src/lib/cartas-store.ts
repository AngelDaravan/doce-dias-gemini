import { FieldValue, Firestore, type Timestamp } from "@google-cloud/firestore";
import type { CartaInput, CartaPublica } from "./santa";

const MAX_CARTAS_RECIENTES = 20;
const FIRESTORE_PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT;
const FIRESTORE_DATABASE_ID = process.env.FIRESTORE_DATABASE_ID ?? "(default)";
const COLECCION_CARTAS = "cartas";

const globalParaFirestore = globalThis as typeof globalThis & {
  __correspondenciaSantaFirestore?: Firestore;
};

function getFirestoreClient(): Firestore {
  if (!globalParaFirestore.__correspondenciaSantaFirestore) {
    globalParaFirestore.__correspondenciaSantaFirestore = new Firestore({
      ...(FIRESTORE_PROJECT_ID ? { projectId: FIRESTORE_PROJECT_ID } : {}),
      databaseId: FIRESTORE_DATABASE_ID,
    });
  }
  return globalParaFirestore.__correspondenciaSantaFirestore;
}

export interface GuardarCartaInput extends CartaInput {
  respuesta: string;
}

export async function guardarCarta({
  nombre,
  ciudad,
  carta,
  respuesta,
}: GuardarCartaInput): Promise<string> {
  const db = getFirestoreClient();
  const docRef = db.collection(COLECCION_CARTAS).doc();
  await docRef.set({
    nombre,
    ciudad,
    carta,
    respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

function normalizarCreatedAt(valor: unknown): string {
  if (
    valor &&
    typeof valor === "object" &&
    "toDate" in valor &&
    typeof (valor as Timestamp).toDate === "function"
  ) {
    return (valor as Timestamp).toDate().toISOString();
  }
  if (typeof valor === "string") {
    return valor;
  }
  return new Date().toISOString();
}

export async function obtenerCartasRecientes(): Promise<CartaPublica[]> {
  const db = getFirestoreClient();
  const snapshot = await db
    .collection(COLECCION_CARTAS)
    .orderBy("createdAt", "desc")
    .limit(MAX_CARTAS_RECIENTES)
    .select("nombre", "ciudad", "respuesta", "createdAt")
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data() as {
      nombre?: unknown;
      ciudad?: unknown;
      respuesta?: unknown;
      createdAt?: unknown;
    };

    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: normalizarCreatedAt(data.createdAt),
    };
  });
}
