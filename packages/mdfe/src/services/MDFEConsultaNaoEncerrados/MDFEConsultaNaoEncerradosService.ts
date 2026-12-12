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

import { Environment, XmlBuilder, Utility, ValidaCPFCNPJ, logger } from '@nfewizard/shared';
import { AxiosInstance } from 'axios';
import { SaveFilesImpl, GerarConsultaImpl, MDFEConsultaNaoEncerradosServiceImpl } from '@nfewizard/types/shared';
import { ConsultaNaoEncerradosMDFe } from '@nfewizard/types/mdfe';
import { MDFEBaseService, MDFE_VERSAO, MDFE_NAMESPACE } from '../util/MDFeBaseService.js';

const METHOD_NAME = 'MDFeConsultaNaoEncerrados';

/**
 * Consulta os MDF-e autorizados e ainda não encerrados do emitente (`MDFeConsNaoEnc`, método `mdfeConsNaoEnc`).
 * O acesso é permitido apenas pelo CNPJ ou CPF do emitente.
 */
export class MDFEConsultaNaoEncerradosService extends MDFEBaseService implements MDFEConsultaNaoEncerradosServiceImpl {
    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, METHOD_NAME, axios, saveFiles, gerarConsulta);
    }

    protected gerarXml(data: ConsultaNaoEncerradosMDFe): string {
        logger.info('Montando estrutura do XML em JSON', { context: 'MDFEConsultaNaoEncerradosService' });

        const { CNPJ, CPF } = data ?? ({} as ConsultaNaoEncerradosMDFe);
        if ((CNPJ && CPF) || (!CNPJ && !CPF)) {
            throw new Error('Informe o CNPJ ou o CPF do emitente (apenas um deles).');
        }

        const documento = String(CNPJ ?? CPF);
        const { documentoValido, tipoDoDocumento } = new ValidaCPFCNPJ().validarCpfCnpj(documento);
        if (!documentoValido || tipoDoDocumento !== (CNPJ ? 'CNPJ' : 'CPF')) {
            throw new Error(`${CNPJ ? 'CNPJ' : 'CPF'} do emitente inválido.`);
        }

        const xmlObject = {
            $: { versao: MDFE_VERSAO, xmlns: MDFE_NAMESPACE },
            tpAmb: this.environment.getConfig().nfe.ambiente,
            xServ: 'CONSULTAR NÃO ENCERRADOS',
            [CNPJ ? 'CNPJ' : 'CPF']: documento,
        };

        return this.xmlBuilder.gerarXml(xmlObject, 'consMDFeNaoEnc', this.metodo);
    }
}

export default MDFEConsultaNaoEncerradosService;
