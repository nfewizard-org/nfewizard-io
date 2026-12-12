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

import type { MDFeUF } from './MDFeLayout.js';

/** Informações do modal Rodoviário */
export interface MDFeModalRodoviario {
    /** Grupo de informações para Agência Reguladora */
    infANTT?: RodoInfANTT;
    /** Dados do Veículo com a Tração */
    veicTracao: RodoVeicTracao;
    /** Dados dos reboques */
    veicReboque?: RodoVeicReboque[];
    /** Código de Agendamento no porto */
    codAgPorto?: string;
    /** Lacres */
    lacRodo?: RodoLacRodo[];
}

/** Dados do CIOT */
export interface RodoInfCIOT {
    /** Código Identificador da Operação de Transporte — Também Conhecido como conta frete */
    CIOT?: string;
    /** Número do CPF responsável pela geração do CIOT — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ responsável pela geração do CIOT — Informar os zeros não significativos. */
    CNPJ?: string | number;
}

/** Informações dos dispositivos do Vale Pedágio */
export interface RodoDisp {
    /** CNPJ da empresa fornecedora do Vale-Pedágio — - CNPJ da Empresa Fornecedora do Vale-Pedágio, ou seja, empresa que fornece ao Responsável pelo Pagamento do Vale-Pedágio os dispositivos do Vale-Pedágio. - Informar os zeros não significativos. */
    CNPJForn: string;
    /** CNPJ do responsável pelo pagamento do Vale-Pedágio — - responsável pelo pagamento do Vale Pedágio. Informar somente quando o responsável não for o emitente do MDF-e. - Informar os zeros não significativos. */
    CNPJPg?: string | number;
    /** CNPJ do responsável pelo pagamento do Vale-Pedágio — Informar os zeros não significativos. */
    CPFPg?: string | number;
    /** Identificador do vale pedagio obrigatório - IDVPO */
    nCompra?: string | number;
    /** Valor do Vale-Pedagio — Valor do Vale-Pedágio obrigatório necessário à livre circulação, desde a origem da operação de transporte até o destino, do transportador contratado. */
    vValePed: string | number;
    /** Tipo do Vale Pedagio — 01 - TAG; 04 - Leitura de placa (pela placa de identificação veicular) */
    tpValePed?: '01' | '04';
}

/** Informações de Vale Pedágio — Outras informações sobre Vale-Pedágio obrigatório que não tenham campos específicos devem ser informadas no campo de observações gerais de uso livre pelo contribuinte, visando atender as determinações legais vigentes. */
export interface RodoValePed {
    /** Informações dos dispositivos do Vale Pedágio */
    disp: RodoDisp[];
    /** Categoria de Combinação Veicular — Preencher com: 02 Veículo Comercial 2 eixos;0 4 Veículo Comercial 3 eixos; 06 Veículo Comercial 4 eixos;0 7 Veículo Comercial 5 eixos; 0 8 Veículo Comercial 6 eixos; 10 Veículo Comercial 7 eixos; 11 Veículo Comercial 8 eixos; 12 Veículo Comercial 9 eixos; 13 Veículo Comercial 10 eixos; 14 Veículo Comercial Acima de 10 eixos; */
    categCombVeic?: '02' | '04' | '06' | '07' | '08' | '10' | 10 | '11' | 11 | '12' | 12 | '13' | 13 | '14' | 14;
}

/** Grupo de informações do contrato entre transportador e contratante */
export interface RodoInfContrato {
    /** Número do contrato do transportador com o contratante quando este existir para prestações continuadas */
    NroContrato: string;
    /** Valor global do contrato */
    vContratoGlobal: string | number;
}

/** Grupo de informações dos contratantes do serviço de transporte */
export interface RodoInfContratante {
    /** Razão social ou Nome do contratante */
    xNome?: string;
    /** Número do CPF do contratante do serviço — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ do contratante do serviço — Informar os zeros não significativos. */
    CNPJ?: string | number;
    /** Identificador do contratante em caso de contratante estrangeiro */
    idEstrangeiro?: string | number;
    /** Grupo de informações do contrato entre transportador e contratante */
    infContrato?: RodoInfContrato;
}

/** Componentes do Pagamentoi do Contrato */
export interface RodoComp {
    /** Tipo do Componente — Preencher com: 01 - Vale Pedágio; 02 - Impostos, taxas e contribuições; 03 - Despesas (bancárias, meios de pagamento, outras); 04 - Frete 99 - Outros */
    tpComp: '01' | '02' | '03' | '04' | '99' | 99;
    /** Valor do componente */
    vComp: string | number;
    /** Descrição do componente do tipo Outros */
    xComp?: string;
}

