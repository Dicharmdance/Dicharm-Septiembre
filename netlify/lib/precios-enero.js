// netlify/lib/precios-enero.js
//
// PRECIOS DE LA CAMPAÑA DE ENERO 2027 (solo alumnos nuevos).
// Lo usan create-checkout.js y confirm-transfer.js. index.html tiene una copia
// de la misma tabla para mostrar el precio: si cambias algo aquí, cámbialo allí.
//
// Precio del primer mes según la fecha de inscripción (hora de Madrid):
//   Fase 1: hasta el 20/12/2026        → precio de reserva anticipada
//   Fase 2: 21/12/2026 – 06/01/2027    → precio de Navidad y Reyes
//   Fase 3: desde el 07/01/2027        → precio normal
//
// Horario 21:30 (grupos nuevos de iniciación: Bachata lunes y Salsa jueves):
//   si la inscripción es SOLO a uno de esos dos grupos, tiene un precio
//   más bajo en enero (19 / 25 / 30 €). Desde febrero, 35 € como el resto.
//
// Matrícula (40 €): gratis en las inscripciones online durante la campaña.

const FIN_FASE_1 = new Date('2026-12-20T23:59:59+01:00');
const FIN_FASE_2 = new Date('2027-01-06T23:59:59+01:00');

// Precio base por horas semanales y fase [fase1, fase2, fase3]
const TABLA = {
  1: [25, 29, 35],
  2: [39, 45, 60],
  3: [55, 65, 80],
};
const HORA_EXTRA = 20; // a partir de 3 h/semana, cada hora más

const PRECIO_2130 = [19, 25, 30];

// Nombres exactos (data-name en index.html) de los grupos nuevos de 21:30
const GRUPOS_2130 = [
  'Bachata Iniciación (Lunes 21:30)',
  'Salsa Iniciación (Jueves 21:30)',
];

function faseActual(ahora = new Date()) {
  if (ahora.getTime() <= FIN_FASE_1.getTime()) return 0;
  if (ahora.getTime() <= FIN_FASE_2.getTime()) return 1;
  return 2;
}

function listaClases(clasesSeleccionadas) {
  if (Array.isArray(clasesSeleccionadas)) return clasesSeleccionadas.map(String);
  return String(clasesSeleccionadas || '').split(',').map((c) => c.trim()).filter(Boolean);
}

function calcularPrecioBase(horasSemanales, clasesSeleccionadas, ahora = new Date()) {
  const horas = Number(horasSemanales);
  if (!horas || horas <= 0) return 0;
  const fase = faseActual(ahora);
  const clases = listaClases(clasesSeleccionadas);

  if (horas === 1 && clases.length === 1 && GRUPOS_2130.includes(clases[0])) {
    return PRECIO_2130[fase];
  }
  return precioPorHoras(horas, fase);
}

// Horas enteras: tabla (más de 3 h: +20 € por hora).
// Medias horas (Urban Adults es de 1h30): la media entre las dos horas
// enteras, redondeada hacia arriba → 1h30 = 32 / 37 / 48 €.
function precioPorHoras(horas, fase) {
  if (Number.isInteger(horas)) {
    return horas <= 3 ? TABLA[horas][fase] : TABLA[3][fase] + (horas - 3) * HORA_EXTRA;
  }
  const abajo = Math.floor(horas);
  const arriba = Math.ceil(horas);
  if (abajo < 1) return precioPorHoras(1, fase);
  return Math.ceil((precioPorHoras(abajo, fase) + precioPorHoras(arriba, fase)) / 2);
}

// El alumno paga lo justo para que, tras la comisión de Stripe (1,5 % + 0,25 €),
// la escuela reciba exactamente el precio base.
function calcularTotalConStripe(precioBase) {
  if (precioBase <= 0) return 0;
  return Math.ceil(((precioBase + 0.25) / (1 - 0.015)) * 100) / 100;
}

module.exports = {
  FIN_FASE_1,
  FIN_FASE_2,
  TABLA,
  PRECIO_2130,
  GRUPOS_2130,
  faseActual,
  calcularPrecioBase,
  calcularTotalConStripe,
};
