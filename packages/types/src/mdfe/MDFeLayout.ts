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

/** Sigla da UF (`EX` para operações com o exterior). */
export type MDFeUF = 'AC' | 'AL' | 'AM' | 'AP' | 'BA' | 'CE' | 'DF' | 'ES' | 'GO' | 'MA' | 'MG' | 'MS' | 'MT' | 'PA' | 'PB' | 'PE' | 'PI' | 'PR' | 'RJ' | 'RN' | 'RO' | 'RR' | 'RS' | 'SC' | 'SE' | 'SP' | 'TO' | 'EX';
/** Código IBGE da UF. */
export type MDFeCodUF = '11' | 11 | '12' | 12 | '13' | 13 | '14' | 14 | '15' | 15 | '16' | 16 | '17' | 17 | '21' | 21 | '22' | 22 | '23' | 23 | '24' | 24 | '25' | 25 | '26' | 26 | '27' | 27 | '28' | 28 | '29' | 29 | '31' | 31 | '32' | 32 | '33' | 33 | '35' | 35 | '41' | 41 | '42' | 42 | '43' | 43 | '50' | 50 | '51' | 51 | '52' | 52 | '53' | 53;

/** XML específico do modal: informe o grupo do modal correspondente (`rodo`, `aereo`, `aquav` ou `ferrov`). */
export interface MDFeInfModal {
    /** Versão do leiaute específico do modal (ex.: "3.00"). Se omitido, a lib usa a versão vigente. */
    versaoModal?: string;
    /** Modal rodoviário */
    rodo?: MDFeModalRodoviario;
    /** Modal aéreo */
    aereo?: MDFeModalAereo;
    /** Modal aquaviário */
    aquav?: MDFeModalAquaviario;
    /** Modal ferroviário */
    ferrov?: MDFeModalFerroviario;
}

import type { MDFeModalRodoviario, MDFeModalAereo, MDFeModalAquaviario, MDFeModalFerroviario } from './MDFeModais.js';

/** Manifesto Eletrônico de Documentos Fiscais */
export interface LayoutMDFeBase {
    /** Informações do MDF-e */
    infMDFe: MDFeInfMDFe;
    /** Informações suplementares do MDF-e */
    infMDFeSupl?: MDFeInfMDFeSupl;
    /** Assinatura digital (preenchida pela lib) */
    Signature?: any;
}

/** Informações dos Municípios de Carregamento */
export interface MDFeInfMunCarrega {
    /** Código do Município de Carregamento */
    cMunCarrega: string | number;
    /** Nome do Município de Carregamento */
    xMunCarrega: string;
}

/** Informações do Percurso do MDF-e */
export interface MDFeInfPercurso {
    /** Sigla das Unidades da Federação do percurso do veículo. — Não é necessário repetir as UF de Início e Fim */
    UFPer: MDFeUF;
}