/** Informações do pagamento a prazo. — Informar somente se indPag for à Prazo */
export interface RodoInfPrazo {
    /** Número da Parcela */
    nParcela: string | number;
    /** Data de vencimento da Parcela (AAAA-MM-DD) */
    dVenc: string;
    /** Valor da Parcela */
    vParcela: string | number;
}

/** Informações bancárias */
export interface RodoInfBanc {
    /** Número do banco */
    codBanco?: string;
    /** Número da agência bancária */
    codAgencia?: string;
    /** Número do CNPJ da Instituição de Pagamento Eletrônico do Frete — Informar os zeros não significativos. */
    CNPJIPEF?: string | number;
    /** Chave PIX — Informar a chave PIX para recebimento do frete. Pode ser email, CPF/ CNPJ (somente numeros), Telefone com a seguinte formatação (+5599999999999) ou a chave aleatória gerada pela instituição. */
    PIX?: string;
}

/** Informações do Pagamento do Contrato */
export interface RodoInfPag {
    /** Razão social ou Nome do respnsável pelo pagamento */
    xNome?: string;
    /** Número do CPF do responsável pelo pgto — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ do responsável pelo pgto — Informar os zeros não significativos. */
    CNPJ?: string | number;
    /** Identificador do responsável pelo pgto em caso de ser estrangeiro */
    idEstrangeiro?: string | number;
    /** Componentes do Pagamentoi do Contrato */
    Comp: RodoComp[];
    /** Valor Total do Contrato */
    vContrato: string | number;
    /** Indicador de operação de transporte de alto desempenho — Operação de transporte com utilização de veículos de frotas dedicadas ou fidelizadas. Preencher com “1” para indicar operação de transporte de alto desempenho, demais casos não informar a tag */
    indAltoDesemp?: '1' | 1;
    /** Indicador da Forma de Pagamento:0-Pagamento à Vista;1-Pagamento à Prazo; */
    indPag: '0' | 0 | '1' | 1;
    /** Valor do Adiantamento (usar apenas em pagamento à Prazo */
    vAdiant?: string | number;
    /** Indicador para declarar concordância em antecipar o adiantamento — Informar a tag somente se for autorizado antecipar o adiantamento */
    indAntecipaAdiant?: '1' | 1;
    /** Informações do pagamento a prazo. — Informar somente se indPag for à Prazo */
    infPrazo?: RodoInfPrazo[];
    /** Tipo de Permissão em relação a antecipação das parcelas — 0 - Não permite antecipar 1 - Permite antecipar as parcelas 2 - Permite antecipar as parcelas mediante confirmação */
    tpAntecip?: '0' | 0 | '1' | 1 | '2' | 2;
    /** Informações bancárias */
    infBanc: RodoInfBanc;
}

/** Grupo de informações para Agência Reguladora */
export interface RodoInfANTT {
    /** Registro Nacional de Transportadores Rodoviários de Carga — Registro obrigatório do emitente do MDF-e junto à ANTT para exercer a atividade de transportador rodoviário de cargas por conta de terceiros e mediante remuneração. */
    RNTRC?: string | number;
    /** Dados do CIOT */
    infCIOT?: RodoInfCIOT[];
    /** Informações de Vale Pedágio — Outras informações sobre Vale-Pedágio obrigatório que não tenham campos específicos devem ser informadas no campo de observações gerais de uso livre pelo contribuinte, visando atender as determinações legais vigentes. */
    valePed?: RodoValePed;
    /** Grupo de informações dos contratantes do serviço de transporte */
    infContratante?: RodoInfContratante[];
    /** Informações do Pagamento do Contrato */
    infPag?: RodoInfPag[];
}

/** Proprietário ou possuidor do Veículo. Só preenchido quando o veículo não pertencer à empresa emitente do MDF-e */
export interface RodoProp {
    /** Número do CPF — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ — Informar os zeros não significativos. */
    CNPJ?: string | number;
    /** Registro Nacional dos Transportadores Rodoviários de Carga — Registro obrigatório do proprietário, co-proprietário ou arrendatário do veículo junto à ANTT para exercer a atividade de transportador rodoviário de cargas por conta de terceiros e mediante remuneração. */
    RNTRC: string | number;
    /** Razão Social ou Nome do proprietário */
    xNome: string;
    /** Inscrição Estadual */
    IE: string;
    /** UF */
    UF: MDFeUF;
    /** Tipo Proprietário ou possuidor — Preencher com: 0-TAC Agregado; 1-TAC Independente; 2 – Outros. */
    tpProp: '0' | 0 | '1' | 1 | '2' | 2;
}

/** Informações do(s) Condutor(es) do veículo */
export interface RodoCondutor {
    /** Nome do Condutor */
    xNome: string;
    /** CPF do Condutor */
    CPF: string | number;
}

