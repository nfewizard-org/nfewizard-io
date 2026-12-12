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
import { SaveFilesImpl, GerarConsultaImpl, MDFEStatusServicoServiceImpl } from '@nfewizard/types/shared';
import { MDFEBaseService, MDFE_VERSAO, MDFE_NAMESPACE } from '../util/MDFeBaseService.js';

const METHOD_NAME = 'MDFeStatusServico';

/** Consulta o status do serviço do Ambiente Autorizador (`MDFeStatusServico`, método `mdfeStatusServicoMDF`). */
export class MDFEStatusServicoService extends MDFEBaseService implements MDFEStatusServicoServiceImpl {
    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, METHOD_NAME, axios, saveFiles, gerarConsulta);
    }

    protected gerarXml(): string {
        logger.info('Montando estrutura do XML em JSON', { context: 'MDFEStatusServicoService' });

        const xmlObject = {
            $: { versao: MDFE_VERSAO, xmlns: MDFE_NAMESPACE },
            tpAmb: this.environment.getConfig().nfe.ambiente,
            xServ: 'STATUS',
        };

        return this.xmlBuilder.gerarXml(xmlObject, 'consStatServMDFe', this.metodo);
    }
}

export default MDFEStatusServicoService;
