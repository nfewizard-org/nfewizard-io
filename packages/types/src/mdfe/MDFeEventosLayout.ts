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

// ARQUIVO GERADO a partir dos schemas oficiais PL_MDFe 3.00b (NT 2025.001 v1.05). Não edite manualmente.

import type { MDFeCodUF } from './MDFeLayout.js';

/** Schema XML de validação do evento do cancelamento 110111 */
export interface MDFeEvCancelamento {
    /** Descrição do Evento - “Cancelamento” */
    descEvento: 'Cancelamento';
    /** Número do Protocolo de Status do MDF-e. 1 posição tipo de autorizador (9 -SEFAZ Nacional ); 2 posições ano; 10 seqüencial no ano. */
    nProt: string | number;
    /** Justificativa do Cancelamento */
    xJust: string;
}

/** Schema XML de validação do evento do encerramento 110112 */
export interface MDFeEvEncerramento {
    /** Descrição do Evento - “Encerramento” */
    descEvento: 'Encerramento';
    /** Número do Protocolo de Status do MDF-e. 1 posição tipo de autorizador (9 - SEFAZ Nacional ); 2 posições ano; 10 seqüencial no ano. */
    nProt: string | number;
    /** Data que o Manifesto foi encerrado */
    dtEnc: string;
    /** UF de encerramento do Manifesto */
    cUF: MDFeCodUF | '99' | 99;
    /** Código do Município de Encerramento do manifesto */
    cMun: string | number;
    /** Indicador que deve ser informado quando o encerramento for registrado pelo transportador terceiro — Informar valor 1 quando o MDFe for encerrado pelo transportador terceiro, este sendo diferente do emitente do MDFe */
    indEncPorTerceiro?: '1' | 1;
}

/** Schema XML de validação do evento de inclusao de condutor 110114 */
export interface MDFeEvIncCondutor {
    /** Descrição do Evento - “Inclusao Condutor” */
    descEvento: 'Inclusao Condutor';
    /** Informações do(s) Condutor(s) do veículo */
    condutor: EvIncCondCondutor;
}

/** Informações do(s) Condutor(s) do veículo */
export interface EvIncCondCondutor {
    /** Nome do Condutor */
    xNome: string;
    /** CPF do Condutor */
    CPF: string | number;
}

/** Schema XML de validação do evento de inclusão de DFe 110115 */
export interface MDFeEvInclusaoDFe {
    /** Descrição do Evento - “Inclusão DF-e” */
    descEvento: 'Inclusão DF-e' | 'Inclusao DF-e';
    /** Número do Protocolo de Status do MDF-e. 1 posição tipo de autorizador (9 - SEFAZ Nacional ); 2 posições ano; 10 seqüencial no ano. */
    nProt: string | number;
    /** Código do Município de Carregamento */
    cMunCarrega: string | number;
    /** Nome do Município de Carregamento */
    xMunCarrega: string;
    /** Informações dos Documentos fiscais vinculados ao manifesto */
    infDoc: EvIncDFeInfDoc[];
}

/** Informações dos Documentos fiscais vinculados ao manifesto */
export interface EvIncDFeInfDoc {
    /** Código do Município de Descarregamento */
    cMunDescarga: string | number;
    /** Nome do Município de Descarregamento */
    xMunDescarga: string;
    /** Nota Fiscal Eletrônica */
    chNFe: string | number;
}

/** Schema XML de validação do evento de pagamento da operação de transporte 110116 */
export interface MDFeEvPagtoOperacao {
    /** Descrição do Evento - “Pagamento Operação MDF-e” */
    descEvento: 'Pagamento Operação MDF-e' | 'Pagamento Operacao MDF-e';
    /** Número do Protocolo de Status do MDF-e. 1 posição tipo de autorizador (9 - SEFAZ Nacional ); 2 posições ano; 10 seqüencial no ano. */
    nProt: string | number;
    /** Informações do total de viagens acobertadas pelo Evento “pagamento do frete” */
    infViagens: EvPagtoInfViagens;
    /** Informações do Pagamento do Frete */
    infPag: EvPagtoInfPag[];
}