/** Dados do Veículo com a Tração */
export interface RodoVeicTracao {
    /** Código interno do veículo */
    cInt?: string;
    /** Placa do veículo */
    placa: string;
    /** RENAVAM do veículo */
    RENAVAM?: string;
    /** Tara em KG */
    tara: string | number;
    /** Capacidade em KG */
    capKG?: string | number;
    /** Capacidade em M3 */
    capM3?: string | number;
    /** Proprietário ou possuidor do Veículo. Só preenchido quando o veículo não pertencer à empresa emitente do MDF-e */
    prop?: RodoProp;
    /** Informações do(s) Condutor(es) do veículo */
    condutor: RodoCondutor[];
    /** Tipo de Rodado — Preencher com: 01 - Truck; 02 - Toco; 03 - Cavalo Mecânico; 04 - VAN; 05 - Utilitário; 06 - Outros. */
    tpRod: '01' | '02' | '03' | '04' | '05' | '06';
    /** Tipo de Carroceria — Preencher com: 00 - não aplicável; 01 - Aberta; 02 - Fechada/Baú; 03 - Granelera; 04 - Porta Container; 05 - Sider */
    tpCar: '00' | '01' | '02' | '03' | '04' | '05';
    /** UF em que veículo está licenciado — Sigla da UF de licenciamento do veículo. */
    UF?: MDFeUF;
}

/** Proprietários ou possuidor do Veículo. Só preenchido quando o veículo não pertencer à empresa emitente do MDF-e */
export interface RodoVeicReboqueProp {
    /** Número do CPF — Informar os zeros não significativos. */
    CPF?: string | number;
    /** Número do CNPJ — Informar os zeros não significativos. */
    CNPJ?: string | number;
    /** Registro Nacional dos Transportadores Rodoviários de Carga — Registro obrigatório do proprietário, co-proprietário ou arrendatário do veículo junto à ANTT para exercer a atividade de transportador rodoviário de cargas por conta de terceiros e mediante remuneração. */
    RNTRC: string | number;
    /** Razão Social ou Nome do proprietário */
    xNome: string;
    /** Inscrição Estadual */
    IE: string;
    /** UF */
    UF: MDFeUF;
    /** Tipo Proprietário ou possuidor — Preencher com: 0-TAC Agregado; 1-TAC Independente; 2 – Outros. */
    tpProp: '0' | 0 | '1' | 1 | '2' | 2;
}

/** Dados dos reboques */
export interface RodoVeicReboque {
    /** Código interno do veículo */
    cInt?: string;
    /** Placa do veículo */
    placa: string;
    /** RENAVAM do veículo */
    RENAVAM?: string;
    /** Tara em KG */
    tara: string | number;
    /** Capacidade em KG */
    capKG: string | number;
    /** Capacidade em M3 */
    capM3?: string | number;
    /** Proprietários ou possuidor do Veículo. Só preenchido quando o veículo não pertencer à empresa emitente do MDF-e */
    prop?: RodoVeicReboqueProp;
    /** Tipo de Carroceria — Preencher com: 00 - não aplicável; 01 - Aberta; 02 - Fechada/Baú; 03 - Granelera; 04 - Porta Container; 05 - Sider */
    tpCar: '00' | '01' | '02' | '03' | '04' | '05';
    /** UF em que veículo está licenciado — Sigla da UF de licenciamento do veículo. */
    UF?: MDFeUF;
}

/** Lacres */
export interface RodoLacRodo {
    /** Número do Lacre */
    nLacre: string;
}

/** Informações do modal Aéreo */
export interface MDFeModalAereo {
    /** Marca da Nacionalidade da aeronave */
    nac: string | number;
    /** Marca de Matrícula da aeronave */
    matr: string | number;
    /** Número do Voo — Formato = AB1234, sendo AB a designação da empresa e 1234 o número do voo. Quando não for possível incluir as marcas de nacionalidade e matrícula sem hífen. */
    nVoo: string;
    /** Aeródromo de Embarque — O código de três letras IATA do aeroporto de partida deverá ser incluído como primeira anotação. Quando não for possível, utilizar a sigla OACI. */
    cAerEmb: string;
    /** Aeródromo de Destino — O código de três letras IATA do aeroporto de destino deverá ser incluído como primeira anotação. Quando não for possível, utilizar a sigla OACI. */
    cAerDes: string;
    /** Data do Voo — Formato AAAA-MM-DD */
    dVoo: string;
}

