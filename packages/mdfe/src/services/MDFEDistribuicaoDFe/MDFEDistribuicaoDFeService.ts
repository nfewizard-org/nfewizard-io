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

import { AxiosInstance, AxiosResponse } from 'axios';
import { Environment, Utility, XmlBuilder, ValidaCPFCNPJ, logger } from '@nfewizard/shared';
import { GenericObject, GerarConsultaImpl, SaveFilesImpl, MDFEDistribuicaoDFeServiceImpl } from '@nfewizard/types/shared';
import { ConsultaMDFe } from '@nfewizard/types/mdfe';
import { MDFEBaseService, MDFE_DISTRIBUICAO_VERSAO, MDFE_NAMESPACE } from '../util/MDFeBaseService.js';
import { DistribuicaoHandler } from './util/DistribuicaoHandler.js';

const METHOD_NAME = 'MDFeDistribuicaoDFe';

/**
 * Distribuição de DF-e de interesse do ator (`MDFeDistribuicaoDFe`, método `mdfeDistDFeInteresse`):
 * MDF-e, cancelamento, encerramento e inclusão de condutor em que o CNPJ/CPF consta como interessado.
 *
 * Aceita `distNSU` (a partir do último NSU) ou `consNSU` (um NSU específico, para fechar lacunas).
 * Se `ultNSU` = `maxNSU`, aguarde pelo menos 1 hora antes de nova consulta (cStat 678 = consumo indevido).
 */
export class MDFEDistribuicaoDFeService extends MDFEBaseService implements MDFEDistribuicaoDFeServiceImpl {
    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, METHOD_NAME, axios, saveFiles, gerarConsulta);
        this.versaoServico = MDFE_DISTRIBUICAO_VERSAO;
    }

    private nsu15(valor: string | number): string {
        const nsu = String(valor).trim();
        if (!/^\d{1,15}$/.test(nsu)) {
            throw new Error(`NSU inválido: "${valor}". Use até 15 dígitos.`);
        }
        return nsu.padStart(15, '0');
    }

    protected gerarXml(data: ConsultaMDFe): string {
        logger.info('Montando estrutura do XML em JSON', { context: 'MDFEDistribuicaoDFeService' });

        const { CNPJ, CPF } = data;
        if ((CNPJ && CPF) || (!CNPJ && !CPF)) {
            throw new Error('Informe o CNPJ ou o CPF do interessado (apenas um deles).');
        }
        const documento = String(CNPJ ?? CPF);
        const { documentoValido, tipoDoDocumento } = new ValidaCPFCNPJ().validarCpfCnpj(documento);
        if (!documentoValido || tipoDoDocumento !== (CNPJ ? 'CNPJ' : 'CPF')) {
            throw new Error(`${CNPJ ? 'CNPJ' : 'CPF'} do interessado inválido.`);
        }

        const distNSU = 'distNSU' in data ? data.distNSU : undefined;
        const consNSU = 'consNSU' in data ? data.consNSU : undefined;
        if ((distNSU && consNSU) || (!distNSU && !consNSU)) {
            throw new Error('Informe distNSU (ultNSU) ou consNSU (NSU), apenas um deles.');
        }

        const xmlObject = {
            $: { versao: MDFE_DISTRIBUICAO_VERSAO, xmlns: MDFE_NAMESPACE },
            tpAmb: this.environment.getConfig().nfe.ambiente,
            [CNPJ ? 'CNPJ' : 'CPF']: documento,
            ...(distNSU
                ? { distNSU: { ultNSU: this.nsu15(distNSU.ultNSU) } }
                : { consNSU: { NSU: this.nsu15(consNSU!.NSU) } }),
        };

        return this.xmlBuilder.gerarXml(xmlObject, 'distDFeInt', this.metodo);
    }

    async Exec(data: ConsultaMDFe) {
        let xmlConsulta = '';
        let xmlConsultaSoap = '';
        let responseInJson: GenericObject | undefined = undefined;
        let xmlRetorno: AxiosResponse<any, any> = {} as AxiosResponse<any, any>;
        const ContentType = this.setContentType();

        try {
            xmlConsulta = this.gerarXml(data);

            const { xmlFormated, agent, webServiceUrl, action } = await this.gerarConsulta.gerarConsulta(
                xmlConsulta,
                this.metodo,
                true,
                this.versaoServico,
                'MDFe',
                false,
                '',
                'mdfeDadosMsg'
            );
            xmlConsultaSoap = xmlFormated;

            xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);
            responseInJson = this.utility.verificaRejeicao(xmlRetorno.data, this.metodo);

            const retorno = (responseInJson as any)?.retDistDFeInt ?? responseInJson;
            if (String(retorno?.cStat) === '137') {
                return {
                    data: responseInJson as GenericObject,
                    xMotivo: retorno?.xMotivo as string,
                    filesList: [] as string[],
                    documentos: [] as Array<{ nsu: string; schema: string; tipo: 'proc' | 'event'; chMDFe: string; xml: string; json: GenericObject }>,
                };
            }

            const handler = new DistribuicaoHandler(this.environment, this.utility, this.metodo);
            const { files, documentos } = handler.deCompressDFeXML(xmlRetorno.data, this.metodo);
            const xMotivo = this.utility.findInObj(responseInJson, 'xMotivo');

            return { data: responseInJson as GenericObject, xMotivo, filesList: files, documentos };
        } catch (error: any) {
            logger.error(``, error, { context: 'MDFEDistribuicaoDFeService', method: this.metodo });
            throw error;
        } finally {
            this.utility.salvaConsulta(xmlConsulta, xmlConsultaSoap, this.metodo);
            this.utility.salvaRetorno(xmlRetorno.data, responseInJson, this.metodo);
        }
    }
}

export default MDFEDistribuicaoDFeService;
