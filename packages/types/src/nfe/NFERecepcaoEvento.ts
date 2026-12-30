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

export type TipoEvento = EventoCienciaDaOperacao | EventoCartaDeCorrecao | EventoCancelamento | EventoConfirmacaoDaOperacao | EventoEPEC | EventoOperacaoNaoRealizada | EventoDesconhecimentoDaOperacao | EventoVinculacaoPagamento | EventoAtualizacaoDataPrevisaoEntrega | EventoCancelamentoEvento | EventoApropriacaoCreditoCBSDevolucao | EventoAceiteCreditoNotaDebito | EventoApresentacaoDesembaracoAreaIncentivada | EventoConclusaoDesembaracoAreaIncentivada

export interface EventoNFe {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {TipoEvento} evento - Máximo de 20 eventos por lote
     */
    evento: TipoEvento[]
}

/**
 * Ciência da Operação
 */
interface EventoCienciaDaOperacao {
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 210210 Ciência da Operação
     */
    tpEvento: '210210';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - Informar a descrição do evento:
         * Confirmacao da Operacao
         * Ciencia da Operacao
         * Desconhecimento da Operacao
         * Operacao nao Realizada
         */
        descEvento: string;
    };
}

export interface CienciaDaOperacao {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoCienciaDaOperacao} evento - Máximo de 20 eventos por lote
     */
    evento: EventoCienciaDaOperacao[]
}

/**
 * Carta de Correção
 */
interface EventoCartaDeCorrecao {
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 110110 Carta de Correção
     */
    tpEvento: '110110';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - “Carta de Correção” ou “Carta de Correcao”
         */
        descEvento: string;
        /**
         * @param {string} xCorrecao - Correção a ser considerada, texto livre. A correção mais recente substitui as anteriores.
         */
        xCorrecao: string;
        /**
         * @param {string} xCondUso - Condições de uso da Carta de Correção, informar a literal : “A Carta de Correção é disciplinada pelo § 1º-A do art. 7º do Convênio S/N, de 15 de dezembro de 1970 e pode ser utilizada para regularização de erro ocorrido na emissão de documento fiscal, desde que o erro não esteja relacionado com: I - as variáveis que determinam o valor do imposto tais como: base de cálculo, alíquota, diferença de preço, quantidade, valor da operação ou da prestação; II - a correção de dados cadastrais que implique mudança do remetente ou do destinatário; III - a data de emissão ou de saída.” (texto com acentuação)
         * ou
         * “A Carta de Correcao e disciplinada pelo paragrafo 1o-A do art. 7o do Convenio S/N, de 15 de dezembro de 1970 e pode ser utilizada para regularizacao de erro ocorrido na emissao de documento fiscal, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da operacao ou da prestacao; II - a correcao de dados cadastrais que implique mudanca do remetente ou do destinatario; III - a data de emissao ou de saida.” (texto sem acentuação)
         */
        xCondUso: string;
    };
}

export interface CartaDeCorrecao {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoCartaDeCorrecao} evento - Máximo de 20 eventos por lote
     */
    evento: EventoCartaDeCorrecao[]
}

/**
 * Cancelamento
 */
interface EventoCancelamento {
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 110111 Cancelamento - 110112 Cancelamento por substituição
     */
    tpEvento: '110111' | '“110112';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - Informar a descrição do evento: Cancelamento ou Cancelamento por substituição
         */
        descEvento: string;
        /**
         * @param {number} cOrgaoAutor - Código do Órgão Autor do Evento. Informar o Código da UF para este Evento.
         * Nota: Campo exclusivo do Evento “110112 – Cancelamento por substituição”.
         */
        cOrgaoAutor?: number;
        /**
         * @param {number} tpAutor - Informar 1=Empresa Emitente.
         * Valores: 1=Empresa Emitente, 2=Empresa destinatária; 3=Empresa; 5=Fisco; 6=RFB; 9=Outros Órgãos;
         * Nota: Campo exclusivo do Evento “110112 – Cancelamento por substituição”.
         */
        tpAutor?: number;
        /**
         * @param {string} verAplic - Versão do aplicativo do Autor do Evento.
         * Nota: Campo exclusivo do Evento “110112 – Cancelamento por substituição”.
         */
        verAplic?: string;
        /**
         * @param {string} nProt - Informar o número do Protocolo de Autorização da NFe a ser Cancelada.
         */
        nProt: string;
        /**
         * @param {string} xJust - Informar a justificativa do cancelamento
         */
        xJust: string;
        /**
         * @param {string} chNFeRef - Informa a chave de acesso da NF-e substituta da NF-e a ser cancelada.
         * Nota: Campo exclusivo do Evento “110112 – Cancelamento por substituição”.
         */
        chNFeRef?: string;
    };
}
export interface Cancelamento {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoCancelamento} evento - Máximo de 20 eventos por lote
     */
    evento: EventoCancelamento[]
}

