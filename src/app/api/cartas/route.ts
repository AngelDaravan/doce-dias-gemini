import { NextResponse } from "next/server";
import { obtenerCartasRecientes } from "@/lib/cartas-store";

export const dynamic = "force-dynamic";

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
