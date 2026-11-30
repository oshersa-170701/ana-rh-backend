/**
 * CSV compatible con Excel: UTF-8 con BOM (acentos correctos), separador
 * coma, saltos CRLF y comillas cuando hace falta. Las celdas que empiezan
 * con = + - @ (o tabulador/retorno) se prefijan con ' para que Excel no las
 * ejecute como fórmula (inyección de fórmulas en CSV).
 */
export function celdaCsv(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  let texto = valor instanceof Date ? valor.toISOString() : String(valor);
  if (/^[=+\-@\t\r]/.test(texto) && !/^-?\d+(\.\d+)?$/.test(texto)) texto = `'${texto}`;
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function generarCsv(encabezados: string[], filas: unknown[][]): string {
  const lineas = [encabezados, ...filas].map((fila) => fila.map(celdaCsv).join(','));
  return '﻿' + lineas.join('\r\n') + '\r\n';
}

/** Nombre de archivo seguro: letras, números, guion y guion bajo. */
export function nombreArchivo(base: string): string {
  const limpio = base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80);
  return `${limpio || 'exportacion'}.csv`;
}