/** Identificação do MDF-e */
export interface MDFeIde {
    /** Código da UF do emitente do MDF-e — Código da UF do emitente do Documento Fiscal. Utilizar a Tabela do IBGE de código de unidades da federação. */
    cUF: MDFeCodUF;
    /** Tipo do Ambiente — 1 - Produção 2 - Homologação */
    tpAmb: '1' | 1 | '2' | 2;
    /** Tipo do Emitente — 1 - Prestador de serviço de transporte 2 - Transportador de Carga Própria 3 - Prestador de serviço de transporte que emitirá CT-e Globalizado OBS: Deve ser preenchido com 2 para emitentes de NF-e e pelas transportadoras quando estiverem fazendo transporte de carga própria. Deve ser preenchido com 3 para transportador de carga que emitirá à posteriori CT-e Globalizado relacionando as NF-e. */
    tpEmit: '1' | 1 | '2' | 2 | '3' | 3;
    /** Tipo do Transportador — 1 - ETC 2 - TAC 3 - CTC */
    tpTransp?: '1' | 1 | '2' | 2 | '3' | 3;
    /** Modelo do Manifesto Eletrônico — Utilizar o código 58 para identificação do MDF-e */
    mod: '58' | 58;
    /** Série do Manifesto — Informar a série do documento fiscal (informar zero se inexistente). Série na faixa [920-969]: Reservada para emissão por contribuinte pessoa física com inscrição estadual. */
    serie: string | number;
    /** Número do Manifesto — Número que identifica o Manifesto. 1 a 999999999. */
    nMDF: string | number;
    /** Código numérico que compõe a Chave de Acesso. — Código aleatório gerado pelo emitente, com o objetivo de evitar acessos indevidos ao documento. */
    cMDF: string | number;
    /** Digito verificador da chave de acesso do Manifesto — Informar o dígito de controle da chave de acesso do MDF-e, que deve ser calculado com a aplicação do algoritmo módulo 11 (base 2,9) da chave de acesso. */
    cDV: string | number;
    /** Modalidade de transporte — 1 - Rodoviário; 2 - Aéreo; 3 - Aquaviário; 4 - Ferroviário. */
    modal: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4;
    /** Data e hora de emissão do Manifesto — Formato AAAA-MM-DDTHH:MM:DD TZD */
    dhEmi: string;
    /** Forma de emissão do Manifesto — 1 - Normal ; 2 - Contingência; 3-Regime Especial NFF */
    tpEmis: '1' | 1 | '2' | 2 | '3' | 3;
    /** Identificação do processo de emissão do Manifesto — 0 - emissão de MDFe com aplicativo do contribuinte 4- emissão de MDFe por Provedor de Assinatura e Autorização - PAA */
    procEmi: '0' | 0 | '4' | 4;
    /** Versão do processo de emissão — Informar a versão do aplicativo emissor de MDF-e. */
    verProc: string;
    /** Sigla da UF do Carregamento — Utilizar a Tabela do IBGE de código de unidades da federação. Informar 'EX' para operações com o exterior. */
    UFIni: MDFeUF;
    /** Sigla da UF do Descarregamento — Utilizar a Tabela do IBGE de código de unidades da federação. Informar 'EX' para operações com o exterior. */
    UFFim: MDFeUF;
    /** Informações dos Municípios de Carregamento */
    infMunCarrega: MDFeInfMunCarrega[];
    /** Informações do Percurso do MDF-e */
    infPercurso?: MDFeInfPercurso[];
    /** Data e hora previstos de inicio da viagem — Formato AAAA-MM-DDTHH:MM:DD TZD */
    dhIniViagem?: string;
    /** Indicador de participação do Canal Verde */
    indCanalVerde?: '1' | 1;
    /** Indicador de MDF-e com inclusão da Carga posterior a emissão por evento de inclusão de DF-e */
    indCarregaPosterior?: '1' | 1;
}

/** Endereço do emitente */
export interface MDFeEnderEmit {
    /** Logradouro */
    xLgr: string;
    /** Número */
    nro: string;
    /** Complemento */
    xCpl?: string;
    /** Bairro */
    xBairro: string;
    /** Código do município (utilizar a tabela do IBGE), informar 9999999 para operações com o exterior. */
    cMun: string | number;
    /** Nome do município, , informar EXTERIOR para operações com o exterior. */
    xMun: string;
    /** CEP — Informar zeros não significativos */
    CEP?: string | number;
    /** Sigla da UF, , informar EX para operações com o exterior. */
    UF: MDFeUF;
    /** Telefone */
    fone?: string | number;
    /** Endereço de E-mail */
    email?: string;
}

/** Identificação do Emitente do Manifesto */
export interface MDFeEmit {
    /** CNPJ do emitente — Informar zeros não significativos */
    CNPJ?: string | number;
    /** CPF do emitente — Informar zeros não significativos. Usar com série específica 920-969 para emitente pessoa física com inscrição estadual. Poderá ser usado também para emissão do Regime Especial da Nota Fiscal Fácil */
    CPF?: string | number;
    /** Inscrição Estadual do emitemte */
    IE?: string;
    /** Razão social ou Nome do emitente */
    xNome: string;
    /** Nome fantasia do emitente */
    xFant?: string;
    /** Endereço do emitente */
    enderEmit: MDFeEnderEmit;
}