/** Informações do modal Aquaviário */
export interface MDFeModalAquaviario {
    /** Irin do navio sempre deverá ser informado */
    irin: string;
    /** Código do tipo de embarcação — Preencher com código da Tabela de Tipo de Embarcação definida no Ministério dos Transportes */
    tpEmb: string | number;
    /** Código da embarcação */
    cEmbar: string;
    /** Nome da embarcação */
    xEmbar: string;
    /** Número da Viagem */
    nViag: string | number;
    /** Código do Porto de Embarque — Preencher de acordo com Tabela de Portos definida no Ministério dos Transportes */
    cPrtEmb: string;
    /** Código do Porto de Destino — Preencher de acordo com Tabela de Portos definida no Ministério dos Transportes */
    cPrtDest: string;
    /** Porto de Transbordo */
    prtTrans?: string;
    /** Tipo de Navegação — Preencher com: 0 - Interior; 1 - Cabotagem */
    tpNav?: '0' | 0 | '1' | 1;
    /** Grupo de informações dos terminais de carregamento. */
    infTermCarreg?: AquavInfTermCarreg[];
    /** Grupo de informações dos terminais de descarregamento. */
    infTermDescarreg?: AquavInfTermDescarreg[];
    /** Informações das Embarcações do Comboio */
    infEmbComb?: AquavInfEmbComb[];
    /** Informações das Undades de Carga vazias */
    infUnidCargaVazia?: AquavInfUnidCargaVazia[];
    /** Informações das Undades de Transporte vazias */
    infUnidTranspVazia?: AquavInfUnidTranspVazia[];
    /** Maritime Mobile Service Identify — Preencher com o MMSI (Maritime Mobile Service Identify) fornecido pela ANATEL ou autoridade de telecomunicações de origem da embarcação */
    MMSI?: string | number;
}

/** Grupo de informações dos terminais de carregamento. */
export interface AquavInfTermCarreg {
    /** Código do Terminal de Carregamento — Preencher de acordo com a Tabela de Terminais de Carregamento. O código de cada Porto está definido no Ministério de Transportes. */
    cTermCarreg: string;
    /** Nome do Terminal de Carregamento */
    xTermCarreg: string;
}

/** Grupo de informações dos terminais de descarregamento. */
export interface AquavInfTermDescarreg {
    /** Código do Terminal de Descarregamento — Preencher de acordo com a Tabela de Terminais de Descarregamento. O código de cada Porto está definido no Ministério de Transportes. */
    cTermDescarreg: string;
    /** Nome do Terminal de Descarregamento */
    xTermDescarreg: string;
}

/** Informações das Embarcações do Comboio */
export interface AquavInfEmbComb {
    /** Código da embarcação do comboio */
    cEmbComb: string;
    /** Identificador da Balsa */
    xBalsa: string;
}

/** Informações das Undades de Carga vazias */
export interface AquavInfUnidCargaVazia {
    /** Identificação da unidades de carga vazia */
    idUnidCargaVazia: string | number;
    /** Tipo da unidade de carga vazia — 1 - Container; 2 - ULD;3 - Pallet;4 - Outros; */
    tpUnidCargaVazia: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4;
}

/** Informações das Undades de Transporte vazias */
export interface AquavInfUnidTranspVazia {
    /** Identificação da unidades de transporte vazia */
    idUnidTranspVazia: string | number;
    /** Tipo da unidade de transporte vazia — Deve ser preenchido com “1” para Rodoviário Tração do tipo caminhão ou “2” para Rodoviário reboque do tipo carreta */
    tpUnidTranspVazia: '1' | 1 | '2' | 2;
}

/** Informações do modal Ferroviário */
export interface MDFeModalFerroviario {
    /** Informações da composição do trem */
    trem: FerrovTrem;
    /** informações dos Vagões */
    vag: FerrovVag[];
}

/** Informações da composição do trem */
export interface FerrovTrem {
    /** Prefixo do Trem */
    xPref: string;
    /** Data e hora de liberação do trem na origem */
    dhTrem?: string;
    /** Origem do Trem — Sigla da estação de origem */
    xOri: string;
    /** Destino do Trem — Sigla da estação de destino */
    xDest: string;
    /** Quantidade de vagões carregados */
    qVag: string | number;
}

/** informações dos Vagões */
export interface FerrovVag {
    /** Peso Base de Cálculo de Frete em Toneladas */
    pesoBC: string | number;
    /** Peso Real em Toneladas */
    pesoR: string | number;
    /** Tipo de Vagão */
    tpVag?: string;
    /** Serie de Identificação do vagão */
    serie: string;
    /** Número de Identificação do vagão */
    nVag: string | number;
    /** Sequencia do vagão na composição */
    nSeq?: string | number;
    /** Tonelada Útil — Unidade de peso referente à carga útil (apenas o peso da carga transportada), expressa em toneladas. */
    TU: string;
}
