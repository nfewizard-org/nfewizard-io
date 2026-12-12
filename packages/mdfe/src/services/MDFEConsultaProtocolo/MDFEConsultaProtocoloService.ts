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

import { Environment, XmlBuilder, Utility, logger } from '@nfewizard/shared';
import { AxiosInstance } from 'axios';
import { SaveFilesImpl, GerarConsultaImpl, MDFEConsultaProtocoloServiceImpl } from '@nfewizard/types/shared';
import { MDFEBaseService, MDFE_VERSAO, MDFE_NAMESPACE } from '../util/MDFeBaseService.js';
import { validarChaveMDFe } from '../util/MDFeChaveAcesso.js';

const METHOD_NAME = 'MDFeConsultaProtocolo';

/**
 * Consulta a situação atual do MDF-e pela chave de acesso (`MDFeConsulta`, método `mdfeConsultaMDF`).
 * Retorna o protocolo de autorização e os eventos vinculados. Válida por 180 dias da emissão.
 */
export class MDFEConsultaProtocoloService extends MDFEBaseService implements MDFEConsultaProtocoloServiceImpl {
    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, METHOD_NAME, axios, saveFiles, gerarConsulta);
    }

    protected gerarXml(chMDFe: string): string {
        logger.info('Montando estrutura do XML em JSON', { context: 'MDFEConsultaProtocoloService' });

        const motivo = validarChaveMDFe(chMDFe);
        if (motivo) {
            throw new Error(`Chave de acesso do MDF-e inválida: ${motivo}.`);
        }

        const xmlObject = {
            $: { versao: MDFE_VERSAO, xmlns: MDFE_NAMESPACE },
            tpAmb: this.environment.getConfig().nfe.ambiente,
            xServ: 'CONSULTAR',
            chMDFe,
        };

        return this.xmlBuilder.gerarXml(xmlObject, 'consSitMDFe', this.metodo);
    }
}

export default MDFEConsultaProtocoloService;