/** Lacres das Unidades de Transporte */
export interface MDFeLacUnidTransp {
    /** Número do lacre */
    nLacre: string;
}

/** Lacres das Unidades de Carga */
export interface MDFeLacUnidCarga {
    /** Número do lacre */
    nLacre: string;
}

/** Informações das Unidades de Carga (Containeres/ULD/Outros) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
export interface MDFeInfUnidCarga {
    /** Tipo da Unidade de Carga — 1 - Container; 2 - ULD; 3 - Pallet; 4 - Outros; */
    tpUnidCarga: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4;
    /** Identificação da Unidade de Carga — Informar a identificação da unidade de carga, por exemplo: número do container. */
    idUnidCarga: string | number;
    /** Lacres das Unidades de Carga */
    lacUnidCarga?: MDFeLacUnidCarga[];
    /** Quantidade rateada (Peso,Volume) */
    qtdRat?: string;
}

/** Informações das Unidades de Transporte (Carreta/Reboque/Vagão) — Deve ser preenchido com as informações das unidades de transporte utilizadas. */
export interface MDFeInfUnidTransp {
    /** Tipo da Unidade de Transporte — 1 - Rodoviário Tração; 2 - Rodoviário Reboque; 3 - Navio; 4 - Balsa; 5 - Aeronave; 6 - Vagão; 7 - Outros */
    tpUnidTransp: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4 | '5' | 5 | '6' | 6 | '7' | 7;
    /** Identificação da Unidade de Transporte — Informar a identificação conforme o tipo de unidade de transporte. Por exemplo: para rodoviário tração ou reboque deverá preencher com a placa do veículo. */
    idUnidTransp: string | number;
    /** Lacres das Unidades de Transporte */
    lacUnidTransp?: MDFeLacUnidTransp[];
    /** Informações das Unidades de Carga (Containeres/ULD/Outros) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
    infUnidCarga?: MDFeInfUnidCarga[];
    /** Quantidade rateada (Peso,Volume) */
    qtdRat?: string | number;
}

/** Preenchido quando for transporte de produtos classificados pela ONU como perigosos. */
export interface MDFePeri {
    /** Número ONU/UN — Ver a legislação de transporte de produtos perigosos aplicadas ao modal */
    nONU: string;
    /** Nome apropriado para embarque do produto — Ver a legislação de transporte de produtos perigosos aplicada ao modo de transporte */
    xNomeAE?: string;
    /** Classe ou subclasse/divisão, e risco subsidiário/risco secundário — Ver a legislação de transporte de produtos perigosos aplicadas ao modal */
    xClaRisco?: string;
    /** Grupo de Embalagem — Ver a legislação de transporte de produtos perigosos aplicadas ao modal Preenchimento obrigatório para o modal aéreo. A legislação para o modal rodoviário e ferroviário não atribui grupo de embalagem para todos os produtos, portanto haverá casos de não preenchimento desse campo. */
    grEmb?: string;
    /** Quantidade total por produto — Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal */
    qTotProd: string;
    /** Quantidade e Tipo de volumes — Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal */
    qVolTipo?: string;
}

/** Grupo de informações da Entrega Parcial (Corte de Voo) */
export interface MDFeInfEntregaParcial {
    /** Quantidade total de volumes */
    qtdTotal: string | number;
    /** Quantidade de volumes enviados no MDF-e */
    qtdParcial: string | number;
}

/** Grupo de informações das NFe que foram entregues do CTe relacionado */
export interface MDFeInfNFePrestParcial {
    /** Nota Fiscal Eletrônica */
    chNFe: string | number;
}