/**
 * Confirmação da Operação
 */
interface EventoConfirmacaoDaOperacao {
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 210200 Confirmação da Operação
     */
    tpEvento: '210200';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - Informar a descrição do evento: Confirmacao da Operacao
         */
        descEvento: string;
    };
}
export interface ConfirmacaoDaOperacao {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoConfirmacaoDaOperacao} evento - Máximo de 20 eventos por lote
     */
    evento: EventoConfirmacaoDaOperacao[]
}

/**
 * EPEC
 */
interface EventoEPEC {
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 110140 EPEC
     */
    tpEvento: '110140';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - “EPEC”
         */
        descEvento: string;
        /**
         * @param {number} cOrgaoAutor - Código do Órgão do Autor do Evento.Nota: Informar o código da UF do Emitente para este evento.
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - Informar "1=Empresa Emitente/Pessoa Física" para este evento.(NT 2018.004)
         * Nota: 1=Empresa Emitente; 2=Empresa Destinatária; 3=Empresa; 5=Fisco; 6=RFB; 9=Outros Órgãos.
         */
        tpAutor: number;
        /**
         * @param {string} verAplic - Versão do aplicativo do Autor do Evento.
         */
        verAplic: string;
        /**
         * @param {string} dhEmi - Data e hora no formato UTC (Universal Coordinated Time): "AAAA-MM-DDThh:mm:ss TZD"
         */
        dhEmi: string;
        /**
         * @param {number} tpNF - 0- Entrada
         * 1- Saída
         */
        tpNF: number;
        /**
         * @param {string} IE - IE do Emitente
         */
        IE: string;
        /**
         * @param {any} dest
         */
        dest: {
            /**
             * @param {string} UF - Sigla da UF do destinatário.
             * Informar “EX” no caso de operação com o exterior.
             */
            UF: string;
            /**
             * @param {string} CNPJ - Informar o CNPJ do destinatário, preenchendo os zeros não significativos. No caso de operação com exterior, ou para comprador estrangeiro, informar a tag “idEstrangeiro”, com o número do passaporte, ou outro documento legal (campo aceita valor Nulo no caso de operação com exterior).
             */
            CNPJ?: string;
            /**
             * @param {string} CPF - Informar o CPF do destinatário, preenchendo os zeros não significativos. No caso de operação com exterior, ou para comprador estrangeiro, informar a tag “idEstrangeiro”, com o número do passaporte, ou outro documento legal (campo aceita valor Nulo no caso de operação com exterior).
             */
            CPF?: string;
            /**
             * @param {string} idEstrangeiro -  No caso de operação com exterior, ou para comprador estrangeiro, informar a tag “idEstrangeiro”, com o número do passaporte, ou outro documento legal (campo aceita valor Nulo no caso de operação com exterior).
             */
            idEstrangeiro?: string;
            /**
             * @param {string} IE - Informar a IE do destinatário somente quando o contribuinte destinatário possuir uma inscrição estadual. Omitir a tag no caso de destinatário “ISENTO”, ou destinatário não possuir IE.
             */
            IE?: string;
            /**
             * @param {string} vNF - Valor total da NF-e
             */
            vNF: string;
            /**
             * @param {string} vICMS - Valor total do ICMS
             */
            vICMS: string;
            /**
             * @param {string} vST - Valor total do ICMS Substituição Tributária
             */
            vST: string;
        };
    };
}
export interface EPEC {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoEPEC} evento - Máximo de 20 eventos por lote
     */
    evento: EventoEPEC[]
}

/**
 * Confirmação da Operação
 */
interface EventoOperacaoNaoRealizada {
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 210240 Operacao nao Realizada
     */
    tpEvento: '210240';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - Informar a descrição do evento: Operacao nao Realizada
         */
        descEvento: string;
        /**
         * @param {string} xJust - Informar a justificativa porque a operação não foi realizada, este campo deve ser informado somente no evento de Operação não Realizada.
         */
        xJust: string;
    };
}
export interface OperacaoNaoRealizada {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoOperacaoNaoRealizada} evento - Máximo de 20 eventos por lote
     */
    evento: EventoOperacaoNaoRealizada[]
}

