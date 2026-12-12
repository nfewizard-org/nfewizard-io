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

/** Retorno do status do serviço (`retConsStatServMDFe`). */
export interface RetConsStatServMDFe {
    versao?: string;
    tpAmb: string | number;
    verAplic: string;
    /** 107 = em operação; 108 = paralisado momentaneamente; 109 = paralisado sem previsão */
    cStat: string | number;
    xMotivo: string;
    cUF: string | number;
    dhRecbto: string;
    tMed?: string | number;
    dhRetorno?: string;
    xObs?: string;
    xml?: string;
}

/** Retorno da consulta da situação do MDF-e (`retConsSitMDFe`). */
export interface RetConsSitMDFe {
    versao?: string;
    tpAmb: string | number;
    verAplic: string;
    /** 100 = autorizado; 101 = cancelamento homologado; 132 = encerramento homologado */
    cStat: string | number;
    xMotivo: string;
    cUF: string | number;
    protMDFe?: any;
    procEventoMDFe?: any;
    procInfraSA?: { nProtDTe: string | number; dhProt: string };
    xml?: string;
}

/** Retorno da consulta de MDF-e não encerrados (`retConsMDFeNaoEnc`). */
export interface RetConsMDFeNaoEnc {
    versao?: string;
    tpAmb: string | number;
    verAplic: string;
    /** 111 = há MDF-e não encerrados; 112 = nenhum MDF-e não encerrado */
    cStat: string | number;
    xMotivo: string;
    cUF: string | number;
    infMDFe?: { chMDFe: string; nProt: string | number } | Array<{ chMDFe: string; nProt: string | number }>;
    xml?: string;
}

/** Dados para a consulta de MDF-e não encerrados: CNPJ ou CPF do emitente. */
export type ConsultaNaoEncerradosMDFe =
    | { CNPJ: string; CPF?: never }
    | { CPF: string; CNPJ?: never };