/** Conhecimentos de Tranporte - usar este grupo quando for prestador de serviço de transporte */
export interface MDFeInfCTe {
    /** Conhecimento Eletrônico - Chave de Acesso */
    chCTe: string | number;
    /** Segundo código de barras */
    SegCodBarra?: string | number;
    /** Indicador de Reentrega */
    indReentrega?: '1' | 1;
    /** Informações das Unidades de Transporte (Carreta/Reboque/Vagão) — Deve ser preenchido com as informações das unidades de transporte utilizadas. */
    infUnidTransp?: MDFeInfUnidTransp[];
    /** Preenchido quando for transporte de produtos classificados pela ONU como perigosos. */
    peri?: MDFePeri[];
    /** Grupo de informações da Entrega Parcial (Corte de Voo) */
    infEntregaParcial?: MDFeInfEntregaParcial;
    /** Indicador de Prestação parcial */
    indPrestacaoParcial: '1' | 1;
    /** Grupo de informações das NFe que foram entregues do CTe relacionado */
    infNFePrestParcial: MDFeInfNFePrestParcial[];
}

/** Lacres das Unidades de Transporte */
export interface MDFeInfUnidTranspLacUnidTransp {
    /** Número do lacre */
    nLacre: string;
}

/** Lacres das Unidades de Carga */
export interface MDFeInfUnidCargaLacUnidCarga {
    /** Número do lacre */
    nLacre: string;
}

/** Informações das Unidades de Carga (Containeres/ULD/Outros) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
export interface MDFeInfUnidTranspInfUnidCarga {
    /** Tipo da Unidade de Carga — 1 - Container; 2 - ULD; 3 - Pallet; 4 - Outros; */
    tpUnidCarga: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4;
    /** Identificação da Unidade de Carga — Informar a identificação da unidade de carga, por exemplo: número do container. */
    idUnidCarga: string | number;
    /** Lacres das Unidades de Carga */
    lacUnidCarga?: MDFeInfUnidCargaLacUnidCarga[];
    /** Quantidade rateada (Peso,Volume) */
    qtdRat?: string;
}

/** Informações das Unidades de Transporte (Carreta/Reboque/Vagão) — Deve ser preenchido com as informações das unidades de transporte utilizadas. */
export interface MDFeInfNFeInfUnidTransp {
    /** Tipo da Unidade de Transporte — 1 - Rodoviário Tração; 2 - Rodoviário Reboque; 3 - Navio; 4 - Balsa; 5 - Aeronave; 6 - Vagão; 7 - Outros */
    tpUnidTransp: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4 | '5' | 5 | '6' | 6 | '7' | 7;
    /** Identificação da Unidade de Transporte — Informar a identificação conforme o tipo de unidade de transporte. Por exemplo: para rodoviário tração ou reboque deverá preencher com a placa do veículo. */
    idUnidTransp: string | number;
    /** Lacres das Unidades de Transporte */
    lacUnidTransp?: MDFeInfUnidTranspLacUnidTransp[];
    /** Informações das Unidades de Carga (Containeres/ULD/Outros) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
    infUnidCarga?: MDFeInfUnidTranspInfUnidCarga[];
    /** Quantidade rateada (Peso,Volume) */
    qtdRat?: string | number;
}

/** Preenchido quando for transporte de produtos classificados pela ONU como perigosos. */
export interface MDFeInfNFePeri {
    /** Número ONU/UN — Ver a legislação de transporte de produtos perigosos aplicadas ao modal */
    nONU: string;
    /** Nome apropriado para embarque do produto — Ver a legislação de transporte de produtos perigosos aplicada ao modo de transporte */
    xNomeAE?: string;
    /** Classe ou subclasse/divisão, e risco subsidiário/risco secundário — Ver a legislação de transporte de produtos perigosos aplicadas ao modal */
    xClaRisco?: string;
    /** Grupo de Embalagem — Ver a legislação de transporte de produtos perigosos aplicadas ao modal Preenchimento obrigatório para o modal aéreo. A legislação para o modal rodoviário e ferroviário não atribui grupo de embalagem para todos os produtos, portanto haverá casos de não preenchimento desse campo. */
    grEmb?: string;
    /** Quantidade total por produto — Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal */
    qTotProd: string;
    /** Quantidade e Tipo de volumes — Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal */
    qVolTipo?: string;
}