/** Informações do total de viagens acobertadas pelo Evento “pagamento do frete” */
export interface EvPagtoInfViagens {
    /** Quantidade total de viagens realizadas com o pagamento do Frete */
    qtdViagens: string | number;
    /** Número de referência da viagem do MDFe referenciado. */
    nroViagem: string | number;
}

/** Componentes do Pagamentoi do Frete */
export interface EvPagtoComp {
    /** Tipo do Componente — 01 - Vale Pedágio; 02 - Impostos, taxas e contribuições; 03 - Despesas (bancárias, meios de pagamento, outras) 04 - Frete 99 - Outros */
    tpComp: '01' | '02' | '03' | '04' | '99' | 99;
    /** Valor do componente */
    vComp: string | number;
    /** Descrição do componente do tipo Outros */
    xComp?: string;
}

/** Informações do pagamento a prazo. — Informar somente se indPag for à Prazo */
export interface EvPagtoInfPrazo {
    /** Número da Parcela */
    nParcela: string | number;
    /** Data de vencimento da Parcela (AAAA-MM-DD) */
    dVenc: string;
    /** Valor da Parcela */
    vParcela: string | number;
}

/** Informações bancárias */
export interface EvPagtoInfBanc {
    /** Número do banco */
    codBanco?: string;
    /** Número da agência bancária */
    codAgencia?: string;
    /** Número do CNPJ da Instituição de Pagamento Eletrônico do Frete — Informar os zeros não significativos. */
    CNPJIPEF?: string | number;
    /** Chave PIX — Informar a chave PIX para recebimento do frete. Pode ser email, CPF/ CNPJ (somente numeros), Telefone com a seguinte formatação (+5599999999999) ou a chave aleatória gerada pela instituição. */
    PIX?: string;
}

/** Informações do Pagamento do Frete */
export interface EvPagtoInfPag {
    /** Razão social ou Nome do responsavel pelo pagamento */
    xNome?: string;
    /** Número do CPF do responsável pelo pgto — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ do responsável pelo pgto — Informar os zeros não significativos. */
    CNPJ?: string | number;
    /** Identificador do responsável pelo pgto em caso de ser estrangeiro */
    idEstrangeiro?: string | number;
    /** Componentes do Pagamentoi do Frete */
    Comp: EvPagtoComp[];
    /** Valor Total do Contrato */
    vContrato: string | number;
    /** Indicador da Forma de Pagamento:0-Pagamento à Vista;1-Pagamento à Prazo; */
    indPag: '0' | 0 | '1' | 1;
    /** Valor do Adiantamento (usar apenas em pagamento à Prazo */
    vAdiant?: string | number;
    /** Indicador para declarar concordância em antecipar o adiantamento — Operação de transporte com utilização de veículos de frotas dedicadas ou fidelizadas. Preencher com “1” para indicar operação de transporte de alto desempenho, demais casos não informar a tag */
    indAntecipaAdiant?: '1' | 1;
    /** Informações do pagamento a prazo. — Informar somente se indPag for à Prazo */
    infPrazo?: EvPagtoInfPrazo[];
    /** Tipo de Permissão em relação a antecipação das parcelas — 0 - Não permite antecipar 1 - Permite antecipar as parcelas 2 - Permite antecipar as parcelas mediante confirmação */
    tpAntecip?: '0' | 0 | '1' | 1 | '2' | 2;
    /** Informações bancárias */
    infBanc: EvPagtoInfBanc;
}

