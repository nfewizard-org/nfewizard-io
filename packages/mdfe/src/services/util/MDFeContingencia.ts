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

/** Formas de emissão do MDF-e (`ide/tpEmis`). */
export const TP_EMIS = {
    /** Emissão normal */
    NORMAL: 1,
    /** Contingência off-line: o XML é emitido/assinado, o DAMDFE é impresso e o XML é transmitido depois */
    CONTINGENCIA: 2,
    /** Regime Especial da Nota Fiscal Fácil (NFF) */
    NFF: 3,
} as const;

/** Prazo (em horas) para transmitir o MDF-e emitido em contingência, contado da emissão. */
export const PRAZO_CONTINGENCIA_HORAS = 168;

export function tpEmisDaChave(chave: string): number {
    return Number(String(chave).charAt(34));
}

export function emContingencia(tpEmis: number | string | undefined): boolean {
    return Number(tpEmis) === TP_EMIS.CONTINGENCIA;
}

/** Horas decorridas desde `dhEmi` (ISO 8601 com fuso). */
export function horasDesdeEmissao(dhEmi: string, agora: Date = new Date()): number {
    return (agora.getTime() - new Date(dhEmi).getTime()) / 3_600_000;
}