/** Nota Fiscal Eletronica */
export interface MDFeInfNFe {
    /** Nota Fiscal Eletrônica */
    chNFe: string | number;
    /** Segundo código de barras */
    SegCodBarra?: string | number;
    /** Indicador de Reentrega */
    indReentrega?: '1' | 1;
    /** Informações das Unidades de Transporte (Carreta/Reboque/Vagão) — Deve ser preenchido com as informações das unidades de transporte utilizadas. */
    infUnidTransp?: MDFeInfNFeInfUnidTransp[];
    /** Preenchido quando for transporte de produtos classificados pela ONU como perigosos. */
    peri?: MDFeInfNFePeri[];
}

/** Lacres das Unidades de Transporte */
export interface MDFeInfMDFeTranspInfUnidTranspLacUnidTransp {
    /** Número do lacre */
    nLacre: string;
}

/** Lacres das Unidades de Carga */
export interface MDFeInfUnidTranspInfUnidCargaLacUnidCarga {
    /** Número do lacre */
    nLacre: string;
}

/** Informações das Unidades de Carga (Containeres/ULD/Outros) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
export interface MDFeInfMDFeTranspInfUnidTranspInfUnidCarga {
    /** Tipo da Unidade de Carga — 1 - Container; 2 - ULD; 3 - Pallet; 4 - Outros; */
    tpUnidCarga: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4;
    /** Identificação da Unidade de Carga — Informar a identificação da unidade de carga, por exemplo: número do container. */
    idUnidCarga: string | number;
    /** Lacres das Unidades de Carga */
    lacUnidCarga?: MDFeInfUnidTranspInfUnidCargaLacUnidCarga[];
    /** Quantidade rateada (Peso,Volume) */
    qtdRat?: string;
}

/** Informações das Unidades de Transporte (Carreta/Reboque/Vagão) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
export interface MDFeInfMDFeTranspInfUnidTransp {
    /** Tipo da Unidade de Transporte — 1 - Rodoviário Tração; 2 - Rodoviário Reboque; 3 - Navio; 4 - Balsa; 5 - Aeronave; 6 - Vagão; 7 - Outros */
    tpUnidTransp: '1' | 1 | '2' | 2 | '3' | 3 | '4' | 4 | '5' | 5 | '6' | 6 | '7' | 7;
    /** Identificação da Unidade de Transporte — Informar a identificação conforme o tipo de unidade de transporte. Por exemplo: para rodoviário tração ou reboque deverá preencher com a placa do veículo. */
    idUnidTransp: string | number;
    /** Lacres das Unidades de Transporte */
    lacUnidTransp?: MDFeInfMDFeTranspInfUnidTranspLacUnidTransp[];
    /** Informações das Unidades de Carga (Containeres/ULD/Outros) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
    infUnidCarga?: MDFeInfMDFeTranspInfUnidTranspInfUnidCarga[];
    /** Quantidade rateada (Peso,Volume) */
    qtdRat?: string | number;
}

/** Preenchido quando for transporte de produtos classificados pela ONU como perigosos. */
export interface MDFeInfMDFeTranspPeri {
    /** Número ONU/UN — Ver a legislação de transporte de produtos perigosos aplicadas ao modal */
    nONU: string;
    /** Nome apropriado para embarque do produto — Ver a legislação de transporte de produtos perigosos aplicada ao modo de transporte */
    xNomeAE?: string;
    /** Classe ou subclasse/divisão, e risco subsidiário/risco secundário — Ver a legislação de transporte de produtos perigosos aplicadas ao modal */
    xClaRisco?: string;
    /** Grupo de Embalagem — Ver a legislação de transporte de produtos perigosos aplicadas ao modal Preenchimento obrigatório para o modal aéreo. A legislação para o modal rodoviário e ferroviário não atribui grupo de embalagem para todos os produtos, portanto haverá casos de não preenchimento desse campo. */
    grEmb?: string;
    /** Quantidade total por produto — Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal */
    qTotProd: string;
    /** Quantidade e Tipo de volumes — Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal */
    qVolTipo?: string;
}