/** Schema XML de validação do evento de confirmação do serviço de transporte 110117 */
export interface MDFeEvConfirmaServico {
    /** Descrição do Evento - “Confirmação Serviço Transporte” */
    descEvento: 'Confirmação Serviço Transporte' | 'Confirmacao Servico Transporte';
    /** Número do Protocolo de Status do MDF-e. 1 posição tipo de autorizador (9 - SEFAZ Nacional ); 2 posições ano; 10 seqüencial no ano. */
    nProt: string | number;
}

/** Schema XML de validação do evento de alteração do pagamento do serviçp de transporte 110118 */
export interface MDFeEvAlteracaoPagto {
    /** Descrição do Evento - “Alteração Pagamento Serviço MDFe” */
    descEvento: 'Alteração Pagamento Serviço MDFe' | 'Alteracao Pagamento Servico MDFe';
    /** Número do Protocolo de Status do MDF-e. */
    nProt: string | number;
    /** Informações do Pagamento do Frete */
    infPag: EvAltInfPag[];
}

/** Componentes do Pagamentoi do Frete */
export interface EvAltComp {
    /** Tipo do Componente — 01 - Vale Pedágio; 02 - Impostos, taxas e contribuições; 03 - Despesas (bancárias, meios de pagamento, outras) 04 - Frete 99 - Outros */
    tpComp: '01' | '02' | '03' | '04' | '99' | 99;
    /** Valor do componente */
    vComp: string | number;
    /** Descrição do componente do tipo Outros */
    xComp?: string;
}

/** Informações do pagamento a prazo. — Informar somente se indPag for à Prazo */
export interface EvAltInfPrazo {
    /** Número da Parcela */
    nParcela: string | number;
    /** Data de vencimento da Parcela (AAAA-MM-DD) */
    dVenc: string;
    /** Valor da Parcela */
    vParcela: string | number;
}

/** Informações bancárias */
export interface EvAltInfBanc {
    /** Número do banco */
    codBanco?: string;
    /** Número da agência bancária */
    codAgencia?: string;
    /** Número do CNPJ da Instituição de Pagamento Eletrônico do Frete — Informar os zeros não significativos. */
    CNPJIPEF?: string | number;
    /** Chave PIX — Informar a chave PIX para recebimento do frete. Pode ser email, CPF/ CNPJ (somente numeros), Telefone com a seguinte formatação (+5599999999999) ou a chave aleatória gerada pela instituição. */
    PIX?: string;
}

/** Informações do Pagamento do Frete */
export interface EvAltInfPag {
    /** Razão social ou Nome do responsavel pelo pagamento */
    xNome?: string;
    /** Número do CPF do responsável pelo pgto — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ do responsável pelo pgto — Informar os zeros não significativos. */
    CNPJ?: string | number;
    /** Identificador do responsável pelo pgto em caso de ser estrangeiro */
    idEstrangeiro?: string | number;
    /** Componentes do Pagamentoi do Frete */
    Comp: EvAltComp[];
    /** Valor Total do Contrato */
    vContrato: string | number;
    /** Indicador da Forma de Pagamento:0-Pagamento à Vista;1-Pagamento à Prazo; */
    indPag: '0' | 0 | '1' | 1;
    /** Valor do Adiantamento (usar apenas em pagamento à Prazo */
    vAdiant?: string | number;
    /** Indicador para declarar concordância em antecipar o adiantamento — Operação de transporte com utilização de veículos de frotas dedicadas ou fidelizadas. Preencher com “1” para indicar operação de transporte de alto desempenho, demais casos não informar a tag */
    indAntecipaAdiant?: '1' | 1;
    /** Informações do pagamento a prazo. — Informar somente se indPag for à Prazo */
    infPrazo?: EvAltInfPrazo[];
    /** Tipo de Permissão em relação a antecipação das parcelas — 0 - Não permite antecipar 1 - Permite antecipar as parcelas 2 - Permite antecipar as parcelas mediante confirmação */
    tpAntecip?: '0' | 0 | '1' | 1 | '2' | 2;
    /** Informações bancárias */
    infBanc: EvAltInfBanc;
}
