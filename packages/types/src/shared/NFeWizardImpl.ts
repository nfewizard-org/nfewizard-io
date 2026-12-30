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

import { GenericObject } from './Utils.js';
import { NFeWizardProps } from './NFeWizardProps.js';
import {
    Cancelamento,
    CartaDeCorrecao,
    CienciaDaOperacao,
    ConfirmacaoDaOperacao,
    ConsultaCadastroData,
    ConsultaCadastroResponse,
    ConsultaNFe,
    DesconhecimentoDaOperacao,
    DFePorChaveNFe,
    DFePorNSU,
    DFePorUltimoNSU,
    EPEC,
    EventoNFe,
    InutilizacaoData,
    LayoutNFe,
    NFe,
    NFeGerarXmlResponse,
    OperacaoNaoRealizada,
    ProtNFe,
    EmailParams,
    VinculacaoPagamento,
    AtualizacaoDataPrevisaoEntrega,
    CancelamentoEvento,
    ApropriacaoCreditoCBSDevolucao,
    AceiteCreditoNotaDebito,
    ApresentacaoDesembaracoAreaIncentivada,
    ConclusaoDesembaracoAreaIncentivada
} from '../nfe/index.js';

/**
 * Nomes de métodos/operações fiscais aceitos por `NFE_SchemaValidate`.
 * Sincronizado com as chaves mapeadas em `@nfewizard/shared` (`SchemaValidateMethod`).
 */
export type SchemaValidateMethod =
    | 'NFEStatusServico'
    | 'NFEConsultaProtocolo'
    | 'RecepcaoEvento'
    | 'NFeDistribuicaoDFe'
    | 'NFEAutorizacao'
    | 'NFeAutorizacao'
    | 'NFEInutilizacao'
    | 'NFERetAutorizacao'
    | 'NfeConsultaCadastro'
    | 'CTeDistribuicaoDFe'
    | 'NFSe_Autorizacao'
    | 'NFSe_Consulta'
    | 'NFSe_Distribuicao'
    | 'NFSe_Eventos'
    | 'NFSe_ParametrosMunicipais';

/** Erro individual de validação de schema. */
export interface SchemaValidationIssue {
    raw: string;
    humanized: string;
    element?: string;
    attribute?: string;
    expected?: string[];
    line?: number;
    column?: number;
}

/** Resultado da validação de schema retornado por `NFE_SchemaValidate` / `NFSe_SchemaValidate`. */
export interface SchemaValidationResult {
    success: boolean;
    message: string;
    errors: SchemaValidationIssue[];
    report: string;
    tableRows: Array<{ '#': number; Linha: number | ''; Elemento: string; Mensagem: string }>;
    metodo: SchemaValidateMethod;
    schema: string;
}

export interface NFeWizardImpl {
    NFE_LoadEnvironment({ config }: { config: NFeWizardProps }): Promise<void>;
    NFE_ConsultaStatusServico(): Promise<any>;
    NFE_ConsultaProtocolo(chave: string): Promise<any>;
    NFE_ConsultaCadastro(data: ConsultaCadastroData): Promise<ConsultaCadastroResponse>;
    NFE_RecepcaoEvento(evento: EventoNFe): Promise<GenericObject[]>;
    NFE_EventoPrevioDeEmissaoEmContingencia(evento: EPEC): Promise<GenericObject[]>;
    NFE_Cancelamento(evento: Cancelamento): Promise<GenericObject[]>;
    NFE_CienciaDaOperacao(evento: CienciaDaOperacao): Promise<GenericObject[]>;
    NFE_ConfirmacaoDaOperacao(evento: ConfirmacaoDaOperacao): Promise<GenericObject[]>;
    NFE_OperacaoNaoRealizada(evento: OperacaoNaoRealizada): Promise<GenericObject[]>;
    NFE_CartaDeCorrecao(evento: CartaDeCorrecao): Promise<GenericObject[]>;
    NFE_DesconhecimentoDaOperacao(evento: DesconhecimentoDaOperacao): Promise<GenericObject[]>;
    NFE_VinculacaoPagamento(evento: VinculacaoPagamento): Promise<GenericObject[]>;
    NFE_AtualizacaoDataPrevisaoEntrega(evento: AtualizacaoDataPrevisaoEntrega): Promise<GenericObject[]>;
    NFE_CancelamentoEvento(evento: CancelamentoEvento): Promise<GenericObject[]>;
    NFE_ApropriacaoCreditoCBSDevolucao(evento: ApropriacaoCreditoCBSDevolucao): Promise<GenericObject[]>;
    NFE_AceiteCreditoNotaDebito(evento: AceiteCreditoNotaDebito): Promise<GenericObject[]>;
    NFE_ApresentacaoDesembaracoAreaIncentivada(evento: ApresentacaoDesembaracoAreaIncentivada): Promise<GenericObject[]>;
    NFE_ConclusaoDesembaracoAreaIncentivada(evento: ConclusaoDesembaracoAreaIncentivada): Promise<GenericObject[]>;
    NFE_DistribuicaoDFe(data: ConsultaNFe): Promise<GenericObject>;
    NFE_DistribuicaoDFePorUltNSU(data: DFePorUltimoNSU): Promise<GenericObject>;
    NFE_DistribuicaoDFePorNSU(data: DFePorNSU): Promise<GenericObject>;
    NFE_DistribuicaoDFePorChave(data: DFePorChaveNFe): Promise<GenericObject>;
    NFE_Autorizacao(data: NFe | string): Promise<{ NFe: LayoutNFe, protNFe: ProtNFe, xmlAssinado?: string }[]>;
    NFE_TransmitirContingencia(data: NFe | string): Promise<{ NFe: LayoutNFe, protNFe: ProtNFe, xmlAssinado?: string }[]>;
    NFE_GerarXml(data: NFe | string): Promise<NFeGerarXmlResponse>;
    NFE_Inutilizacao(data: InutilizacaoData): Promise<any>;
    NFE_EnviaEmail(mailParams: EmailParams): any;
    NFE_SchemaValidate(xml: string, metodo: SchemaValidateMethod, validator?: 'validateSchemaJsBased' | 'validateSchemaJavaBased'): Promise<SchemaValidationResult>;
}