/** Manifesto Eletrônico de Documentos Fiscais. Somente para modal Aquaviário (vide regras MOC) */
export interface MDFeInfMDFeTransp {
    /** Manifesto Eletrônico de Documentos Fiscais */
    chMDFe: string | number;
    /** Indicador de Reentrega */
    indReentrega?: '1' | 1;
    /** Informações das Unidades de Transporte (Carreta/Reboque/Vagão) — Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu. */
    infUnidTransp?: MDFeInfMDFeTranspInfUnidTransp[];
    /** Preenchido quando for transporte de produtos classificados pela ONU como perigosos. */
    peri?: MDFeInfMDFeTranspPeri[];
}

/** Informações dos Municípios de descarregamento */
export interface MDFeInfMunDescarga {
    /** Código do Município de Descarregamento */
    cMunDescarga: string | number;
    /** Nome do Município de Descarregamento */
    xMunDescarga: string;
    /** Conhecimentos de Tranporte - usar este grupo quando for prestador de serviço de transporte */
    infCTe?: MDFeInfCTe[];
    /** Nota Fiscal Eletronica */
    infNFe?: MDFeInfNFe[];
    /** Manifesto Eletrônico de Documentos Fiscais. Somente para modal Aquaviário (vide regras MOC) */
    infMDFeTransp?: MDFeInfMDFeTransp[];
}

/** Informações dos Documentos fiscais vinculados ao manifesto */
export interface MDFeInfDoc {
    /** Informações dos Municípios de descarregamento */
    infMunDescarga: MDFeInfMunDescarga[];
}

/** Informações do responsável pelo seguro da carga */
export interface MDFeInfResp {
    /** Responsável pelo seguro — Preencher com: 1- Emitente do MDF-e; 22 - Responsável pela contratação do serviço de transporte (contratante) Dados obrigatórios apenas no modal Rodoviário, depois da lei 11.442/07. Para os demais modais esta informação é opcional. */
    respSeg: '1' | 1 | '2' | 2;
    /** Número do CNPJ do responsável pelo seguro — Obrigatório apenas se responsável pelo seguro for (2) responsável pela contratação do transporte - pessoa jurídica */
    CNPJ?: string | number;
    /** Número do CPF do responsável pelo seguro — Obrigatório apenas se responsável pelo seguro for (2) responsável pela contratação do transporte - pessoa física */
    CPF?: string | number;
}

/** Informações da seguradora */
export interface MDFeInfSeg {
    /** Nome da Seguradora */
    xSeg: string;
    /** Número do CNPJ da seguradora — Obrigatório apenas se responsável pelo seguro for (2) responsável pela contratação do transporte - pessoa jurídica */
    CNPJ: string | number;
}

/** Informações de Seguro da Carga */
export interface MDFeSeg {
    /** Informações do responsável pelo seguro da carga */
    infResp: MDFeInfResp;
    /** Informações da seguradora */
    infSeg?: MDFeInfSeg;
    /** Número da Apólice — Obrigatório pela lei 11.442/07 (RCTRC) */
    nApol?: string;
    /** Número da Averbação — Informar as averbações do seguro */
    nAver?: string[];
}

/** Informações da localização de carregamento do MDF-e de carga lotação */
export interface MDFeInfLocalCarrega {
    /** CEP onde foi carregado o MDF-e — Informar zeros não significativos */
    CEP?: string | number;
    /** Latitude do ponto geográfico onde foi carregado o MDF-e */
    latitude?: string;
    /** Latitude do ponto geográfico onde foi carregado o MDF-e */
    longitude?: string;
}

