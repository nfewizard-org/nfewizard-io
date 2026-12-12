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

import { AxiosResponse } from 'axios';
import { BaseNFE, logger } from '@nfewizard/shared';
import { GenericObject } from '@nfewizard/types/shared';

/** Versão vigente do leiaute/serviços do MDF-e (MOC 3.00b). */
export const MDFE_VERSAO = '3.00';
/** Versão do leiaute do serviço de distribuição de DF-e do MDF-e (NT 2015.002). */
export const MDFE_DISTRIBUICAO_VERSAO = '1.00';
export const MDFE_NAMESPACE = 'http://www.portalfiscal.inf.br/mdfe';

/**
 * Base comum aos serviços síncronos do MDF-e (Status, Consulta, Não Encerrados, Evento, Distribuição):
 * corpo SOAP 1.2 embrulhado em `mdfeDadosMsg`, XML sem compactação, URL do Ambiente Nacional (SVRS).
 *
 * A Autorização (`MDFEAutorizacaoService`) não usa esta base porque compacta a mensagem em GZip/Base64.
 */
abstract class MDFEBaseService extends BaseNFE {
    /** Versão enviada ao resolver URL e schema do serviço. */
    protected versaoServico: string = MDFE_VERSAO;

    /**
     * O MOC 3.00b exige SOAP 1.2 (Document/Literal) em todos os serviços; todas as UFs são
     * atendidas pelo ambiente da SVRS (ASMX), que só aceita `application/soap+xml` nesse caso.
     */
    protected setContentType(): 'application/soap+xml' {
        return 'application/soap+xml';
    }

    protected getModelo(_data?: any): string {
        return 'MDFe';
    }

    async Exec(data?: any): Promise<any> {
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
                this.getModelo(data),
                false,
                '',
                'mdfeDadosMsg'
            );

            xmlConsultaSoap = xmlFormated;

            xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);

            responseInJson = this.utility.verificaRejeicao(xmlRetorno.data, this.metodo);

            return responseInJson;
        } catch (error: any) {
            logger.error(``, error, { context: this.constructor.name, method: this.metodo });
            throw error;
        } finally {
            this.utility.salvaConsulta(xmlConsulta, xmlConsultaSoap, this.metodo);
            this.utility.salvaRetorno(xmlRetorno.data, responseInJson, this.metodo);
        }
    }
}

export { MDFEBaseService };