/**
 * Desconhecimento da Operação
 */
interface EventoDesconhecimentoDaOperacao {
    /**
     * @param {number} cOrgao - Código do órgão de recepção do Evento, conforme Tabela do IBGE ou: 91=Ambiente NacionalInformar o código da UF para este evento.
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 210220 Desconhecimento da Operacao
     */
    tpEvento: '210220';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento. Informar o valor “1” para este evento.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento.
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento. Inserir neste local o XML específico do tipo de evento (ex: cancelamento, carta correção, registro de passagem).
     */
    detEvento: {
        /**
         * @param {string} descEvento - Informar a descrição do evento: Desconhecimento da Operacao
         */
        descEvento: string;
    };
}

export interface DesconhecimentoDaOperacao {
    /**
     * @param {number} idLote - dentificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento a ser cancelado (informar apenas para cancelamento/epec)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoDesconhecimentoDaOperacao} evento - Máximo de 20 eventos por lote
     */
    evento: EventoDesconhecimentoDaOperacao[]
}

/**
 * Pagamento informado no evento Vinculação Pagamento (110300) - NT 2026.006.
 * idTransacao é atributo de gPgto no XML: informe-o como campo comum que a lib o grava como atributo.
 * Diferente do grupo gPgtoVinc da nota, o evento não tem nPag.
 */
export interface PagamentoVinculadoNFe {
    /**
     * @param {string} idTransacao - Identificador da transação financeira, conforme a transação de pagamento (2 a 35 caracteres)
     */
    idTransacao: string;
    /**
     * @param {string} tpMeioPgto - Código do meio de pagamento, com 2 dígitos (Informe Técnico 2026.001 dos DF-e):
     * 15=Boleto; 17=Pix QRCode; 18=TED; 20=Pix chave ou QRCode estático; 23=Pix automático; 24=TEF/booktransfer.
     * Código fora da tabela gera a rejeição 1273.
     */
    tpMeioPgto: string;
    /**
     * @param {string} CNPJReceb - CNPJ completo do recebedor do pagamento (fornecedor, plataforma ou outra entidade que receba o pagamento do adquirente)
     * CNPJ inválido gera a rejeição 1274.
     */
    CNPJReceb: string;
    /**
     * @param {string} CNPJBasePSP - CNPJ base (8 posições) da instituição financeira ou de pagamento usada pelo recebedor
     */
    CNPJBasePSP: string;
}

/**
 * Vinculação Pagamento (110300) - NT 2026.006
 * Vincula a uma NF-e/NFC-e já autorizada uma transação de pagamento sujeita ao split payment.
 * Cada evento leva um único gPgto: para vincular outra transação, envie outro evento com o próximo nSeqEvento.
 */
interface EventoVinculacaoPagamento {
    /**
     * @param {number} cOrgao - Código da UF do emitente. O evento é enviado à SEFAZ autorizadora.
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do emitente (autor do evento)
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do emitente (autor do evento)
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 110300 Vinculação Pagamento
     */
    tpEvento: '110300';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento: 1 na primeira vinculação e o próximo número a cada nova transação.
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e110300_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - "Vinculação Pagamento" ou "Vinculacao Pagamento"
         */
        descEvento: 'Vinculação Pagamento' | 'Vinculacao Pagamento';
        /**
         * @param {number} cOrgaoAutor - Código da UF do emitente
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - Informar 1=Empresa Emitente. Outro valor gera a rejeição 466.
         */
        tpAutor: 1;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento
         */
        verAplic: string;
        /**
         * @param {string} nProt - Número do protocolo de autorização da NF-e/NFC-e
         */
        nProt: string;
        /**
         * @param {PagamentoVinculadoNFe} gPgto - Dados da transação de pagamento vinculada
         */
        gPgto: PagamentoVinculadoNFe;
    };
}

export interface VinculacaoPagamento {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento (NFE_VinculacaoPagamento usa 55 quando omitido; NFCE_VinculacaoPagamento sempre usa 65)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoVinculacaoPagamento} evento - Máximo de 20 eventos por lote
     */
    evento: EventoVinculacaoPagamento[]
}