/** Informações da localização de descarregamento do MDF-e de carga lotação */
export interface MDFeInfLocalDescarrega {
    /** CEP onde foi descarregado o MDF-e — Informar zeros não significativos */
    CEP?: string | number;
    /** Latitude do ponto geográfico onde foi descarregado o MDF-e */
    latitude?: string;
    /** Latitude do ponto geográfico onde foi descarregado o MDF-e */
    longitude?: string;
}

/** Informações da carga lotação. Informar somente quando MDF-e for de carga lotação */
export interface MDFeInfLotacao {
    /** Informações da localização de carregamento do MDF-e de carga lotação */
    infLocalCarrega: MDFeInfLocalCarrega;
    /** Informações da localização de descarregamento do MDF-e de carga lotação */
    infLocalDescarrega: MDFeInfLocalDescarrega;
}

/** Produto predominante — Informar a descrição do produto predominante, conforme o item de maior valor financeiro conforme Resolução ANTT n° 5.867 de 2020). */
export interface MDFeProdPred {
    /** Tipo de Carga — Conforme Resolução ANTT nº. 5.849/2019. 01-Granel sólido; 02-Granel líquido; 03-Frigorificada; 04-Conteinerizada; 05-Carga Geral; 06-Neogranel; 07-Perigosa (granel sólido); 08-Perigosa (granel líquido); 09-Perigosa (carga frigorificada); 10-Perigosa (conteinerizada); 11-Perigosa (carga geral). 12-Granel pressurizada */
    tpCarga: '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | 10 | '11' | 11 | '12' | 12;
    /** Descrição do produto */
    xProd: string;
    /** GTIN (Global Trade Item Number) do produto, antigo código EAN ou código de barras */
    cEAN?: string;
    /** Código NCM */
    NCM?: string | number;
    /** Informações da carga lotação. Informar somente quando MDF-e for de carga lotação */
    infLotacao?: MDFeInfLotacao;
}

/** Totalizadores da carga transportada e seus documentos fiscais */
export interface MDFeTot {
    /** Quantidade total de CT-e relacionados no Manifesto */
    qCTe?: string | number;
    /** Quantidade total de NF-e relacionadas no Manifesto */
    qNFe?: string | number;
    /** Quantidade total de MDF-e relacionados no Manifesto Aquaviário */
    qMDFe?: string | number;
    /** Valor total da carga / mercadorias transportadas */
    vCarga: string | number;
    /** Código da unidade de medida do Peso Bruto da Carga / Mercadorias transportadas — 01 – KG; 02 - TON */
    cUnid: '01' | '02';
    /** Peso Bruto Total da Carga / Mercadorias transportadas */
    qCarga: string | number;
}

/** Lacres do MDF-e — Preechimento opcional para os modais Rodoviário e Ferroviário */
export interface MDFeLacres {
    /** número do lacre */
    nLacre: string;
}

/** Autorizados para download do XML do DF-e — Informar CNPJ ou CPF. Preencher os zeros não significativos. */
export interface MDFeAutXML {
    /** CNPJ do autorizado — Informar zeros não significativos */
    CNPJ?: string | number;
    /** CPF do autorizado — Informar zeros não significativos */
    CPF?: string | number;
}

/** Informações Adicionais */
export interface MDFeInfAdic {
    /** Informações adicionais de interesse do Fisco — Norma referenciada, informações complementares, etc */
    infAdFisco?: string;
    /** Informações complementares de interesse do Contribuinte */
    infCpl?: string;
}

