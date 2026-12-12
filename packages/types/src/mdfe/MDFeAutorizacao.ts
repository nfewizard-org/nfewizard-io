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

import type { LayoutMDFeBase, MDFeInfMDFe } from './MDFeLayout.js';

/** Versão vigente do leiaute do MDF-e (PL_MDFe 3.00b). */
export type MDFeVersao = '3.00';

/** Informações do MDF-e, acrescidas dos atributos `Id` e `versao` (opcionais: a lib calcula a chave e informa a versão). */
export type InfMDFeComAtributos = MDFeInfMDFe & {
    /** Id da tag assinada ("MDFe" + chave de acesso). Se informado, a chave de acesso é reaproveitada (útil na transmissão de contingência). */
    Id?: string;
    /** Versão do leiaute. Preenchida pela lib. */
    versao?: string;
};

/** Leiaute do MDF-e (`MDFe`) tal como aceito pela lib. */
export interface LayoutMDFe extends Omit<LayoutMDFeBase, 'infMDFe'> {
    infMDFe: InfMDFeComAtributos;
}

/** Payload da autorização: um ou mais MDF-e (cada um é transmitido em uma chamada síncrona própria). */
export interface MDFe {
    MDFe: LayoutMDFe | LayoutMDFe[];
}

/** Protocolo de autorização de uso (`protMDFe`). */
export interface ProtMDFe {
    versao?: string;
    infProt: {
        Id?: string;
        tpAmb: string | number;
        verAplic: string;
        chMDFe: string;
        dhRecbto: string;
        nProt?: string;
        digVal?: string;
        cStat: string | number;
        xMotivo: string;
        infFisco?: { cMsg: string | number; xMsg: string };
    };
}

export interface MDFeAutorizacaoResultadoItem<T = LayoutMDFe> {
    /** MDF-e transmitido, com os campos calculados pela lib (cDV, cMDF, verProc, qrCodMDFe...). */
    MDFe: T;
    /** Protocolo devolvido pela SEFAZ. */
    protMDFe?: ProtMDFe;
    /** XML assinado transmitido. */
    xmlAssinado: string;
    /** XML do MDF-e processado (`mdfeProc` = MDF-e + protocolo), pronto para armazenar quando autorizado. */
    xmlProc?: string;
}

export interface MDFeAutorizacaoResultado<T = LayoutMDFe> {
    /** `true` quando todos os MDF-e foram autorizados (cStat 100). */
    success: boolean;
    xMotivo: Array<{ chMDFe?: string; cStat?: string | number; xMotivo?: string }>;
    xmls: MDFeAutorizacaoResultadoItem<T>[];
}
