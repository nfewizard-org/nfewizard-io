/*
 * This file is part of NFeWizard-io.
 *
 * NFeWizard-io is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * NFeWizard-io is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with NFeWizard-io. If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Chave de acesso do MDF-e (44 posições):
 * cUF(2) AAMM(4) CNPJ/CPF(14) mod(2) serie(3) nMDF(9) tpEmis(1) cMDF(8) DV(1).
 *
 * O CNPJ pode ser alfanumérico (NT Conjunta 2025.001): cada caractere vale `ASCII - 48` no módulo 11.
 */

export interface PartesChaveMDFe {
    cUF: string;
    anoMes: string;
    documento: string;
    mod: string;
    serie: string;
    nMDF: string;
    tpEmis: string;
    cMDF: string;
    dv: string;
}

const REGEX_CHAVE = /^\d{2}\d{4}[A-Z0-9]{12}\d{2}\d{2}\d{3}\d{9}\d\d{8}\d$/;

/** Módulo 11 (base 2..9, da direita para a esquerda) sobre os 43 primeiros caracteres da chave. */
export function calcularDVChaveMDFe(sequencia: string): number {
    let soma = 0;
    let peso = 2;
    for (let i = sequencia.length - 1; i >= 0; i--) {
        soma += (sequencia.charCodeAt(i) - 48) * peso;
        peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    return resto === 0 || resto === 1 ? 0 : 11 - resto;
}

/** `AAMM` a partir de `dhEmi` (usa o texto da data para não sofrer efeito de fuso horário). */
export function anoMesDeDhEmi(dhEmi: string): string {
    const m = String(dhEmi).match(/^(\d{4})-(\d{2})/);
    if (m) return m[1].slice(-2) + m[2];
    const d = new Date(dhEmi);
    return String(d.getUTCFullYear()).slice(-2) + String(d.getUTCMonth() + 1).padStart(2, '0');
}

/** Normaliza o documento do emitente para 14 posições (CPF recebe zeros à esquerda). */
export function documentoParaChave(documento: string): string {
    const limpo = String(documento).replace(/[.\-\/\s]/g, '').toUpperCase();
    return limpo.length === 11 ? limpo.padStart(14, '0') : limpo;
}

export function gerarCodigoNumericoMDFe(nMDF?: string | number): string {
    const nMDFPad = nMDF === undefined ? '' : String(nMDF).padStart(8, '0').slice(-8);
    let cMDF: string;
    do {
        cMDF = String(Math.floor(Math.random() * 100000000)).padStart(8, '0');
    } while (cMDF === nMDFPad || cMDF === '00000000');
    return cMDF;
}

export interface MontarChaveMDFeProps {
    cUF: string | number;
    anoMes: string;
    documento: string;
    mod?: string | number;
    serie: string | number;
    nMDF: string | number;
    tpEmis: string | number;
    cMDF: string | number;
}

export function montarChaveMDFe(p: MontarChaveMDFeProps): { chave: string; dv: number } {
    const sequencia = [
        String(p.cUF).padStart(2, '0'),
        p.anoMes,
        documentoParaChave(String(p.documento)),
        String(p.mod ?? 58).padStart(2, '0'),
        String(p.serie).padStart(3, '0'),
        String(p.nMDF).padStart(9, '0'),
        String(p.tpEmis),
        String(p.cMDF).padStart(8, '0'),
    ].join('');
    if (sequencia.length !== 43) {
        throw new Error(`Chave de acesso do MDF-e inválida: a sequência base deve ter 43 posições (obtido ${sequencia.length}). Verifique cUF, série, nMDF, emitente e cMDF.`);
    }
    const dv = calcularDVChaveMDFe(sequencia);
    return { chave: `${sequencia}${dv}`, dv };
}

export function chaveMDFeValida(chave: string): boolean {
    return validarChaveMDFe(chave) === undefined;
}

/** Retorna o motivo da invalidez da chave, ou `undefined` quando válida. */
export function validarChaveMDFe(chave: string): string | undefined {
    if (typeof chave !== 'string' || chave.length !== 44) return 'a chave deve conter 44 caracteres';
    if (!REGEX_CHAVE.test(chave)) return 'formato inválido (UF, AAMM, CNPJ/CPF, modelo, série, número, tpEmis, cMDF e DV)';
    if (chave.substring(20, 22) !== '58') return 'modelo diferente de 58';
    if (/^0+$/.test(chave.substring(25, 34))) return 'número do MDF-e zerado';
    if (calcularDVChaveMDFe(chave.substring(0, 43)) !== Number(chave[43])) return 'dígito verificador inválido';
    return undefined;
}

export function partesChaveMDFe(chave: string): PartesChaveMDFe {
    return {
        cUF: chave.substring(0, 2),
        anoMes: chave.substring(2, 6),
        documento: chave.substring(6, 20),
        mod: chave.substring(20, 22),
        serie: chave.substring(22, 25),
        nMDF: chave.substring(25, 34),
        tpEmis: chave.substring(34, 35),
        cMDF: chave.substring(35, 43),
        dv: chave.substring(43, 44),
    };
}

/** Série 920–969: emitente pessoa física (CPF) com inscrição estadual. Séries 970–979 (TAC/CPF) via PAA. */
export function serieDeCPF(serie: string | number): boolean {
    const n = Number(serie);
    return (n >= 920 && n <= 969) || (n >= 970 && n <= 979);
}

/** Autor padrão de um evento do emitente: CPF quando a chave indica pessoa física (série 920–979 ou tpEmis 3), senão o CNPJ. */
export function autorDaChave(chave: string): { CNPJ: string } | { CPF: string } {
    const { documento, serie, tpEmis } = partesChaveMDFe(chave);
    if (serieDeCPF(serie) || (tpEmis === '3' && documento.startsWith('000'))) {
        return { CPF: documento.substring(3) };
    }
    return { CNPJ: documento };
}
