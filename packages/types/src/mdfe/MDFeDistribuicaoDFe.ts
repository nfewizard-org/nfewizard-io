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

/** Distribuição de DF-e do MDF-e por último NSU (`distNSU`). */
export interface DFePorUltimoNSUMDFe {
    /** CNPJ do interessado no DF-e (a autenticação é pelo CNPJ base do certificado). */
    CNPJ?: string;
    /** CPF do interessado no DF-e. */
    CPF?: string;
    distNSU: {
        /** Último NSU recebido. Com zero ou NSU muito antigo, retorna apenas documentos dos últimos 6 meses. */
        ultNSU: string | number;
    };
}

/** Distribuição de DF-e do MDF-e por NSU específico (`consNSU`). */
export interface DFePorNSUMDFe {
    CNPJ?: string;
    CPF?: string;
    consNSU: {
        /** NSU a consultar (fecha lacunas na sequência). */
        NSU: string | number;
    };
}

export type ConsultaMDFe = DFePorUltimoNSUMDFe | DFePorNSUMDFe;
