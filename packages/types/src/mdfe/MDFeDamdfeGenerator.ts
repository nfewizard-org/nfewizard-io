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

import type { LayoutMDFe, ProtMDFe } from './MDFeAutorizacao.js';

export type MDFeGerarDamdfeProps = {
    /** Dados do MDF-e e do protocolo de autorização. */
    data: {
        MDFe: LayoutMDFe | LayoutMDFe[];
        /** Protocolo de autorização de uso (`protMDFe`). Sem ele, o DAMDFE é impresso como "não autorizado". */
        protMDFe?: ProtMDFe;
        /** Força a remoção da mensagem de "MDF-e sem protocolo de autorização". */
        forceTransmitida?: boolean;
    };
    /** Chave de acesso do MDF-e (44 posições). */
    chave: string;
    /** Local onde o DAMDFE (PDF) será gravado. */
    outputPath: string;
    /** Logo do emitente (caminho de arquivo ou Buffer) — opcional. */
    logo?: string | Buffer;
    /** Orientação da página. O DAMDFE oficial é retrato (padrão). */
    orientacao?: 'portrait' | 'landscape';
};

export type MDFeGerarDamdfeFromXmlProps = Omit<MDFeGerarDamdfeProps, 'data' | 'chave'> & {
    /** XML autorizado (`mdfeProc`) ou `MDFe` solo (nesse caso, informe `protMDFe`). */
    xml: string;
    protMDFe?: ProtMDFe;
    chave?: string;
    forceTransmitida?: boolean;
};