/** Informações do Responsável Técnico pela emissão do DF-e */
export interface MDFeInfRespTec {
    /** CNPJ da pessoa jurídica responsável técnica pelo sistema utilizado na emissão do documento fiscal eletrônico — Informar o CNPJ da pessoa jurídica desenvolvedora do sistema utilizado na emissão do documento fiscal eletrônico. */
    CNPJ: string | number;
    /** Nome da pessoa a ser contatada — Informar o nome da pessoa a ser contatada na empresa desenvolvedora do sistema utilizado na emissão do documento fiscal eletrônico. No caso de pessoa física, informar o respectivo nome. */
    xContato: string;
    /** Email da pessoa jurídica a ser contatada */
    email: string;
    /** Telefone da pessoa jurídica a ser contatada — Preencher com o Código DDD + número do telefone. */
    fone: string | number;
    /** Identificador do código de segurança do responsável técnico — Identificador do CSRT utilizado para geração do hash */
    idCSRT: string | number;
    /** Hash do token do código de segurança do responsável técnico — O hashCSRT é o resultado das funções SHA-1 e base64 do token CSRT fornecido pelo fisco + chave de acesso do DF-e. (Implementação em futura NT) Observação: 28 caracteres são representados no schema como 20 bytes do tipo base64Binary */
    hashCSRT: string;
}

/** Grupo de informações do pedido de emissão da Nota Fiscal Fácil */
export interface MDFeInfSolicNFF {
    /** Solicitação do pedido de emissão da NFF. — Será preenchido com a totalidade de campos informados no aplicativo emissor serializado. */
    xSolic: string;
}

/** Chave Publica no padrão XML RSA Key */
export interface MDFeRSAKeyValue {
    Modulus: string;
    Exponent: string;
}

/** Assinatura RSA do Emitente para DFe gerados por PAA */
export interface MDFePAASignature {
    /** Assinatura digital padrão RSA — Converter o atributo Id do DFe para array de bytes e assinar com a chave privada do RSA com algoritmo SHA1 gerando um valor no formato base64. */
    SignatureValue: string;
    /** Chave Publica no padrão XML RSA Key */
    RSAKeyValue: MDFeRSAKeyValue;
}

/** Grupo de Informação do Provedor de Assinatura e Autorização */
export interface MDFeInfPAA {
    /** CNPJ do Provedor de Assinatura e Autorização */
    CNPJPAA: string | number;
    /** Assinatura RSA do Emitente para DFe gerados por PAA */
    PAASignature: MDFePAASignature;
}

/** Informações do MDF-e */
export interface MDFeInfMDFe {
    /** Identificação do MDF-e */
    ide: MDFeIde;
    /** Identificação do Emitente do Manifesto */
    emit: MDFeEmit;
    /** Informações do modal */
    infModal: MDFeInfModal;
    /** Informações dos Documentos fiscais vinculados ao manifesto */
    infDoc: MDFeInfDoc;
    /** Informações de Seguro da Carga */
    seg?: MDFeSeg[];
    /** Produto predominante — Informar a descrição do produto predominante, conforme o item de maior valor financeiro conforme Resolução ANTT n° 5.867 de 2020). */
    prodPred?: MDFeProdPred;
    /** Totalizadores da carga transportada e seus documentos fiscais */
    tot: MDFeTot;
    /** Lacres do MDF-e — Preechimento opcional para os modais Rodoviário e Ferroviário */
    lacres?: MDFeLacres[];
    /** Autorizados para download do XML do DF-e — Informar CNPJ ou CPF. Preencher os zeros não significativos. */
    autXML?: MDFeAutXML[];
    /** Informações Adicionais */
    infAdic?: MDFeInfAdic;
    /** Informações do Responsável Técnico pela emissão do DF-e */
    infRespTec?: MDFeInfRespTec;
    /** Grupo de informações do pedido de emissão da Nota Fiscal Fácil */
    infSolicNFF?: MDFeInfSolicNFF;
    /** Grupo de Informação do Provedor de Assinatura e Autorização */
    infPAA?: MDFeInfPAA;
}

/** Informações suplementares do MDF-e */
export interface MDFeInfMDFeSupl {
    /** Texto com o QR-Code para consulta do MDF-e */
    qrCodMDFe: string;
}
