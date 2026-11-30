import { celdaCsv, generarCsv, nombreArchivo } from './csv';

describe('csv', () => {
  it('escapa comas, comillas y saltos de línea', () => {
    expect(celdaCsv('a,b')).toBe('"a,b"');
    expect(celdaCsv('dijo "hola"')).toBe('"dijo ""hola"""');
    expect(celdaCsv('línea\nnueva')).toBe('"línea\nnueva"');
  });

  it('neutraliza fórmulas pero no números negativos', () => {
    expect(celdaCsv('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(celdaCsv('+52 55')).toBe("'+52 55");
    expect(celdaCsv('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(celdaCsv('-15')).toBe('-15');
    expect(celdaCsv(-3.5)).toBe('-3.5');
  });

  it('vacíos para null/undefined', () => {
    expect(celdaCsv(null)).toBe('');
    expect(celdaCsv(undefined)).toBe('');
  });

  it('incluye BOM y CRLF', () => {
    const csv = generarCsv(['A', 'B'], [[1, 'José']]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toBe('﻿A,B\r\n1,José\r\n');
  });

  it('nombre de archivo sin acentos ni caracteres raros', () => {
    expect(nombreArchivo('Asistencia Panadería San Ángel 2026-11-01')).toBe('Asistencia_Panaderia_San_Angel_2026-11-01.csv');
    expect(nombreArchivo('../../etc')).toBe('_etc.csv');
  });
});