/**
 * Atualização da Data de Previsão de Entrega (112150) - NT 2025.002-RTC (item 8.18)
 * Permite ao emitente da NF-e modelo 55 atualizar a data de previsão de entrega ou disponibilização do bem
 * (ide/dPrevEntrega, B10a), removendo o débito do mês em que ela foi prevista inicialmente.
 * Autorizado exclusivamente na SVRS: a lib envia ao Registro de Eventos da SVRS (homologação e produção).
 * Se o fornecimento não será realizado, o evento correto é outro (112140), não este.
 */
interface EventoAtualizacaoDataPrevisaoEntrega {
    /**
     * @param {number} cOrgao - Código da UF do emitente
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do emitente (autor do evento)
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do emitente (autor do evento)
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e (modelo 55) cuja data de previsão de entrega será atualizada
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 112150 Atualização da Data de Previsão de Entrega
     */
    tpEvento: '112150';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e112150_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - "Atualização da Data de Previsão de Entrega"
         */
        descEvento: 'Atualização da Data de Previsão de Entrega';
        /**
         * @param {number} cOrgaoAutor - Código da UF do emitente
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - Informar 1=Empresa Emitente
         */
        tpAutor: 1;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento (1 a 20 caracteres)
         */
        verAplic: string;
        /**
         * @param {string} dPrevEntrega - Nova data da previsão de entrega ou disponibilização do bem, no formato AAAA-MM-DD
         */
        dPrevEntrega: string;
    };
}

export interface AtualizacaoDataPrevisaoEntrega {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {EventoAtualizacaoDataPrevisaoEntrega} evento - Máximo de 20 eventos por lote
     */
    evento: EventoAtualizacaoDataPrevisaoEntrega[]
}

/**
 * Cancelamento de Evento (110001) - NT 2025.002 (RTC)
 * Evento genérico que cancela um evento autorizado, como a Vinculação Pagamento (110300).
 * O autor tem de ser o mesmo do evento cancelado.
 */
interface EventoCancelamentoEvento {
    /**
     * @param {number} cOrgao - Código da UF do autor do evento
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento (o mesmo do evento cancelado; se divergir, rejeição 1113)
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento (o mesmo do evento cancelado; se divergir, rejeição 1113)
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e do evento a ser cancelado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC – Universal Coordinated Time)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 110001 Cancelamento de Evento
     */
    tpEvento: '110001';
    /**
     * @param {number} nSeqEvento - Informar o nSeqEvento do evento a ser cancelado
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e110001_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - "Cancelamento de Evento"
         */
        descEvento: 'Cancelamento de Evento';
        /**
         * @param {number} cOrgaoAutor - Código da UF do autor, o mesmo do evento cancelado (se divergir, rejeição 1178)
         */
        cOrgaoAutor: number;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento
         */
        verAplic: string;
        /**
         * @param {string} tpEventoAut - Código do evento autorizado a ser cancelado, como "110300"
         */
        tpEventoAut: string;
        /**
         * @param {string} nProtEvento - Número do protocolo de autorização do evento a ser cancelado
         */
        nProtEvento: string;
    };
}

export interface CancelamentoEvento {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. Número sequencial único para identificação do Lote, de uso exclusivo do autor do evento. O Web Service não faz qualquer uso deste identificador.
     */
    idLote: number;
    /**
     * @param {'55' | '65'} modelo - Modelo do documento (NFE_CancelamentoEvento usa 55 quando omitido; NFCE_CancelamentoEvento sempre usa 65)
     */
    modelo?: '55' | '65';
    /**
     * @param {EventoCancelamentoEvento} evento - Máximo de 20 eventos por lote
     */
    evento: EventoCancelamentoEvento[]
}

/**
 * Crédito de CBS por item no evento 211122 (NT 2026.011, onda 1).
 * nItem é atributo de gCreditoCBS no XML: informe-o como campo comum que a lib o grava como atributo.
 */
export interface CreditoCBSDevolucaoNFe {
    /**
     * @param {number} nItem - Corresponde ao atributo "nItem" do elemento "det" da NF-e (1 a 990, sem repetir)
     */
    nItem: number;
    /**
     * @param {string} vCredCBS - Valor do crédito de CBS a apropriar, correspondente ao PIS/COFINS que incidiu sobre o item devolvido (13v2)
     */
    vCredCBS: string;
}

