import { Injectable } from '@angular/core';
import * as FileSaver from  'file-saver';
import * as XLSX from 'xlsx';
import { Workbook } from 'exceljs';

const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
const EXCEL_EXTENSION = '.xlsx';

@Injectable({ providedIn: 'root' })
export class ExcelService {
  public dataExcel: any;

  private readonly chartPalette = ['#4472C4', '#4EAC9B', '#ED7D31', '#7030A0', '#C00000', '#19A0B7'];

  public async exportAsExcelFile(json: any[], excelFileName: string) {
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(json);
    const tc = [{ wpx: 100 }, { wpx: 100 }, { wpx: 100 }, { wpx: 100 }, { wpx: 100 }, { wpx: 100 }, { wpx: 100 }];
    worksheet["!cols"] = tc;
    const workbook: XLSX.WorkBook = { Sheets: { 'Datos': worksheet }, SheetNames: ['Datos'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, excelFileName);
  }

  public async exportAsExcelFileWithStyle(json: any[], excelFileName: string, sheetName: string = 'Datos') {
    if (!json || json.length === 0) {
      return;
    }

    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet(sheetName);

    const headers = Object.keys(json[0] || {});
    const numCols = headers.length;

    // Calcular anchos de columna basado en contenido
    const colWidths = headers.map(header => {
      let maxLength = header.length;
      json.forEach(row => {
        const cellValue = row[header]?.toString() || '';
        if (cellValue.length > maxLength) {
          maxLength = cellValue.length;
        }
      });
      return Math.min(Math.max(maxLength + 4, 15), 45);
    });

    // Configurar solo las columnas necesarias
    for (let i = 0; i < numCols; i++) {
      worksheet.getColumn(i + 1).width = colWidths[i];
    }

    // Agregar encabezados manualmente en fila 1
    const headerRow = worksheet.getRow(1);
    headerRow.height = 28;
    for (let i = 0; i < numCols; i++) {
      const cell = headerRow.getCell(i + 1);
      cell.value = headers[i];
      cell.font = {
        name: 'Calibri',
        size: 11,
        bold: true,
        color: { argb: 'FFFFFFFF' }
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1F4E78' }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true
      };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF0D3B66' } },
        left: { style: 'medium', color: { argb: 'FF0D3B66' } },
        bottom: { style: 'medium', color: { argb: 'FF0D3B66' } },
        right: { style: 'medium', color: { argb: 'FF0D3B66' } }
      };
    }

    // Agregar datos con formato profesional
    json.forEach((item, index) => {
      const rowNumber = index + 2;
      const row = worksheet.getRow(rowNumber);
      row.height = 22;

      // Aplicar estilos solo a las celdas con datos (columnas definidas)
      for (let colIndex = 0; colIndex < numCols; colIndex++) {
        const cell = row.getCell(colIndex + 1);
        const header = headers[colIndex];
        cell.value = item[header] ?? '';

        // Estilo base
        cell.font = {
          name: 'Calibri',
          size: 10,
          color: { argb: 'FF333333' }
        };

        // Filas alternas con colores suaves
        if (index % 2 === 0) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEDF2F7' }
          };
        } else {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFFFFFF' }
          };
        }

        cell.alignment = {
          vertical: 'middle',
          horizontal: 'left'
        };

        cell.border = {
          top: { style: 'thin', color: { argb: 'FF9CA3AF' } },
          left: { style: 'thin', color: { argb: 'FF9CA3AF' } },
          bottom: { style: 'thin', color: { argb: 'FF9CA3AF' } },
          right: { style: 'thin', color: { argb: 'FF9CA3AF' } }
        };

        // Centrar columnas numericas y de estado
        if (header === 'Nro' || header === 'Edad' || header === 'Puntos' ||
            header === 'Dias Restantes' || header === 'Dosis Aplicadas' ||
            header === 'Calificacion') {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }

        // Resaltar estados
        if (header === 'Estado') {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.font = { name: 'Calibri', size: 10, bold: true };

          const valor = cell.value?.toString()?.toUpperCase() || '';
          if (valor === 'CRITICO' || valor === 'VENCIDO' || valor === 'INACTIVO' || valor === 'VENCIDA') {
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFDC2626' }
            };
          } else if (valor === 'PROXIMO' || valor === 'POR VENCER' || valor === 'URGENTE' || valor === 'PROXIMA' || valor === 'PRÓXIMA') {
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF92400E' } };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFFEF3C7' }
            };
          } else if (valor === 'VIGENTE' || valor === 'ACTIVO' || valor === 'AL DIA' || valor === 'PROGRAMADA' || valor === 'COMPLETO') {
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF166534' } };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFDCFCE7' }
            };
          }
        }

        // Formato para situacion laboral
        if (header === 'Situacion Laboral') {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          const valor = cell.value?.toString()?.toLowerCase() || '';
          if (valor === 'activo') {
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF166534' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
          } else if (valor === 'inactivo') {
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDC2626' } };
          }
        }
      }
    });

    // Congelar encabezados
    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: EXCEL_TYPE });
    FileSaver.saveAs(blob, excelFileName + '_export_' + new Date().getTime() + EXCEL_EXTENSION);
  }

  public async exportAsExcelFileWithSections(
    json: any[],
    sections: { title: string, startCol: number, endCol: number,color: string; }[],
    excelFileName: string,
    sheetName: string = 'Datos'
  ) {
    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet(sheetName);

    // Obtener encabezados de columnas
    const headers = Object.keys(json[0] || {});

    // === FILA 1: ENCABEZADOS DE SECCIONES ===
    const sectionRow = worksheet.getRow(1);
    sectionRow.height = 30;

    // Agregar títulos de secciones con merge
      sections.forEach(section => {
        worksheet.mergeCells(1, section.startCol, 1, section.endCol);

        const cell = worksheet.getCell(1, section.startCol);
        cell.value = section.title;

        cell.font = {
          name: 'Calibri',
          size: 11,
          bold: true,
          color: { argb: 'FFFFFFFF' }
        };

        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: `FF${section.color}` }
        };

        cell.alignment = {
          vertical: 'middle',
          horizontal: 'center',
          wrapText: true
        };

        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
      sections.forEach(section => {
      for (let col = section.startCol; col <= section.endCol; col++) {
        const cell = worksheet.getCell(2, col);
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: `FF${section.color}` }
        };
      }
});
    // === ANCHOS DE COLUMNA basados en contenido (solo columnas reales) ===
    const numCols = headers.length;
    for (let i = 0; i < numCols; i++) {
      const header = headers[i];
      let maxLen = header.length;
      json.forEach(row => {
        const v = row[header]?.toString() || '';
        if (v.length > maxLen) maxLen = v.length;
      });
      worksheet.getColumn(i + 1).width = Math.min(Math.max(maxLen + 4, 12), 35);
    }

    // === FILA 2: ENCABEZADOS DE COLUMNAS ===
    const headerRow = worksheet.getRow(2);
    headers.forEach((header, index) => {
      const cell = headerRow.getCell(index + 1);
      cell.value = header;
    });

    headerRow.height = 25;
    headerRow.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' }
    };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2F5F8F' }
    };
    headerRow.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true
    };
    headerRow.border = {
      top: { style: 'thin', color: { argb: 'FF000000' } },
      left: { style: 'thin', color: { argb: 'FF000000' } },
      bottom: { style: 'thin', color: { argb: 'FF000000' } },
      right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    // === FILAS DE DATOS (desde fila 3) ===
    json.forEach((item, index) => {
      const row = worksheet.getRow(index + 3);
      row.values = headers.map(h => item[h]);
      row.height = 20;

      row.font = {
        name: 'Calibri',
        size: 10
      };

      if (index % 2 === 0) {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' }
        };
      } else {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFFFFF' }
        };
      }

      row.alignment = {
        vertical: 'middle',
        horizontal: 'left'
      };

      row.border = {
        top: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        left: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        right: { style: 'thin', color: { argb: 'FFD3D3D3' } }
      };

      // Centrar columnas específicas
      row.eachCell((cell: any, colNumber: number) => {
        const header = headers[colNumber - 1];
        if (header === 'Nro' || header === 'Edad' || header === 'Puntos' || header === 'N° de Cargas Familiares' || header === 'N° de Hijos') {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }

        // Resaltar situación laboral
        if (cell.value === 'ACTIVO') {
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: 'FF006400' }
  };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFD4EDDA' } // verde claro
  };
} else if (cell.value === 'INACTIVO') {
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: 'FF8B0000' }
  };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8D7DA' } // rojo claro
  };
}

      });
    });

    // Congelar las dos primeras filas (secciones + encabezados)
    worksheet.views = [
      { state: 'frozen', xSplit: 0, ySplit: 2 }
    ];

    // Generar archivo
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: EXCEL_TYPE });
    FileSaver.saveAs(blob, excelFileName + '_export_' + new Date().getTime() + EXCEL_EXTENSION);
  }

  public async exportMultiSheetExcel(sheets: { name: string, data: any[] }[], excelFileName: string) {
    const workbook = new Workbook();

    for (const sheet of sheets) {
      if (!sheet.data || sheet.data.length === 0) continue;

      const worksheet = workbook.addWorksheet(sheet.name);
      const headers = Object.keys(sheet.data[0] || {});
      const numCols = headers.length;

      const colWidths = headers.map(header => {
        let maxLength = header.length;
        sheet.data.forEach(row => {
          const cellValue = row[header]?.toString() || '';
          if (cellValue.length > maxLength) maxLength = cellValue.length;
        });
        return Math.min(Math.max(maxLength + 4, 15), 45);
      });

      for (let i = 0; i < numCols; i++) {
        worksheet.getColumn(i + 1).width = colWidths[i];
      }

      const headerRow = worksheet.getRow(1);
      headerRow.height = 28;
      for (let i = 0; i < numCols; i++) {
        const cell = headerRow.getCell(i + 1);
        cell.value = headers[i];
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF0D3B66' } },
          left: { style: 'medium', color: { argb: 'FF0D3B66' } },
          bottom: { style: 'medium', color: { argb: 'FF0D3B66' } },
          right: { style: 'medium', color: { argb: 'FF0D3B66' } }
        };
      }

      sheet.data.forEach((item, index) => {
        const row = worksheet.getRow(index + 2);
        row.height = 22;
        for (let colIndex = 0; colIndex < numCols; colIndex++) {
          const cell = row.getCell(colIndex + 1);
          const header = headers[colIndex];
          cell.value = item[header] ?? '';
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF333333' } };
          cell.fill = {
            type: 'pattern', pattern: 'solid',
            fgColor: { argb: index % 2 === 0 ? 'FFEDF2F7' : 'FFFFFFFF' }
          };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FF9CA3AF' } },
            left: { style: 'thin', color: { argb: 'FF9CA3AF' } },
            bottom: { style: 'thin', color: { argb: 'FF9CA3AF' } },
            right: { style: 'thin', color: { argb: 'FF9CA3AF' } }
          };

          if (header === 'ESTADO') {
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
            cell.font = { name: 'Calibri', size: 10, bold: true };
            const valor = cell.value?.toString()?.toUpperCase() || '';
            if (valor === 'OK') {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF166534' } };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
            } else if (valor === 'PENDIENTE') {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF92400E' } };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
            }
          }
        }
      });

      worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: EXCEL_TYPE });
    FileSaver.saveAs(blob, excelFileName + '_export_' + new Date().getTime() + EXCEL_EXTENSION);
  }

  public async exportarAusentismoCompleto(
    payload: {
      anio: number;
      resumenMensual: any[];
      dataEmpleados: any[];
      topAreas: { area: string; totalDias: number }[];
      topTipos: { tipo: string; count: number }[];
    },
    excelFileName: string
  ) {
    const workbook = new Workbook();
    const { anio, resumenMensual, dataEmpleados, topAreas, topTipos } = payload;

    this.buildAusentismoDashboard(workbook, anio, resumenMensual, topAreas, topTipos);

    const MESES_INFO = [
      { key: 'enero',      label: 'ENERO',      labelCorto: 'ENE', color: '4EAC9B' },
      { key: 'febrero',    label: 'FEBRERO',    labelCorto: 'FEB', color: '4472C4' },
      { key: 'marzo',      label: 'MARZO',      labelCorto: 'MAR', color: '4472C4' },
      { key: 'abril',      label: 'ABRIL',      labelCorto: 'ABR', color: 'ED7D31' },
      { key: 'mayo',       label: 'MAYO',       labelCorto: 'MAY', color: '1AAC9B' },
      { key: 'junio',      label: 'JUNIO',      labelCorto: 'JUN', color: '2816B0' },
      { key: 'julio',      label: 'JULIO',      labelCorto: 'JUL', color: 'B5117E' },
      { key: 'agosto',     label: 'AGOSTO',     labelCorto: 'AGO', color: '00B0F0' },
      { key: 'septiembre', label: 'SEPTIEMBRE', labelCorto: 'SEP', color: '7030A0' },
      { key: 'octubre',    label: 'OCTUBRE',    labelCorto: 'OCT', color: '19A0B7' },
      { key: 'noviembre',  label: 'NOVIEMBRE',  labelCorto: 'NOV', color: '7E8947' },
      { key: 'diciembre',  label: 'DICIEMBRE',  labelCorto: 'DIC', color: 'C00000' },
    ];

    // ── Helpers (aplican estilo celda a celda para evitar columnas extras) ──

    const hdr = (cell: any, bg: string, fontSize = 10) => {
      cell.font = { name: 'Calibri', size: fontSize, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bg}` } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
      };
    };

    // Estilo para filas de datos — solo toca las N columnas indicadas
    const datRow = (ws: any, rowNum: number, values: any[], idx: number, leftAlignCols: number[] = []) => {
      const row = ws.getRow(rowNum);
      row.height = 20;
      const bg = idx % 2 === 0 ? 'FFF2F2F2' : 'FFFFFFFF';
      values.forEach((val, ci) => {
        const cell = row.getCell(ci + 1);
        cell.value = val;
        cell.font = { name: 'Calibri', size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.alignment = {
          vertical: 'middle',
          horizontal: leftAlignCols.includes(ci + 1) ? 'left' : 'center'
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD3D3D3' } },
          left: { style: 'thin', color: { argb: 'FFD3D3D3' } },
          bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } },
          right: { style: 'thin', color: { argb: 'FFD3D3D3' } }
        };
      });
    };

    const labelRow = (ws: any, rowNum: number, label: string, values: any[], labelBg = '1F4E78') => {
      const lCell = ws.getCell(rowNum, 1);
      lCell.value = label;
      lCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${labelBg}` } };
      lCell.alignment = { vertical: 'middle', horizontal: 'left' };
      lCell.border = { top: { style: 'thin', color: { argb: 'FF000000' } }, left: { style: 'thin', color: { argb: 'FF000000' } }, bottom: { style: 'thin', color: { argb: 'FF000000' } }, right: { style: 'thin', color: { argb: 'FF000000' } } };
      ws.getRow(rowNum).height = 20;
      values.forEach((val, i) => {
        const cell = ws.getCell(rowNum, i + 2);
        cell.value = val;
        cell.font = { name: 'Calibri', size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
    };

    // ── SHEET 1: INDICADOR_AUSENTISMO ─────────────────────────────────────
    // Estructura igual al archivo de referencia
    {
      const ws = workbook.addWorksheet('INDICADOR_AUSENTISMO');
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

      // Anchos de columna
      const colWidths = [30, 50, 10, 12, 14, 16, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12];
      colWidths.forEach((w, i) => ws.getColumn(i + 1).width = w);
      const totalCols = 18; // 6 fijos + 12 meses

      // Fila 1: Título
      ws.mergeCells(1, 1, 1, totalCols);
      const titleCell = ws.getCell(1, 1);
      titleCell.value = `ÍNDICE DE AUSENTISMO LABORAL - ${anio}`;
      titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 32;

      // Fila 2: Cabeceras columnas
      ws.getRow(2).height = 28;
      const fixedHeaders = ['INDICADOR', 'FÓRMULA DE CÁLCULO', 'ÍNDICE', 'FRECUENCIA', 'SEGUIMIENTO', 'META'];
      fixedHeaders.forEach((h, i) => { hdr(ws.getCell(2, i + 1), '1F4E78'); ws.getCell(2, i + 1).value = h; });
      MESES_INFO.forEach((m, i) => { hdr(ws.getCell(2, i + 7), '4472C4'); ws.getCell(2, i + 7).value = m.labelCorto; });

      // Fila 3: Datos del indicador (una fila con los 12 valores de IAL%)
      ws.getRow(3).height = 22;
      const ialPorMes = MESES_INFO.map(m => {
        const r = resumenMensual.find(x => x.periodo === m.label);
        return r && r.horasLaborables > 0 ? parseFloat(r.ialPct.toFixed(4)) : null;
      });
      const dataFixedVals = [
        'AUSENTISMO LABORAL',
        'IAL = (Horas Ausentismo / Horas Trabajadas) × 100',
        '%', 'MENSUAL', 'GRÁFICO', 'No más del 3%'
      ];
      dataFixedVals.forEach((v, i) => {
        const cell = ws.getCell(3, i + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 10, bold: i === 0 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF2F7' } };
        cell.alignment = { vertical: 'middle', horizontal: i < 2 ? 'left' : 'center', wrapText: true };
        cell.border = { top: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
      ialPorMes.forEach((val, i) => {
        const cell = ws.getCell(3, i + 7);
        cell.value = val;
        cell.numFmt = '0.0000"%"';
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: val !== null && val > 3 ? 'FFC00000' : 'FF006400' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF2F7' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });

      // Fila 4: espacio
      ws.getRow(4).height = 8;

      // Fila 5: Cabecera tabla de desglose AÑO | ENERO...DIC
      ws.getRow(5).height = 24;
      hdr(ws.getCell(5, 1), '002060', 11);
      ws.getCell(5, 1).value = `AÑO ${anio}`;
      MESES_INFO.forEach((m, i) => { hdr(ws.getCell(5, i + 2), '4472C4'); ws.getCell(5, i + 2).value = m.label; });

      // Filas 6-11: desglose igual al referente original
      const hpPorMes   = MESES_INFO.map(m => { const r = resumenMensual.find(x => x.periodo === m.label); return r ? r.horasPerdidas   : null; });
      const hlabPorMes = MESES_INFO.map(m => { const r = resumenMensual.find(x => x.periodo === m.label); return r && r.horasLaborables > 0 ? r.horasLaborables : null; });
      const resPorMes  = MESES_INFO.map(m => { const r = resumenMensual.find(x => x.periodo === m.label); return r && r.horasLaborables > 0 ? parseFloat(r.ialPct.toFixed(2)) : null; });
      const cerosMes   = MESES_INFO.map(() => 0);

      labelRow(ws, 6,  'Horas de faltas',                hpPorMes,   '1F4E78');
      labelRow(ws, 7,  'Horas de atrasos',               cerosMes,   '1F4E78');
      labelRow(ws, 8,  'Horas de salidas anticipadas',   cerosMes,   '1F4E78');
      labelRow(ws, 9,  'Total de horas Ausentismo',      hpPorMes,   '2F5F8F');
      labelRow(ws, 10, 'Total de horas trabajadas',      hlabPorMes, '2F5F8F');
      labelRow(ws, 11, 'Resultado',                      resPorMes,  '70AD47');

      // Fila 12: espacio
      ws.getRow(12).height = 8;

      // Filas 13-15: umbrales de referencia
      ws.getRow(13).height = 18;
      ws.getRow(14).height = 18;
      ws.getRow(15).height = 18;
      const refStyle = (cell: any, color: string) => {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: color } };
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      };
      ws.getCell(13, 1).value = 'LCI (Límite Control Inferior):';  refStyle(ws.getCell(13, 1), 'FF006400');
      ws.getCell(13, 2).value = '1%';                              refStyle(ws.getCell(13, 2), 'FF006400');
      ws.getCell(14, 1).value = 'META:';                           refStyle(ws.getCell(14, 1), 'FF92400E');
      ws.getCell(14, 2).value = '3%';                              refStyle(ws.getCell(14, 2), 'FF92400E');
      ws.getCell(15, 1).value = 'LCS (Límite Control Superior):';  refStyle(ws.getCell(15, 1), 'FFC00000');
      ws.getCell(15, 2).value = '4%';                              refStyle(ws.getCell(15, 2), 'FFC00000');

      // Fila 17: comentario
      ws.getRow(17).height = 18;
      ws.getCell(17, 1).value = 'Comentarios:';
      ws.getCell(17, 1).font = { name: 'Calibri', size: 10, bold: true };
      ws.getCell(17, 2).value = 'El indicador se encuentra controlado.';
      ws.getCell(17, 2).font = { name: 'Calibri', size: 10, italic: true };
      // Fila 18
      ws.getRow(18).height = 18;
      ws.getCell(18, 1).value = 'Elaborado por:';
      ws.getCell(18, 1).font = { name: 'Calibri', size: 10, bold: true };
	      // Fila 19
	      ws.getRow(19).height = 18;
	      ws.getCell(19, 1).value = 'Fecha:';
	      ws.getCell(19, 1).font = { name: 'Calibri', size: 10, bold: true };
	      ws.getCell(19, 2).value = new Date().toLocaleDateString('es-EC');
	      ws.getCell(19, 2).font = { name: 'Calibri', size: 10 };

	      const graficaIndicador = this.renderLineChartImage({
	        title: 'Comportamiento mensual del indicador',
	        labels: ['BASE', ...MESES_INFO.map(m => m.labelCorto)],
	        series: [
	          {
	            name: 'IAL (%)',
	            data: [parseFloat(this.promedioNumerico(ialPorMes).toFixed(4)), ...ialPorMes.map(v => v ?? 0)],
	            color: '#5B9BD5'
	          }
	        ],
	        targetLine: 0.04,
	        ySuffix: ''
	      });

	      if (graficaIndicador) {
	        this.addImageBase64ToSheet(workbook, ws, graficaIndicador, { col: 0.3, row: 20.2 }, { width: 700, height: 300 });
	      }

	      const headRow = 21;
	      ['MES', 'FECHA PRESENTADA', 'MEDICION', 'CALIFICACION', 'TEND.'].forEach((h, i) => {
	        hdr(ws.getCell(headRow, i + 11), 'B7D7F0', 9);
	        ws.getCell(headRow, i + 11).value = h;
	        ws.getCell(headRow, i + 11).font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF1F2937' } };
	      });

	      const dataInicio = headRow + 1;
	      const basePromedio = parseFloat(this.promedioNumerico(ialPorMes).toFixed(4));
	      [
	        { periodo: 'BASE', fecha: '', medicion: basePromedio, calificacion: this.calcularCalificacionIndicador(basePromedio, 0.01, 0.03, 0.04), tendencia: '=' },
	        ...resumenMensual.map((r: any) => ({
	          periodo: (r.periodo || '').toString().substring(0, 3).toUpperCase(),
	          fecha: this.ultimaFechaMes(r.mes || 1, anio),
	          medicion: Number(r.ialPct || 0),
	          calificacion: this.calcularCalificacionIndicador(Number(r.ialPct || 0), r.lci ?? 0.01, r.meta ?? 0.03, r.lcs ?? 0.04),
	          tendencia: r.tendencia || '='
	        }))
	      ].forEach((item, idx) => {
	        const row = dataInicio + idx;
	        datRow(ws, row, [
	          item.periodo,
	          item.fecha,
	          item.medicion,
	          item.calificacion,
	          item.tendencia
	        ], idx, [2]);
	        ws.getCell(row, 13).numFmt = '0.00%';
	        ws.getCell(row, 14).font = {
	          name: 'Calibri',
	          size: 10,
	          bold: true,
	          color: { argb: item.calificacion > 3 ? 'FFC00000' : item.calificacion > 1 ? 'FFFF6600' : 'FF00A650' }
	        };
	      });

	      const analisisHeader = dataInicio + resumenMensual.length + 2;
	      ws.mergeCells(analisisHeader, 1, analisisHeader, 12);
	      hdr(ws.getCell(analisisHeader, 1), 'D9D9D9', 10);
	      ws.getCell(analisisHeader, 1).value = 'ANALISIS DE RESULTADOS';
	      ws.getCell(analisisHeader, 1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1F2937' } };
	      ['Fecha', 'Analisis: evidencias, causas, etc.', 'Correccion/ Accion', 'Responsable', 'Plazo'].forEach((h, i) => {
	        const startCol = [1, 4, 9, 11, 12][i];
	        const endCol = [3, 8, 10, 11, 12][i];
	        ws.mergeCells(analisisHeader + 1, startCol, analisisHeader + 1, endCol);
	        hdr(ws.getCell(analisisHeader + 1, startCol), 'E7E6E6', 9);
	        ws.getCell(analisisHeader + 1, startCol).value = h;
	        ws.getCell(analisisHeader + 1, startCol).font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF1F2937' } };
	      });

	      resumenMensual.forEach((r: any, idx: number) => {
	        const row = analisisHeader + 2 + idx;
	        const estadoTexto = Number(r.ialPct || 0) <= (r.meta ?? 0.03)
	          ? 'El indicador se encuentra controlado.'
	          : 'El indicador requiere seguimiento por superar la meta.';
	        datRow(ws, row, [
	          this.ultimaFechaMes(r.mes || idx + 1, anio),
	          '',
	          '',
	          estadoTexto,
	          '',
	          '',
	          '',
	          '',
	          'N/A',
	          'N/A',
	          'TTHH',
	          ''
	        ], idx, [1, 4, 9, 10, 11, 12]);
	        ws.mergeCells(row, 1, row, 3);
	        ws.mergeCells(row, 4, row, 8);
	        ws.mergeCells(row, 9, row, 10);
	        ws.getRow(row).height = 18;
	      });

	      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];
	    }

    // ── SHEET 2: AUSENTISMO ────────────────────────────────────────────
    // Igual al archivo de referencia: 4 columnas
    {
      const ws = workbook.addWorksheet('AUSENTISMO');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

      ws.getColumn(1).width = 18;
      ws.getColumn(2).width = 20;
      ws.getColumn(3).width = 28;
      ws.getColumn(4).width = 24;

      // Fila 1: cabecera
      ws.getRow(1).height = 28;
      const ausCols = ['MES', 'HORAS PERDIDAS', 'HORAS LABORABLES', 'IAL (%)'];
      ausCols.forEach((h, i) => { hdr(ws.getCell(1, i + 1), '1F4E78'); ws.getCell(1, i + 1).value = h; });

      // Filas de datos
      resumenMensual.forEach((r, idx) => {
        const vals = [
          r.periodo,
          r.horasPerdidas,
          r.horasLaborables,
          r.horasLaborables > 0 ? parseFloat(r.ialPct.toFixed(4)) : null
        ];
        datRow(ws, idx + 2, vals, idx, [1]);
      });

      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
    }

    // ── SHEET 3: MATRIZ_AUSENTISMO ─────────────────────────────────────
    // Estructura igual al referente: NOMBRES | ÁREAS | [# DIAS | MOTIVO] × 12 | TOTAL
    {
      const ws = workbook.addWorksheet('MATRIZ_AUSENTISMO');
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

      // 2 fijos + 12 meses × 2 cols + 1 total = 27
      const COLS_MES = 2;
      const COL_TOTAL = 2 + MESES_INFO.length * COLS_MES + 1; // col 27

      // Fila 1: secciones
      ws.getRow(1).height = 28;
      ws.mergeCells(1, 1, 1, 2);
      hdr(ws.getCell(1, 1), '002060');
      ws.getCell(1, 1).value = 'IDENTIFICACIÓN';

      let ci = 3;
      MESES_INFO.forEach(m => {
        ws.mergeCells(1, ci, 1, ci + 1);
        hdr(ws.getCell(1, ci), m.color);
        ws.getCell(1, ci).value = m.label;
        ci += COLS_MES;
      });
      hdr(ws.getCell(1, COL_TOTAL), '404040');
      ws.getCell(1, COL_TOTAL).value = 'TOTAL';

      // Fila 2: sub-cabeceras
      ws.getRow(2).height = 25;
      const subMat: string[] = ['NOMBRES', 'ÁREAS'];
      MESES_INFO.forEach(() => subMat.push('# DIAS', 'MOTIVO'));
      subMat.push('TOTAL DÍAS');
      subMat.forEach((h, i) => { hdr(ws.getCell(2, i + 1), '2F5F8F'); ws.getCell(2, i + 1).value = h; });

      // Anchos
      ws.getColumn(1).width = 32;
      ws.getColumn(2).width = 20;
      let cw = 3;
      MESES_INFO.forEach(() => {
        ws.getColumn(cw).width = 8;
        ws.getColumn(cw + 1).width = 22;
        cw += 2;
      });
      ws.getColumn(cw).width = 12;

      // Datos — solo DIAS y MOTIVO por mes
      dataEmpleados.forEach((emp, idx) => {
        const vals: any[] = [emp.nombres, emp.area];
        MESES_INFO.forEach(m => {
          vals.push(
            emp[`${m.key}_dias`] || 0,
            emp[`${m.key}_motivo`] || '-'
          );
        });
        vals.push(emp.totalDias || 0);
        datRow(ws, idx + 3, vals, idx, [1, 2]);
      });

      // Filas de totales al final (igual al referente)
      if (dataEmpleados.length > 0) {
        const totalRow = dataEmpleados.length + 3;
        const sumStyle = (cell: any, bg: string) => {
          cell.font = { name: 'Calibri', size: 10, bold: true };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bg}` } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.border = { top: { style: 'medium', color: { argb: 'FF000000' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
        };

        // Fila: DÍAS por mes
        ws.getRow(totalRow).height = 20;
        const lcell1 = ws.getCell(totalRow, 1);
        lcell1.value = 'DÍAS'; sumStyle(lcell1, '2F5F8F'); lcell1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        let tc = 3;
        MESES_INFO.forEach(m => {
          const sum = dataEmpleados.reduce((a: number, e: any) => a + (e[`${m.key}_dias`] || 0), 0);
          const c1 = ws.getCell(totalRow, tc);
          c1.value = sum; sumStyle(c1, 'EBF3FB');
          const c2 = ws.getCell(totalRow, tc + 1);
          c2.value = ''; sumStyle(c2, 'EBF3FB');
          tc += 2;
        });
        const tc1tot = ws.getCell(totalRow, COL_TOTAL);
        tc1tot.value = dataEmpleados.reduce((a: number, e: any) => a + (e.totalDias || 0), 0);
        sumStyle(tc1tot, 'BDD7EE');

        // Fila: HORAS por mes (de _horas, no de días)
        ws.getRow(totalRow + 1).height = 20;
        const lcell2 = ws.getCell(totalRow + 1, 1);
        lcell2.value = 'HORAS'; sumStyle(lcell2, '2F5F8F'); lcell2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        let tc2 = 3;
        MESES_INFO.forEach(m => {
          const sum = dataEmpleados.reduce((a: number, e: any) => a + (e[`${m.key}_horas`] || 0), 0);
          const c1 = ws.getCell(totalRow + 1, tc2);
          c1.value = sum; sumStyle(c1, 'EBF3FB');
          const c2 = ws.getCell(totalRow + 1, tc2 + 1);
          c2.value = ''; sumStyle(c2, 'EBF3FB');
          tc2 += 2;
        });
        sumStyle(ws.getCell(totalRow + 1, COL_TOTAL), 'BDD7EE');

        // Fila: TOTAL HORAS AUSENTISMO por mes (desde resumenMensual)
        ws.getRow(totalRow + 2).height = 20;
        const lcell3 = ws.getCell(totalRow + 2, 1);
        lcell3.value = 'TOTAL HORAS AUSENTISMO'; sumStyle(lcell3, '1F4E78'); lcell3.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        let tc3 = 3;
        MESES_INFO.forEach(m => {
          const r = resumenMensual.find((x: any) => x.periodo === m.label);
          const val = r ? r.horasPerdidas : 0;
          const c1 = ws.getCell(totalRow + 2, tc3);
          c1.value = val; sumStyle(c1, 'DEEAF1'); c1.font = { name: 'Calibri', size: 10, bold: true };
          const c2 = ws.getCell(totalRow + 2, tc3 + 1);
          c2.value = ''; sumStyle(c2, 'DEEAF1');
          tc3 += 2;
        });
        const totHoras = resumenMensual.reduce((a: number, r: any) => a + (r.horasPerdidas || 0), 0);
        const tc3tot = ws.getCell(totalRow + 2, COL_TOTAL);
        tc3tot.value = totHoras; sumStyle(tc3tot, 'BDD7EE'); tc3tot.font = { name: 'Calibri', size: 10, bold: true };
      }

      ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 2 }];
    }

    // ── SHEET 4: RESUMEN_AREAS ──────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('RESUMEN_AREAS');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait' };
      ws.getColumn(1).width = 6;
      ws.getColumn(2).width = 36;
      ws.getColumn(3).width = 16;

      ws.mergeCells(1, 1, 1, 3);
      hdr(ws.getCell(1, 1), '4EAC9B', 11);
      ws.getCell(1, 1).value = 'TOP ÁREAS POR DÍAS DE AUSENTISMO';
      ws.getRow(1).height = 28;

      ['#', 'Área', 'Total Días'].forEach((h, i) => { hdr(ws.getCell(2, i + 1), '2F5F8F'); ws.getCell(2, i + 1).value = h; });
      topAreas.forEach((a, idx) => datRow(ws, idx + 3, [idx + 1, a.area, a.totalDias], idx, [2]));

      const tipoOffset = (topAreas.length || 0) + 4;
      ws.mergeCells(tipoOffset, 1, tipoOffset, 3);
      hdr(ws.getCell(tipoOffset, 1), '4472C4', 11);
      ws.getCell(tipoOffset, 1).value = 'TOP MOTIVOS DE AUSENTISMO';
      ws.getRow(tipoOffset).height = 28;

      ['#', 'Motivo', 'Ocurrencias'].forEach((h, i) => { hdr(ws.getCell(tipoOffset + 1, i + 1), '2F5F8F'); ws.getCell(tipoOffset + 1, i + 1).value = h; });
      topTipos.forEach((t, idx) => datRow(ws, tipoOffset + 2 + idx, [idx + 1, t.tipo, t.count], idx, [2]));
    }

    // ── SHEET 5: REPORTE_EJECUTIVO ──────────────────────────────────────
    {
      const ws = workbook.addWorksheet('REPORTE_EJECUTIVO');
      ws.pageSetup = {
        paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
        margins: { left: 0.5, right: 0.5, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 }
      };

      const RCOLS = 10;
      [6, 20, 18, 16, 12, 12, 12, 12, 14, 12].forEach((w, i) => ws.getColumn(i + 1).width = w);

      // Título
      ws.mergeCells(1, 1, 1, RCOLS);
      const t = ws.getCell(1, 1);
      t.value = `REPORTE DE AUSENTISMO LABORAL - ${anio}`;
      t.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 36;

      ws.mergeCells(2, 1, 2, RCOLS);
      ws.getCell(2, 1).value = `Generado: ${new Date().toLocaleDateString('es-EC')}`;
      ws.getCell(2, 1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF666666' } };
      ws.getCell(2, 1).alignment = { horizontal: 'center' };
      ws.getRow(2).height = 20;
      ws.getRow(3).height = 8;

      // KPI cards (4 KPIs × 2 columnas = cols 1-8)
      const conDatos = resumenMensual.filter(r => r.horasLaborables > 0);
      const pIAL = conDatos.length ? parseFloat((conDatos.reduce((a: number, r: any) => a + r.ialPct, 0) / conDatos.length).toFixed(4)) : 0;
      const tHP  = resumenMensual.reduce((a: number, r: any) => a + r.horasPerdidas, 0);
      const kpis = [
        { label: 'IAL PROMEDIO',     value: `${pIAL.toFixed(4)}%`,    c: '4472C4' },
        { label: 'HORAS PERDIDAS',   value: tHP.toFixed(1),            c: 'C00000' },
        { label: 'EMPLEADOS',        value: `${dataEmpleados.length}`, c: '4EAC9B' },
        { label: 'MESES ANALIZADOS', value: `${conDatos.length}`,      c: '7030A0' },
      ];
      ws.getRow(4).height = 22;
      ws.getRow(5).height = 28;
      kpis.forEach((k, i) => {
        const col = 1 + i * 2;
        ws.mergeCells(4, col, 4, col + 1);
        hdr(ws.getCell(4, col), k.c);
        ws.getCell(4, col).value = k.label;

        ws.mergeCells(5, col, 5, col + 1);
        const vc = ws.getCell(5, col);
        vc.value = k.value;
        vc.font  = { name: 'Calibri', size: 13, bold: true, color: { argb: `FF${k.c}` } };
        vc.alignment = { vertical: 'middle', horizontal: 'center' };
        vc.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAFA' } };
        vc.border = {
          top: { style: 'thin', color: { argb: `FF${k.c}` } }, left: { style: 'thin', color: { argb: `FF${k.c}` } },
          bottom: { style: 'thin', color: { argb: `FF${k.c}` } }, right: { style: 'thin', color: { argb: `FF${k.c}` } }
        };
      });
      ws.getRow(6).height = 8;

      // Tabla resumen mensual (10 cols)
      const tr = 7;
      ws.getRow(tr).height = 24;
      [
        { title: 'IDENTIFICACIÓN', s: 1, e: 2, c: '002060' },
        { title: 'AUSENTISMO (h)', s: 3, e: 4, c: '1F4E78' },
        { title: 'INDICADOR IAL',  s: 5, e: 8, c: '4472C4' },
        { title: 'CALIFICACIÓN',   s: 9, e: 10, c: '70AD47' },
      ].forEach(sec => {
        ws.mergeCells(tr, sec.s, tr, sec.e);
        hdr(ws.getCell(tr, sec.s), sec.c);
        ws.getCell(tr, sec.s).value = sec.title;
      });

      ws.getRow(tr + 1).height = 22;
      ['N', 'Periodo', 'H. Laborables', 'H. Perdidas', 'IAL (%)', 'LCI (%)', 'META (%)', 'LCS (%)', 'Calificación', 'Tendencia']
        .forEach((h, i) => { hdr(ws.getCell(tr + 1, i + 1), '2F5F8F'); ws.getCell(tr + 1, i + 1).value = h; });

      resumenMensual.forEach((r, idx) => {
        datRow(ws, tr + 2 + idx, [
          idx + 1, r.periodo, r.horasLaborables, r.horasPerdidas,
          parseFloat(r.ialPct.toFixed(4)), r.lci, r.meta, r.lcs, r.calificacion, r.tendencia
        ], idx, [2]);
      });

      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: tr + 1 }];
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: EXCEL_TYPE });
    FileSaver.saveAs(blob, excelFileName + '_export_' + new Date().getTime() + EXCEL_EXTENSION);
  }

  public async exportarCapacitacionCompleto(
    payload: { data: any[]; anio: number },
    fileName: string
  ) {
    const workbook = new Workbook();
    const { data, anio } = payload;

    this.buildCapacitacionDashboard(workbook, anio, data);

    const hdr = (cell: any, bg: string, sz = 10) => {
      cell.font  = { name: 'Calibri', size: sz, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bg}` } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { top: { style: 'thin', color: { argb: 'FF000000' } }, left: { style: 'thin', color: { argb: 'FF000000' } }, bottom: { style: 'thin', color: { argb: 'FF000000' } }, right: { style: 'thin', color: { argb: 'FF000000' } } };
    };
    const dat = (ws: any, rowNum: number, values: any[], idx: number, leftCols: number[] = []) => {
      const bg = idx % 2 === 0 ? 'FFF2F2F2' : 'FFFFFFFF';
      values.forEach((val, ci) => {
        const cell = ws.getRow(rowNum).getCell(ci + 1);
        cell.value = val;
        cell.font  = { name: 'Calibri', size: 9 };
        cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.alignment = { vertical: 'middle', horizontal: leftCols.includes(ci + 1) ? 'left' : 'center' };
        cell.border = { top: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
      ws.getRow(rowNum).height = 18;
    };
    const totRow = (ws: any, rowNum: number, values: any[]) => {
      ws.getRow(rowNum).height = 20;
      values.forEach((val, ci) => {
        const cell = ws.getCell(rowNum, ci + 1);
        cell.value = val;
        cell.font  = { name: 'Calibri', size: 10, bold: true };
        cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBDD7EE' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: { style: 'medium', color: { argb: 'FF2F5F8F' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
    };

    // ── HOJA 1: CAPACITACION (indicador mensual) ─────────────────────────────
    {
      const ws = workbook.addWorksheet('CAPACITACION');
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      [5, 14, 10, 12, 12, 12, 14, 8, 10, 8].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 10);
      const t = ws.getCell(1, 1);
      t.value = `MATRIZ DE CAPACITACIÓN LABORAL — ${anio}`;
      t.font  = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 28;

      ws.mergeCells(2, 1, 2, 2);  hdr(ws.getCell(2, 1), '002060', 10); ws.getCell(2, 1).value = 'IDENTIFICACIÓN';
      ws.mergeCells(2, 3, 2, 6);  hdr(ws.getCell(2, 3), '1F4E78', 10); ws.getCell(2, 3).value = 'DETALLE CAPACITACIÓN';
      ws.mergeCells(2, 7, 2, 10); hdr(ws.getCell(2, 7), '4472C4', 10); ws.getCell(2, 7).value = 'INDICADORES';
      ws.getRow(2).height = 22;

      ['N°', 'Periodo', 'Cap. Prog.', 'Cap. Real.', 'Part. Esp.', 'Part. Asist.', 'Cumplimiento (%)', 'Participación (%)', 'Calificación', 'Tendencia']
        .forEach((h, i) => { hdr(ws.getCell(3, i + 1), '2F5F8F', 9); ws.getCell(3, i + 1).value = h; });
      ws.getRow(3).height = 22;

      data.forEach((item, idx) => {
        dat(ws, idx + 4, [
          idx + 1,
          item.periodo,
          item.capProgramadas,
          item.capRealizadas,
          item.partEsperados,
          item.partAsistentes,
          item.cumplimiento !== null ? item.cumplimiento : 'Sin datos',
          item.participacion !== null ? item.participacion : 'Sin datos',
          item.calificacion !== null ? item.calificacion : '—',
          item.tendencia === '+' ? '▲' : item.tendencia === '-' ? '▼' : '→',
        ], idx);
      });

      const conPlan = data.filter(e => e.cumplimiento !== null);
      const promCumpl = conPlan.length > 0
        ? Math.round(conPlan.reduce((s: number, e: any) => s + e.cumplimiento, 0) / conPlan.length)
        : '—';
      totRow(ws, data.length + 4, ['', 'TOTALES',
        data.reduce((s: number, e: any) => s + e.capProgramadas, 0),
        data.reduce((s: number, e: any) => s + e.capRealizadas, 0),
        data.reduce((s: number, e: any) => s + e.partEsperados, 0),
        data.reduce((s: number, e: any) => s + e.partAsistentes, 0),
        promCumpl !== '—' ? `${promCumpl}% prom.` : '—', '', '', ''
      ]);

      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];
    }

    // ── HOJA 2: DETALLE_CAPACITACION (datos base) ────────────────────────────
    {
      const ws = workbook.addWorksheet('DETALLE_CAPACITACION');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait' };
      [5, 14, 14, 14, 14, 14].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 6);
      const t = ws.getCell(1, 1);
      t.value = `DETALLE CAPACITACIÓN — ${anio}`;
      t.font  = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 28;

      ['N°', 'Periodo', 'Cap. Programadas', 'Cap. Realizadas', 'Part. Esperados', 'Part. Asistentes']
        .forEach((h, i) => { hdr(ws.getCell(2, i + 1), '2F5F8F', 9); ws.getCell(2, i + 1).value = h; });
      ws.getRow(2).height = 22;

      data.forEach((item, idx) => {
        dat(ws, idx + 3, [
          idx + 1,
          item.periodo,
          item.sinPlanificacion ? 'Sin datos' : item.capProgramadas,
          item.capRealizadas,
          item.sinPlanificacion ? 'Sin datos' : item.partEsperados,
          item.partAsistentes,
        ], idx);
      });

      totRow(ws, data.length + 3, ['', 'TOTAL',
        data.reduce((s: number, e: any) => s + e.capProgramadas, 0),
        data.reduce((s: number, e: any) => s + e.capRealizadas, 0),
        data.reduce((s: number, e: any) => s + e.partEsperados, 0),
        data.reduce((s: number, e: any) => s + e.partAsistentes, 0),
      ]);
    }

    // ── HOJA 3: PRINT_REPORTE ────────────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('PRINT_REPORTE');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      [5, 14, 14, 14, 14, 16, 14].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 7);
      const t = ws.getCell(1, 1);
      t.value = `REPORTE DE CAPACITACIÓN — ${anio}`;
      t.font  = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 32;

      ['N°', 'Periodo', 'Cap. Prog.', 'Cap. Real.', 'Part. Asist.', 'Cumplimiento (%)', 'Calificación']
        .forEach((h, i) => { hdr(ws.getCell(2, i + 1), '1F4E78', 10); ws.getCell(2, i + 1).value = h; });
      ws.getRow(2).height = 22;

      data.forEach((item, idx) => {
        dat(ws, idx + 3, [
          idx + 1, item.periodo, item.capProgramadas, item.capRealizadas, item.partAsistentes,
          item.cumplimiento !== null ? `${item.cumplimiento}%` : 'Sin datos',
          item.calificacion !== null ? item.calificacion : '—',
        ], idx);
      });

      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    FileSaver.saveAs(blob, fileName + '_export_' + new Date().getTime() + '.xlsx');
  }

  public async exportarRotacionCompleto(
    payload: { data: any[]; resumenAnual: any; anio: number },
    fileName: string
  ) {
    const workbook = new Workbook();
    const { data, resumenAnual, anio } = payload;
    const fechaGen = new Date().toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' });

    this.buildRotacionDashboard(workbook, anio, data, resumenAnual);

    const hdr = (cell: any, bg: string, sz = 10) => {
      cell.font  = { name: 'Calibri', size: sz, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bg}` } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { top: { style: 'thin', color: { argb: 'FF000000' } }, left: { style: 'thin', color: { argb: 'FF000000' } }, bottom: { style: 'thin', color: { argb: 'FF000000' } }, right: { style: 'thin', color: { argb: 'FF000000' } } };
    };
    const dat = (ws: any, rowNum: number, values: any[], idx: number, leftCols: number[] = []) => {
      const bg = idx % 2 === 0 ? 'FFF2F2F2' : 'FFFFFFFF';
      values.forEach((val, ci) => {
        const cell = ws.getRow(rowNum).getCell(ci + 1);
        cell.value = val;
        cell.font  = { name: 'Calibri', size: 9 };
        cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.alignment = { vertical: 'middle', horizontal: leftCols.includes(ci + 1) ? 'left' : 'center' };
        cell.border = { top: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
      ws.getRow(rowNum).height = 18;
    };
    const totRow = (ws: any, rowNum: number, values: any[]) => {
      ws.getRow(rowNum).height = 20;
      values.forEach((val, ci) => {
        const cell = ws.getCell(rowNum, ci + 1);
        cell.value = val;
        cell.font  = { name: 'Calibri', size: 10, bold: true };
        cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBDD7EE' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: { style: 'medium', color: { argb: 'FF2F5F8F' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
    };

    // ── HOJA 1: ROTACION_PERSONAL (indicador mensual) ────────────────────────
    {
      const ws = workbook.addWorksheet('ROTACION_PERSONAL');
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      [5, 14, 10, 10, 10, 10, 12, 10, 8, 8, 8].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 11);
      const t = ws.getCell(1, 1);
      t.value = `MATRIZ DE ROTACIÓN DE PERSONAL — ${anio}`;
      t.font  = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 28;

      ws.mergeCells(2, 1, 2, 2);  hdr(ws.getCell(2, 1), '002060'); ws.getCell(2, 1).value = 'IDENTIFICACIÓN';
      ws.mergeCells(2, 3, 2, 7);  hdr(ws.getCell(2, 3), '1F4E78'); ws.getCell(2, 3).value = 'MOVIMIENTO DE PERSONAL';
      ws.mergeCells(2, 8, 2, 11); hdr(ws.getCell(2, 8), '4472C4'); ws.getCell(2, 8).value = 'INDICADORES';
      ws.getRow(2).height = 22;

      ['N°', 'Periodo', 'Empl. Inicio', 'Ingresos', 'Salidas', 'Empl. Final', 'Promedio', 'IRP (%)', 'Calif.', 'Tend.', 'Trim.']
        .forEach((h, i) => { hdr(ws.getCell(3, i + 1), '2F5F8F', 9); ws.getCell(3, i + 1).value = h; });
      ws.getRow(3).height = 22;

      data.forEach((item, idx) => {
        dat(ws, idx + 4, [
          idx + 1,
          item.periodo,
          item.nEmpleadosInicio,
          item.nIngresos,
          item.nSalidas,
          item.nEmpleadosFinal,
          item.promedio,
          item.advertencia ? '⚠ S/D' : item.indiceRotacion,
          item.calificacion,
          item.tendencia === '+' ? '▲' : item.tendencia === '-' ? '▼' : '→',
          item.trimestre,
        ], idx);
      });

      totRow(ws, data.length + 4, ['', 'TOTALES',
        data[0]?.nEmpleadosInicio ?? 0,
        data.reduce((s: number, e: any) => s + e.nIngresos, 0),
        data.reduce((s: number, e: any) => s + e.nSalidas, 0),
        data[data.length - 1]?.nEmpleadosFinal ?? 0,
        resumenAnual.promedioEmpleados ?? 0,
        resumenAnual.irpAcumulado !== null ? `${resumenAnual.irpAcumulado}%` : '—',
        '', '', ''
      ]);

      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];
    }

    // ── HOJA 2: DETALLE_ROTACION ──────────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('DETALLE_ROTACION');
      ws.pageSetup = { paperSize: 9, orientation: 'landscape' };
      [5, 14, 10, 10, 10, 10, 12, 10, 8, 8, 20, 20].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 12);
      const t = ws.getCell(1, 1);
      t.value = `DETALLE DE ROTACIÓN — ${anio}`;
      t.font  = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 28;

      ['N°', 'Periodo', 'Empl. Inicio', 'Ingresos', 'Salidas', 'Empl. Final', 'Promedio', 'IRP (%)',
       'Voluntarias', 'Involuntarias', 'Motivo Principal', 'Área Afectada']
        .forEach((h, i) => { hdr(ws.getCell(2, i + 1), '2F5F8F', 9); ws.getCell(2, i + 1).value = h; });
      ws.getRow(2).height = 22;

      data.forEach((item, idx) => {
        dat(ws, idx + 3, [
          idx + 1,
          item.periodo,
          item.nEmpleadosInicio,
          item.nIngresos,
          item.nSalidas,
          item.nEmpleadosFinal,
          item.promedio,
          item.advertencia ? '⚠ Sin datos' : item.indiceRotacion,
          item.nVoluntarias ?? 0,
          item.nInvoluntarias ?? 0,
          item.motivoSalida,
          item.areaAfectada,
        ], idx, [11, 12]);
      });

      totRow(ws, data.length + 3, ['', 'TOTAL', '', '',
        data.reduce((s: number, e: any) => s + e.nSalidas, 0), '', '', '',
        resumenAnual.salidasVoluntarias ?? 0,
        resumenAnual.salidasInvoluntarias ?? 0,
        '', ''
      ]);
    }

    // ── HOJA 3: RESUMEN_AREA ──────────────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('RESUMEN_AREA');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait' };
      [30, 12, 12, 12, 25].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 5);
      const t = ws.getCell(1, 1);
      t.value = `RESUMEN POR ÁREA — ${anio}`;
      t.font  = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 28;

      ['Área', 'Total Salidas', 'Voluntarias', 'Involuntarias', 'Motivo más frecuente']
        .forEach((h, i) => { hdr(ws.getCell(2, i + 1), '1F4E78', 9); ws.getCell(2, i + 1).value = h; });
      ws.getRow(2).height = 22;

      // Agrupar por área
      const areaMap: Record<string, { total: number; vol: number; invol: number; motivos: Record<string, number> }> = {};
      data.forEach((mes: any) => {
        (mes.detalleSalidas || []).forEach((s: any) => {
          const k = s.area || 'Sin área';
          if (!areaMap[k]) areaMap[k] = { total: 0, vol: 0, invol: 0, motivos: {} };
          areaMap[k].total++;
          if (s.tipoSalida === 'voluntaria')   areaMap[k].vol++;
          if (s.tipoSalida === 'involuntaria') areaMap[k].invol++;
          const m = s.motivoSalida || 'Sin motivo';
          areaMap[k].motivos[m] = (areaMap[k].motivos[m] || 0) + 1;
        });
      });

      const areas = Object.entries(areaMap).sort((a, b) => b[1].total - a[1].total);
      areas.forEach(([area, v], idx) => {
        const motivoPpal = Object.entries(v.motivos).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
        dat(ws, idx + 3, [area, v.total, v.vol, v.invol, motivoPpal], idx, [1, 5]);
      });

      if (areas.length === 0) {
        const cell = ws.getCell(3, 1);
        cell.value = 'No se registraron salidas con área asignada';
        cell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF888888' } };
      }
    }

    // ── HOJA 4: PRINT_REPORTE ────────────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('PRINT_REPORTE');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      [22, 12, 10, 10, 10, 12, 12].forEach((w, i) => ws.getColumn(i + 1).width = w);

      // Título
      ws.mergeCells(1, 1, 1, 7);
      const t = ws.getCell(1, 1);
      t.value = `REPORTE EJECUTIVO — ROTACIÓN DE PERSONAL ${anio}`;
      t.font  = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 32;

      // KPIs resumen
      const kpiData: [string, any][] = [
        ['IRP Acumulado (%)',    resumenAnual.irpAcumulado !== null ? `${resumenAnual.irpAcumulado}%` : '—'],
        ['Total Salidas',        resumenAnual.totalSalidas],
        ['Total Ingresos',       resumenAnual.totalIngresos],
        ['Salidas Voluntarias',  resumenAnual.salidasVoluntarias],
        ['Salidas Involuntarias', resumenAnual.salidasInvoluntarias],
        ['Promedio Empleados',   resumenAnual.promedioEmpleados],
      ];
      let r = 2;
      ws.mergeCells(r, 1, r, 7);
      hdr(ws.getCell(r, 1), '1F4E78', 10); ws.getCell(r, 1).value = 'KPIs PRINCIPALES'; ws.getRow(r).height = 20;
      r++;
      kpiData.forEach(([label, value]) => {
        const row = ws.getRow(r);
        row.height = 18;
        const c1 = row.getCell(1); c1.value = label;
        c1.font = { name: 'Calibri', size: 10, bold: true }; c1.alignment = { horizontal: 'left', vertical: 'middle' };
        c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9EFF7' } };
        c1.border = { bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
        ws.mergeCells(r, 1, r, 3);
        const c4 = row.getCell(4); c4.value = value;
        c4.font = { name: 'Calibri', size: 11, bold: true }; c4.alignment = { horizontal: 'center', vertical: 'middle' };
        c4.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        c4.border = { bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
        ws.mergeCells(r, 4, r, 7);
        r++;
      });

      // Separador
      r++;
      ws.mergeCells(r, 1, r, 7);
      hdr(ws.getCell(r, 1), '4472C4', 10); ws.getCell(r, 1).value = 'TENDENCIA MENSUAL'; ws.getRow(r).height = 20;
      r++;

      // Tabla resumen mensual
      ['Periodo', 'Inicio', 'Ingresos', 'Salidas', 'Final', 'IRP (%)', 'Tendencia']
        .forEach((h, i) => { hdr(ws.getCell(r, i + 1), '2F5F8F', 9); ws.getCell(r, i + 1).value = h; });
      ws.getRow(r).height = 20; r++;

      data.forEach((item: any, idx: number) => {
        dat(ws, r, [
          item.periodo,
          item.nEmpleadosInicio,
          item.nIngresos,
          item.nSalidas,
          item.nEmpleadosFinal,
          item.advertencia ? '⚠' : `${item.indiceRotacion}%`,
          item.tendencia === '+' ? '▲' : item.tendencia === '-' ? '▼' : '→',
        ], idx);
        r++;
      });

      // Nota al pie
      r += 2;
      ws.mergeCells(r, 1, r, 7);
      const nota = ws.getCell(r, 1);
      nota.value = `Generado el ${fechaGen}. Este documento es de salida — no modifica el sistema.`;
      nota.font = { name: 'Calibri', size: 8, italic: true, color: { argb: 'FF888888' } };
      nota.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    FileSaver.saveAs(blob, fileName + '_export_' + new Date().getTime() + '.xlsx');
  }

  public async exportarVacacionesCompleto(
    payload: {
      activos:   any[];
      inactivos: any[];
      maxAnios:  number;
      rankingAreas: { area: string; empleados: number; diasPendientes: number }[];
      topPendientes?: { nombres: string; area: string; diasPendientes: number }[];
      alertaVencidosPorArea?: { area: string; empleados: number; diasPendientes: number }[];
      fechaConciliacion: string;
    },
    fileName: string
  ) {
    const workbook = new Workbook();
    const { activos, inactivos, maxAnios, rankingAreas, topPendientes = [], alertaVencidosPorArea = [], fechaConciliacion } = payload;
    const ANIO_COLORS = ['1F4E78', 'ED7D31', '70AD47', '4472C4', '7030A0', 'C00000', '19A0B7', '4EAC9B'];

    this.buildVacacionesDashboard(workbook, fechaConciliacion, rankingAreas, topPendientes, alertaVencidosPorArea);

    const hdr = (cell: any, bg: string, sz = 10) => {
      cell.font  = { name: 'Calibri', size: sz, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bg}` } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { top: { style: 'thin', color: { argb: 'FF000000' } }, left: { style: 'thin', color: { argb: 'FF000000' } }, bottom: { style: 'thin', color: { argb: 'FF000000' } }, right: { style: 'thin', color: { argb: 'FF000000' } } };
    };

    const dat = (ws: any, rowNum: number, values: any[], idx: number, leftCols: number[] = []) => {
      const bg = idx % 2 === 0 ? 'FFF2F2F2' : 'FFFFFFFF';
      values.forEach((val, ci) => {
        const cell = ws.getRow(rowNum).getCell(ci + 1);
        cell.value = val;
        cell.font  = { name: 'Calibri', size: 9 };
        cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.alignment = { vertical: 'middle', horizontal: leftCols.includes(ci + 1) ? 'left' : 'center', wrapText: false };
        cell.border = { top: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
      ws.getRow(rowNum).height = 18;
    };

    // Cols por año: Corte | Días | Tomado | Pendientes | Valor  (5 cols)
    const COLS_ID = 5; // N° Céd Nombres Área FIngreso
    const COLS_ANIO = 5;
    const buildMatriz = (ws: any, data: any[], sheetTitle: string) => {
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      const totalCols = COLS_ID + maxAnios * COLS_ANIO + 2; // +2 totales

      // Fila 1: título
      ws.mergeCells(1, 1, 1, totalCols);
      const tc = ws.getCell(1, 1);
      tc.value = `${sheetTitle} — Conciliación: ${fechaConciliacion}`;
      tc.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      tc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      tc.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 28;

      // Fila 2: secciones
      ws.mergeCells(2, 1, 2, COLS_ID);
      hdr(ws.getCell(2, 1), '002060', 10);
      ws.getCell(2, 1).value = 'IDENTIFICACIÓN';
      let ci = COLS_ID + 1;
      for (let a = 0; a < maxAnios; a++) {
        ws.mergeCells(2, ci, 2, ci + COLS_ANIO - 1);
        hdr(ws.getCell(2, ci), ANIO_COLORS[a % ANIO_COLORS.length], 10);
        ws.getCell(2, ci).value = `AÑO ${a + 1}`;
        ci += COLS_ANIO;
      }
      ws.mergeCells(2, ci, 2, ci + 1);
      hdr(ws.getCell(2, ci), '404040', 10);
      ws.getCell(2, ci).value = 'TOTALES';
      ws.getRow(2).height = 24;

      // Fila 3: sub-cabeceras
      const sub = ['N°', 'Cédula', 'Nombres y Apellidos', 'Área', 'F. Ingreso'];
      for (let a = 0; a < maxAnios; a++) sub.push('Corte', 'Días', 'Tomado', 'Pendientes', 'Valor (Pdte.)');
      sub.push('Días Pend.', 'Provisión (Pdte.)');
      sub.forEach((h, i) => { hdr(ws.getCell(3, i + 1), '2F5F8F', 9); ws.getCell(3, i + 1).value = h; });
      ws.getRow(3).height = 22;

      // Anchos
      ws.getColumn(1).width = 5; ws.getColumn(2).width = 13; ws.getColumn(3).width = 30;
      ws.getColumn(4).width = 18; ws.getColumn(5).width = 12;
      for (let a = 0; a < maxAnios; a++) {
        const base = COLS_ID + 1 + a * COLS_ANIO;
        ws.getColumn(base).width = 12; ws.getColumn(base + 1).width = 8;
        ws.getColumn(base + 2).width = 8; ws.getColumn(base + 3).width = 9;
        ws.getColumn(base + 4).width = 12;
      }
      ws.getColumn(COLS_ID + maxAnios * COLS_ANIO + 1).width = 10;
      ws.getColumn(COLS_ID + maxAnios * COLS_ANIO + 2).width = 14;

      // Datos
      data.forEach((emp, idx) => {
        const vals: any[] = [idx + 1, emp.cedula, emp.nombres, emp.area, emp.fechaIngreso];
        for (let a = 1; a <= maxAnios; a++) {
          vals.push(
            emp[`anio${a}_corte`]      || '-',
            emp[`anio${a}_dias`]       || 0,
            emp[`anio${a}_tomado`]     || 0,
            emp[`anio${a}_pendientes`] || 0,
            'Pdte. Nómina'
          );
        }
        vals.push(emp.totalDiasPendientes || 0, 'Pdte. Nómina');
        dat(ws, idx + 4, vals, idx, [3, 4, 5]);
      });

      // Fila totales
      if (data.length > 0) {
        const tr = data.length + 4;
        ws.getRow(tr).height = 20;
        const tvals: any[] = ['', '', 'TOTALES', '', ''];
        for (let a = 0; a < maxAnios; a++) tvals.push('', '', '', '', '');
        tvals.push(
          data.reduce((s, e) => s + (e.totalDiasPendientes || 0), 0),
          'Pdte. Nómina'
        );
        tvals.forEach((val, ci) => {
          const cell = ws.getCell(tr, ci + 1);
          cell.value = val;
          cell.font = { name: 'Calibri', size: 10, bold: true };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBDD7EE' } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.border = { top: { style: 'medium', color: { argb: 'FF2F5F8F' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
        });
      }

      ws.views = [{ state: 'frozen', xSplit: COLS_ID, ySplit: 3 }];
    };

    // ── HOJA 1: MATRIZ (activos) ─────────────────────────────────────────
    buildMatriz(workbook.addWorksheet('MATRIZ'), activos, 'VACACIONES ANUALES — ACTIVOS');

    // ── HOJA 2: INACTIVO ────────────────────────────────────────────────
    buildMatriz(workbook.addWorksheet('INACTIVO'), inactivos, 'VACACIONES ANUALES — INACTIVOS');

    // ── HOJA 3: RESUMEN_AREA ────────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('RESUMEN_AREA');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait' };
      [6, 30, 12, 14, 14].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 5);
      hdr(ws.getCell(1, 1), '002060', 12);
      ws.getCell(1, 1).value = `RESUMEN POR ÁREA — ${fechaConciliacion}`;
      ws.getRow(1).height = 28;

      ['#', 'Área', 'Empleados', 'Días Pendientes', 'Provisión (Pdte.)'].forEach((h, i) => {
        hdr(ws.getCell(2, i + 1), '2F5F8F', 10);
        ws.getCell(2, i + 1).value = h;
      });
      ws.getRow(2).height = 22;

      rankingAreas.forEach((r, idx) => {
        dat(ws, idx + 3, [idx + 1, r.area, r.empleados, r.diasPendientes, 'Pdte. Nómina'], idx, [2]);
      });

      // Fila total
      const tr = rankingAreas.length + 3;
      ws.getRow(tr).height = 20;
      [
        '', 'TOTAL',
        rankingAreas.reduce((s, r) => s + r.empleados, 0),
        rankingAreas.reduce((s, r) => s + r.diasPendientes, 0),
        'Pdte. Nómina'
      ].forEach((val, ci) => {
        const cell = ws.getCell(tr, ci + 1);
        cell.value = val;
        cell.font = { name: 'Calibri', size: 10, bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBDD7EE' } };
        cell.alignment = { vertical: 'middle', horizontal: ci === 1 ? 'left' : 'center' };
        cell.border = { top: { style: 'medium', color: { argb: 'FF2F5F8F' } }, bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } }, left: { style: 'thin', color: { argb: 'FFD3D3D3' } }, right: { style: 'thin', color: { argb: 'FFD3D3D3' } } };
      });
    }

    // ── HOJA 4: PRINT_REPORTE ───────────────────────────────────────────
    {
      const ws = workbook.addWorksheet('PRINT_REPORTE');
      ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      [6, 14, 30, 18, 12, 10, 10, 10, 14].forEach((w, i) => ws.getColumn(i + 1).width = w);

      ws.mergeCells(1, 1, 1, 9);
      const t = ws.getCell(1, 1);
      t.value = `REPORTE DE VACACIONES — ${fechaConciliacion}`;
      t.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
      t.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.getRow(1).height = 32;

      ['N°', 'Cédula', 'Nombres y Apellidos', 'Área', 'F. Ingreso', 'Días Causados', 'Días Tomados', 'Días Pend.', 'Provisión (Pdte.)']
        .forEach((h, i) => { hdr(ws.getCell(2, i + 1), '1F4E78', 10); ws.getCell(2, i + 1).value = h; });
      ws.getRow(2).height = 22;

      activos.forEach((emp, idx) => {
        dat(ws, idx + 3, [
          idx + 1, emp.cedula, emp.nombres, emp.area, emp.fechaIngreso,
          emp.totalDiasCausados || 0,
          emp.totalDiasTomados  || 0,
          emp.totalDiasPendientes || 0,
          'Pdte. Nómina'
        ], idx, [3, 4, 5]);
      });

      ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    FileSaver.saveAs(blob, fileName + '_export_' + new Date().getTime() + '.xlsx');
  }

  private addDashboardSheet(workbook: Workbook, title: string, subtitle: string) {
    const ws = workbook.addWorksheet('DASHBOARD');
    ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
    for (let i = 1; i <= 12; i++) {
      ws.getColumn(i).width = 14;
    }

    ws.mergeCells(1, 1, 1, 12);
    const titleCell = ws.getCell(1, 1);
    titleCell.value = title;
    titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002060' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 28;

    ws.mergeCells(2, 1, 2, 12);
    const subtitleCell = ws.getCell(2, 1);
    subtitleCell.value = subtitle;
    subtitleCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF44546A' } };
    subtitleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 18;

    return ws;
  }

  private addImageBase64ToSheet(
    workbook: Workbook,
    worksheet: any,
    base64: string,
    tl: { col: number; row: number },
    ext: { width: number; height: number }
  ) {
    const imageId = workbook.addImage({
      base64,
      extension: 'png'
    });

    worksheet.addImage(imageId, { tl, ext });
  }

  private renderLineChartImage(config: {
    title: string;
    labels: string[];
    series: Array<{ name: string; data: number[]; color?: string }>;
    targetLine?: number;
    ySuffix?: string;
  }): string {
    const width = 760;
    const height = 320;
    const padding = { top: 46, right: 24, bottom: 56, left: 56 };
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return '';
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#1F2937';
    ctx.font = 'bold 18px Calibri';
    ctx.fillText(config.title, 20, 28);

    const allValues = config.series.flatMap(s => s.data).filter(v => Number.isFinite(v));
    if (config.targetLine !== undefined) {
      allValues.push(config.targetLine);
    }
    const maxValue = Math.max(...allValues, 1);
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const originX = padding.left;
    const originY = height - padding.bottom;

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartHeight / 4) * i;
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + chartWidth, y);
      ctx.stroke();

      const labelValue = ((maxValue * (4 - i)) / 4).toFixed(1);
      ctx.fillStyle = '#64748B';
      ctx.font = '11px Calibri';
      ctx.fillText(`${labelValue}${config.ySuffix || ''}`, 8, y + 4);
    }

    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(originX, padding.top);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + chartWidth, originY);
    ctx.stroke();

    const stepX = config.labels.length > 1 ? chartWidth / (config.labels.length - 1) : chartWidth;
    config.labels.forEach((label, index) => {
      const x = originX + stepX * index;
      ctx.fillStyle = '#475569';
      ctx.font = '11px Calibri';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, originY + 20);
    });

    if (config.targetLine !== undefined) {
      const y = originY - (config.targetLine / maxValue) * chartHeight;
      ctx.strokeStyle = '#ED7D31';
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + chartWidth, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ED7D31';
      ctx.textAlign = 'right';
      ctx.fillText(`Meta ${config.targetLine}${config.ySuffix || ''}`, originX + chartWidth, y - 6);
    }

    ctx.textAlign = 'left';
    config.series.forEach((series, idx) => {
      const color = series.color || this.chartPalette[idx % this.chartPalette.length];
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();

      series.data.forEach((value, index) => {
        const x = originX + stepX * index;
        const y = originY - ((value || 0) / maxValue) * chartHeight;
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();

      series.data.forEach((value, index) => {
        const x = originX + stepX * index;
        const y = originY - ((value || 0) / maxValue) * chartHeight;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    config.series.forEach((series, idx) => {
      const color = series.color || this.chartPalette[idx % this.chartPalette.length];
      const legendX = 20 + idx * 170;
      const legendY = height - 18;
      ctx.fillStyle = color;
      ctx.fillRect(legendX, legendY - 8, 14, 8);
      ctx.fillStyle = '#334155';
      ctx.font = '12px Calibri';
      ctx.fillText(series.name, legendX + 20, legendY);
    });

    return canvas.toDataURL('image/png');
  }

  private renderHorizontalBarChartImage(config: {
    title: string;
    items: Array<{ label: string; value: number; color?: string; secondaryLabel?: string }>;
    valueSuffix?: string;
  }): string {
    const width = 760;
    const itemHeight = 36;
    const height = Math.max(220, 78 + config.items.length * itemHeight);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return '';
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#1F2937';
    ctx.font = 'bold 18px Calibri';
    ctx.fillText(config.title, 20, 30);

    const maxValue = Math.max(...config.items.map(i => i.value), 1);
    const labelX = 20;
    const barX = 250;
    const barMaxWidth = 430;

    config.items.forEach((item, index) => {
      const y = 58 + index * itemHeight;
      const color = item.color || this.chartPalette[index % this.chartPalette.length];
      const barWidth = (item.value / maxValue) * barMaxWidth;

      ctx.fillStyle = '#334155';
      ctx.font = '12px Calibri';
      ctx.fillText(item.label, labelX, y + 15);
      if (item.secondaryLabel) {
        ctx.fillStyle = '#64748B';
        ctx.font = '10px Calibri';
        ctx.fillText(item.secondaryLabel, labelX, y + 28);
      }

      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(barX, y, barMaxWidth, 16);
      ctx.fillStyle = color;
      ctx.fillRect(barX, y, barWidth, 16);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 11px Calibri';
      ctx.fillText(`${item.value}${config.valueSuffix || ''}`, barX + barMaxWidth + 10, y + 12);
    });

    return canvas.toDataURL('image/png');
  }

  private promedioNumerico(valores: Array<number | null | undefined>): number {
    const validos = valores.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    if (validos.length === 0) {
      return 0;
    }
    return validos.reduce((acc, value) => acc + value, 0) / validos.length;
  }

  private calcularCalificacionIndicador(valor: number, lci: number, meta: number, lcs: number): number {
    if (valor <= lci) {
      return 0;
    }
    if (valor <= meta) {
      return parseFloat(((valor / meta) * 2.23).toFixed(2));
    }
    if (valor <= lcs) {
      return parseFloat((((valor - meta) / Math.max(lcs - meta, 0.0001)) * 3.3).toFixed(2));
    }
    return parseFloat((3.3 + (valor - lcs) * 100).toFixed(2));
  }

  private ultimaFechaMes(mes: number, anio: number): string {
    const ultimaFecha = new Date(anio, mes, 0);
    return ultimaFecha.toISOString().slice(0, 10);
  }

  private buildCapacitacionDashboard(workbook: Workbook, anio: number, data: any[]) {
    const ws = this.addDashboardSheet(workbook, `DASHBOARD CAPACITACION ${anio}`, 'Hoja visual para entrega ejecutiva del reporte');
    const labels = data.map(d => (d.periodo || '-').toString().substring(0, 3).toUpperCase());
    const cumplimiento = data.map(d => Number(d.cumplimiento || 0));
    const asistentes = data.map(d => Number(d.partAsistentes || 0));

    const line = this.renderLineChartImage({
      title: 'Cumplimiento mensual de capacitacion',
      labels,
      series: [{ name: 'Cumplimiento (%)', data: cumplimiento, color: '#4472C4' }],
      targetLine: 80,
      ySuffix: '%'
    });
    const bars = this.renderHorizontalBarChartImage({
      title: 'Participantes asistentes por periodo',
      items: data.map((d: any, idx: number) => ({
        label: d.periodo,
        value: Number(d.partAsistentes || 0),
        color: this.chartPalette[idx % this.chartPalette.length],
        secondaryLabel: `Prog: ${d.capProgramadas || 0} | Real: ${d.capRealizadas || 0}`
      }))
    });

    if (line) this.addImageBase64ToSheet(workbook, ws, line, { col: 0.2, row: 2.6 }, { width: 760, height: 320 });
    if (bars) this.addImageBase64ToSheet(workbook, ws, bars, { col: 0.2, row: 18.4 }, { width: 760, height: Math.max(220, 78 + data.length * 36) });
  }

  private buildRotacionDashboard(workbook: Workbook, anio: number, data: any[], resumenAnual: any) {
    const ws = this.addDashboardSheet(workbook, `DASHBOARD ROTACION ${anio}`, 'Resumen visual del indice de rotacion y composicion de salidas');
    const labels = data.map(d => (d.periodo || '-').toString().substring(0, 3).toUpperCase());
    const irp = data.map(d => Number(d.indiceRotacion || 0));

    const line = this.renderLineChartImage({
      title: 'Indice de rotacion por mes',
      labels,
      series: [{ name: 'IRP (%)', data: irp, color: '#C00000' }],
      targetLine: 2,
      ySuffix: '%'
    });
    const bars = this.renderHorizontalBarChartImage({
      title: 'Salidas por area afectada',
      items: data
        .filter((d: any) => d.areaAfectada && d.areaAfectada !== '-')
        .sort((a: any, b: any) => Number(b.nSalidas || 0) - Number(a.nSalidas || 0))
        .slice(0, 8)
        .map((d: any, idx: number) => ({
          label: d.areaAfectada,
          value: Number(d.nSalidas || 0),
          color: this.chartPalette[idx % this.chartPalette.length],
          secondaryLabel: `Vol: ${d.nVoluntarias || 0} | Invol: ${d.nInvoluntarias || 0}`
        }))
    });

    if (line) this.addImageBase64ToSheet(workbook, ws, line, { col: 0.2, row: 2.6 }, { width: 760, height: 320 });
    if (bars) this.addImageBase64ToSheet(workbook, ws, bars, { col: 0.2, row: 18.4 }, { width: 760, height: Math.max(220, 78 + Math.min(data.length, 8) * 36) });

    ws.mergeCells(40, 1, 40, 6);
    ws.getCell(40, 1).value = `IRP acumulado: ${resumenAnual.irpAcumulado ?? '-'}% | Total salidas: ${resumenAnual.totalSalidas ?? 0} | Total ingresos: ${resumenAnual.totalIngresos ?? 0}`;
    ws.getCell(40, 1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF334155' } };
  }

  private buildVacacionesDashboard(
    workbook: Workbook,
    fechaConciliacion: string,
    rankingAreas: { area: string; empleados: number; diasPendientes: number }[],
    topPendientes: { nombres: string; area: string; diasPendientes: number }[] = [],
    alertaVencidosPorArea: { area: string; empleados: number; diasPendientes: number }[] = []
  ) {
    const ws = this.addDashboardSheet(workbook, `DASHBOARD VACACIONES ${fechaConciliacion}`, 'Resumen visual de pendientes y alertas por area');

    const areas = this.renderHorizontalBarChartImage({
      title: 'Dias pendientes por area',
      items: rankingAreas.slice(0, 10).map((item, idx) => ({
        label: item.area,
        value: Number(item.diasPendientes || 0),
        color: this.chartPalette[idx % this.chartPalette.length],
        secondaryLabel: `${item.empleados || 0} empleado(s)`
      })),
      valueSuffix: ' d'
    });

    const pendientes = this.renderHorizontalBarChartImage({
      title: 'Top empleados con mas dias pendientes',
      items: topPendientes.slice(0, 10).map((item, idx) => ({
        label: item.nombres,
        value: Number(item.diasPendientes || 0),
        color: this.chartPalette[idx % this.chartPalette.length],
        secondaryLabel: item.area
      })),
      valueSuffix: ' d'
    });

    const alertas = this.renderHorizontalBarChartImage({
      title: 'Alertas vencidas por area',
      items: alertaVencidosPorArea.slice(0, 10).map((item, idx) => ({
        label: item.area,
        value: Number(item.diasPendientes || 0),
        color: '#C00000',
        secondaryLabel: `${item.empleados || 0} empleado(s)`
      })),
      valueSuffix: ' d'
    });

    if (areas) this.addImageBase64ToSheet(workbook, ws, areas, { col: 0.2, row: 2.6 }, { width: 760, height: Math.max(220, 78 + Math.min(rankingAreas.length, 10) * 36) });
    if (pendientes) this.addImageBase64ToSheet(workbook, ws, pendientes, { col: 0.2, row: 18.4 }, { width: 760, height: Math.max(220, 78 + Math.min(topPendientes.length || 1, 10) * 36) });
    if (alertas) this.addImageBase64ToSheet(workbook, ws, alertas, { col: 0.2, row: 34.2 }, { width: 760, height: Math.max(220, 78 + Math.min(alertaVencidosPorArea.length || 1, 10) * 36) });
  }

  private buildAusentismoDashboard(
    workbook: Workbook,
    anio: number,
    resumenMensual: any[],
    topAreas: { area: string; totalDias: number }[],
    topTipos: { tipo: string; count: number }[]
  ) {
    const ws = this.addDashboardSheet(workbook, `DASHBOARD AUSENTISMO ${anio}`, 'Resumen visual del indicador IAL, areas y motivos');
    const labels = resumenMensual.map(r => (r.periodo || '-').toString().substring(0, 3).toUpperCase());
    const ial = resumenMensual.map(r => Number(Number(r.ialPct || 0).toFixed(4)));
    const line = this.renderLineChartImage({
      title: 'Indice de ausentismo laboral por mes',
      labels,
      series: [{ name: 'IAL (%)', data: ial, color: '#4472C4' }],
      targetLine: 3,
      ySuffix: '%'
    });
    const areas = this.renderHorizontalBarChartImage({
      title: 'Top areas por dias de ausentismo',
      items: topAreas.map((item, idx) => ({
        label: item.area,
        value: Number(item.totalDias || 0),
        color: this.chartPalette[idx % this.chartPalette.length]
      })),
      valueSuffix: ' d'
    });
    const tipos = this.renderHorizontalBarChartImage({
      title: 'Top motivos de ausentismo',
      items: topTipos.map((item, idx) => ({
        label: item.tipo,
        value: Number(item.count || 0),
        color: this.chartPalette[idx % this.chartPalette.length]
      }))
    });

    if (line) this.addImageBase64ToSheet(workbook, ws, line, { col: 0.2, row: 2.6 }, { width: 760, height: 320 });
    if (areas) this.addImageBase64ToSheet(workbook, ws, areas, { col: 0.2, row: 18.4 }, { width: 760, height: Math.max(220, 78 + Math.min(topAreas.length || 1, 10) * 36) });
    if (tipos) this.addImageBase64ToSheet(workbook, ws, tipos, { col: 0.2, row: 34.2 }, { width: 760, height: Math.max(220, 78 + Math.min(topTipos.length || 1, 10) * 36) });
  }

  private async saveAsExcelFile(buffer: any, fileName: string) {
    const data: Blob = new Blob([buffer], { type: EXCEL_TYPE });
    FileSaver.saveAs(data, fileName + '_export_' + new Date().getTime() + EXCEL_EXTENSION);
  }

  public async leerExcel(event: any) {
    return new Promise((resolve, reject) => {
      let file = event.target.files[0];
      let fileReader = new FileReader();
      fileReader.readAsBinaryString(file);
      fileReader.onload = async (e) => {
        var workBook = XLSX.read(fileReader.result, { type: 'binary' });
        var sheetNames = workBook.SheetNames;
        this.dataExcel = XLSX.utils.sheet_to_json(workBook.Sheets[sheetNames[0]]);
        resolve(this.dataExcel);
      }
    });
  }
}
