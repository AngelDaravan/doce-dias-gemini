export const MAX_CARTA_LENGTH = 500;
export const MAX_CAMPO_CORTO_LENGTH = 80;

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaPublica {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

export interface CartaRegistro extends CartaInput, CartaPublica {}

type PlantillaSanta = (datos: CartaInput) => string;

const PLANTILLAS_RESPUESTA: readonly PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `Querido/a ${nombre},

¡Ho, ho, ho! Qué enorme alegría nos dio recibir tu carta hoy aquí en el Polo Norte, recién llegada desde ${ciudad}. Gracias de todo corazón por tomarte el tiempo de escribirnos con tanto cariño.

Justo ahora los elfos están preparando el taller entre villancicos y aroma a galletas de jengibre, mientras Rodolfo practica sus giros nocturnos junto al trineo para iluminar el cielo de ${ciudad} en Nochebuena. Guardaremos tu carta en un lugar muy especial junto a la chimenea.

Con todo el cariño navideño,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre} de ${ciudad},

Muchas gracias por tu hermosa carta; la leí junto a la chimenea mientras afuera caía una suave nevada sobre los tejados del taller. Es un verdadero regalo recibir noticias tuyas desde ${ciudad}.

Los elfos ya han anotado cada palabra en el gran libro dorado de Navidad, y Rodolfo se acercó muy curioso a mover su nariz brillante cuando escuchó tu nombre. Nuestro trineo ya se alista para emprender un viaje inolvidable.

Te envío un abrazo abrigado desde el Polo Norte,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Hola, ${nombre}!

¡Muchas gracias por enviarme tu carta desde ${ciudad}! El cartero ártico la trajo volando sobre los bosques nevados y llegó justo a tiempo para la merienda de chocolate caliente en el taller.

Quiero que sepas que los elfos trabajan sin descanso envolviendo ilusiones y revisando que el trineo quede reluciente. Rodolfo promete guiar al equipo por encima de las nubes hasta llegar a ${ciudad} con mucha magia y alegría.

Con mis mejores deseos de paz y felicidad,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre},

Agradezco muchísimo tu carta tan sincera y llena de espíritu navideño. Cada mensaje que llega desde ${ciudad} ilumina nuestro taller tanto como las estrellas del invierno ártico.

Esta tarde compartí tus palabras con los elfos carpinteros y pintores, que celebraron con una gran sonrisa. Mientras tanto, Rodolfo y todo el equipo de renos afinan las campanillas del trineo para que nada falte en esta Navidad.

Nunca dejes de soñar en grande,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Muy querido/a ${nombre},

¡Qué emoción recibir correspondencia tuya desde ${ciudad}! Gracias por abrirme tu corazón en esta carta; mensajes como el tuyo son la verdadera magia que mantiene encendidas las luces del Polo Norte.

Los elfos ya están revisando la ruta en los mapas estelares y preparando el trineo para sobrevolar ${ciudad}. Rodolfo, con su nariz roja brillando más fuerte que nunca, ya está listo para guiarnos en la noche más especial del año.

Felices fiestas y un abrazo gigante,
Santa Claus`,
];

/**
 * Genera una respuesta cálida y festiva de Santa Claus en español.
 *
 * Punto de extensión: para conectar un modelo de IA en el futuro, basta con
 * reemplazar el cuerpo de esta función (manteniendo la firma o devolviendo
 * Promise<string>) sin modificar los Route Handlers ni la interfaz.
 */
export function generarRespuesta({ nombre, ciudad, carta }: CartaInput): string {
  const nombreLimpio = nombre.trim();
  const ciudadLimpia = ciudad.trim();
  const semilla =
    nombreLimpio.length +
    ciudadLimpia.length +
    carta.trim().length +
    Math.floor(Math.random() * PLANTILLAS_RESPUESTA.length);

  const indice = semilla % PLANTILLAS_RESPUESTA.length;
  const plantilla = PLANTILLAS_RESPUESTA[indice];

  return plantilla({
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: carta.trim(),
  });
}