/**
 * Solicitação de Apropriação de Crédito de CBS relativo a bens recebidos em devolução (211122)
 * - NT 2026.011 v1.01, onda 1 (produção 18/01/2027). Pela regra 2P21-70 (v1.01), a NF-e/NFC-e
 * referenciada na devolução/recusa deve ser anterior a março/2027 (ano-mês >= 2027-03 rejeita,
 * rejeição 1361); o descEvento literal da NT mantém "vendas anteriores a janeiro/2027". NF-e
 * modelo 55 (na NFC-e, rejeição 491), Ambiente Nacional (cOrgao 91). Autor: emitente (tpNF=0)
 * ou destinatário (tpNF=1). Não incremental, cancelável (110001, também no AN; regra P23-10
 * v1.01) e só pode haver um ativo por NF-e (rejeição 825).
 */
interface EventoApropriacaoCreditoCBSDevolucao {
    /**
     * @param {number} cOrgao - Código da UF do autor do evento (a lib envia ao Ambiente Nacional, órgão 91)
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e de devolução/recusa à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 211122 Solicitação de Apropriação de Crédito de CBS (devolução de venda anterior a março/2027, regra 2P21-70 v1.01)
     */
    tpEvento: '211122';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e211122_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - Literal da NT 2026.011
         */
        descEvento: 'Solicitação de Apropriação de Crédito de CBS relativo a bens recebidos em devolução de vendas anteriores a janeiro/2027';
        /**
         * @param {number} cOrgaoAutor - Código da UF do autor do evento
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - 1=Empresa Emitente (tpNF=0) ou 2=Empresa destinatária (tpNF=1); incompatível com o tpNF gera a rejeição 1347
         */
        tpAutor: 1 | 2;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento (1 a 20 caracteres)
         */
        verAplic: string;
        /**
         * @param {CreditoCBSDevolucaoNFe[]} gCreditoCBS - Crédito de CBS por item (1 a 990 ocorrências)
         */
        gCreditoCBS: CreditoCBSDevolucaoNFe[];
    };
}

export interface ApropriacaoCreditoCBSDevolucao {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. A NT 2026.011 orienta enviar 1 evento RTC por requisição.
     */
    idLote: number;
    /**
     * @param {EventoApropriacaoCreditoCBSDevolucao[]} evento - Eventos 211122 (modelo 55)
     */
    evento: EventoApropriacaoCreditoCBSDevolucao[]
}

/**
 * Aceite de crédito na apuração por emissão de nota de débito (211134) - NT 2026.011 v1.01,
 * onda 1 (produção 18/01/2027). NF-e modelo 55, autor destinatário (o fornecedor que recebe
 * o crédito lançado pela nota de débito do adquirente, exigido no tipo "09-Retorno por recusa
 * parcial"). Autorizado na SVRS: a lib roteia sozinha. Substitutivo, não passível de cancelamento.
 */
interface EventoAceiteCreditoNotaDebito {
    /**
     * @param {number} cOrgao - Código da UF do autor do evento
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do destinatário (autor do evento)
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do destinatário (autor do evento)
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e de débito à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 211134 Aceite de crédito na apuração por emissão de nota de débito
     */
    tpEvento: '211134';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e211134_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - "Aceite de crédito na apuração por emissão de nota de débito"
         */
        descEvento: 'Aceite de crédito na apuração por emissão de nota de débito';
        /**
         * @param {number} cOrgaoAutor - Código da UF do autor do evento
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - Informar 2=Empresa destinatária
         */
        tpAutor: 2;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento (1 a 20 caracteres)
         */
        verAplic: string;
        /**
         * @param {number} indAceitacao - 0=Não aceite; 1=Aceite dos valores da nota de débito
         */
        indAceitacao: 0 | 1;
    };
}

export interface AceiteCreditoNotaDebito {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. A NT 2026.011 orienta enviar 1 evento RTC por requisição.
     */
    idLote: number;
    /**
     * @param {EventoAceiteCreditoNotaDebito[]} evento - Eventos 211134 (modelo 55)
     */
    evento: EventoAceiteCreditoNotaDebito[]
}

/**
 * Apresentação para Desembaraço Fiscal em área incentivada (412150) - NT 2026.011 v1.01,
 * onda 1 (produção 18/01/2027). NF-e modelo 55, autor Fisco (tpAutor=5), gerado somente
 * pelas UF AC, AM, AP, RO e RR (UF de destino da nota), com certificado autorizado para o
 * cOrgaoAutor (rejeições 1366/1367). Autorizado na SVRS: a lib roteia sozinha. Passível de
 * cancelamento, mas só pode existir um evento deste tipo por NF-e, cancelado ou não (825).
 */
interface EventoApresentacaoDesembaracoAreaIncentivada {
    /**
     * @param {number} cOrgao - Código da UF do Fisco autor do evento (12-AC, 13-AM, 16-AP, 11-RO ou 14-RR)
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do Fisco autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 412150 Apresentação para Desembaraço Fiscal em área incentivada
     */
    tpEvento: '412150';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e412150_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - "Apresentação para Desembaraço Fiscal em área incentivada"
         */
        descEvento: 'Apresentação para Desembaraço Fiscal em área incentivada';
        /**
         * @param {number} cOrgaoAutor - Código da UF do Fisco autor (12, 13, 16, 11 ou 14)
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - Informar 5=Fisco
         */
        tpAutor: 5;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento (1 a 20 caracteres)
         */
        verAplic: string;
        /**
         * @param {string} xObs - Observações (1 a 255 caracteres), opcional
         */
        xObs?: string;
    };
}

export interface ApresentacaoDesembaracoAreaIncentivada {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. A NT 2026.011 orienta enviar 1 evento RTC por requisição.
     */
    idLote: number;
    /**
     * @param {EventoApresentacaoDesembaracoAreaIncentivada[]} evento - Eventos 412150 (modelo 55, autor Fisco)
     */
    evento: EventoApresentacaoDesembaracoAreaIncentivada[]
}

/**
 * Conclusão do Desembaraço Fiscal em área incentivada (412154) - NT 2026.011 v1.01,
 * onda 1 (produção 18/01/2027). NF-e modelo 55, autor Fisco (tpAutor=5), gerado somente
 * pelas UF AC, AM, AP, RO e RR, com certificado autorizado para o cOrgaoAutor (rejeições
 * 1366/1367). Autorizado na SVRS: a lib roteia sozinha. Passível de cancelamento, mas só
 * pode existir um evento deste tipo por NF-e, cancelado ou não (rejeição 825).
 */
interface EventoConclusaoDesembaracoAreaIncentivada {
    /**
     * @param {number} cOrgao - Código da UF do Fisco autor do evento (12-AC, 13-AM, 16-AP, 11-RO ou 14-RR)
     */
    cOrgao: number;
    /**
     * @param {number} tpAmb - Identificação do Ambiente: 1- Produção; 2- Homologação;
     */
    tpAmb: number;
    /**
     * @param {string} CNPJ - CNPJ do Fisco autor do evento
     */
    CNPJ?: string;
    /**
     * @param {string} CPF - CPF do autor do evento
     */
    CPF?: string;
    /**
     * @param {string} chNFe - Chave de Acesso da NF-e à qual o evento será vinculado
     */
    chNFe: string;
    /**
     * @param {string} dhEvento - Data e hora do evento no formato AAAA-MM-DD-Thh:mm:ssTZD (UTC)
     */
    dhEvento: string;
    /**
     * @param {string} tpEvento - 412154 Conclusão do Desembaraço Fiscal em área incentivada
     */
    tpEvento: '412154';
    /**
     * @param {number} nSeqEvento - Sequencial do evento para o mesmo tipo de evento
     */
    nSeqEvento: number;
    /**
     * @param {string} verEvento - Versão do grupo de detalhe do evento ("1.00").
     */
    verEvento: string;
    /**
     * @param {any} detEvento - Detalhes do evento (schema e412154_v1.00.xsd).
     */
    detEvento: {
        /**
         * @param {string} descEvento - "Conclusão do Desembaraço Fiscal em área incentivada"
         */
        descEvento: 'Conclusão do Desembaraço Fiscal em área incentivada';
        /**
         * @param {number} cOrgaoAutor - Código da UF do Fisco autor (12, 13, 16, 11 ou 14)
         */
        cOrgaoAutor: number;
        /**
         * @param {number} tpAutor - Informar 5=Fisco
         */
        tpAutor: 5;
        /**
         * @param {string} verAplic - Versão do aplicativo do autor do evento (1 a 20 caracteres)
         */
        verAplic: string;
        /**
         * @param {string} xObs - Observações (1 a 255 caracteres), opcional
         */
        xObs?: string;
    };
}

export interface ConclusaoDesembaracoAreaIncentivada {
    /**
     * @param {number} idLote - Identificador de controle do Lote de envio do Evento. A NT 2026.011 orienta enviar 1 evento RTC por requisição.
     */
    idLote: number;
    /**
     * @param {EventoConclusaoDesembaracoAreaIncentivada[]} evento - Eventos 412154 (modelo 55, autor Fisco)
     */
    evento: EventoConclusaoDesembaracoAreaIncentivada[]
}
