/*
 * This file is part of Treeunfe DFe.
 * 
 * Treeunfe DFe is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * Treeunfe DFe is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with Treeunfe DFe. If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Layout do DPS (Documento de Prestação de Serviços)
 * Similar ao LayoutNFe, mas para NFSe
 */
export interface LayoutDPS {
    /**
     * Informações do DPS
     */
    infDps: InfDPS;
    /**
     * Assinatura XML do DPS (gerada automaticamente)
     */
    Signature?: any;
}

/**
 * Informações do DPS
 */
export type InfDPS = {
    /**
     * Identificador único do DPS (gerado automaticamente)
     */
    Id?: string;
    /**
     * Tipo de ambiente: 1 - Produção; 2 - Homologação
     */
    tpAmb: 1 | 2;
    /**
        * Data e hora da emissão do DPS (formato UTC com offset: AAAA-MM-DDThh:mm:ss-03:00)
     */
    dhEmi: string;
    /**
     * Versão do aplicativo que gerou o DPS
     */
    verAplic: string;
    /**
     * Série do DPS
     */
    serie: string;
    /**
     * Número do DPS
     */
    nDPS: string;
    /**
        * Data de competência (AAAA-MM-DD)
     */
    dCompet: string;
    /**
     * Tipo de emitente: 1 - Prestador; 2 - Tomador; 3 - Intermediário
     */
    tpEmit: 1 | 2 | 3;
    /**
     * Código do município emissor (IBGE)
     */
    cLocEmi: string;
    /**
     * Informações do prestador
     */
    prest: InfoPrestador;
    /**
     * Informações do tomador (opcional)
     */
    toma?: InfoPessoa;
    /**
     * Informações do intermediário (opcional)
     */
    interm?: InfoPessoa;
    /**
     * Informações do serviço
     */
    serv: InfoServico;
    /**
     * Valores do serviço
     */
    valores: InfoValores;
    /**
     * Motivo de emissão pelo Tomador/Intermediário (opcional)
     */
    cMotivoEmisTI?: 1 | 2 | 3 | 4;
    /**
     * Finalidade de emissão da NFS-e: 0 - NFS-e regular (padrão 0).
     * Leiaute 1.02: fica no infDPS. No 1.01 ficava em IBSCBS.finNFSe (ainda aceito lá).
     */
    finNFSe?: 0;
    /**
     * Chave de acesso da NFSe rejeitada (opcional)
     */
    chNFSeRej?: string;
    /**
     * A respeito do destinatário dos serviços (padrão 0):
     * 0 - o destinatário é o próprio tomador/adquirente;
     * 1 - o destinatário não é o próprio adquirente.
     * Leiaute 1.02: fica no infDPS, logo depois de toma. No 1.01 ficava em IBSCBS.indDest (ainda aceito lá).
     */
    indDest?: 0 | 1;
    /**
     * Informações do destinatário (opcional, esperado quando indDest = 1).
     * Leiaute 1.02: fica no infDPS. No 1.01 ficava em IBSCBS.dest (ainda aceito lá).
     */
    dest?: InfoDestIBSCBS;
    /**
     * Informações de substituição (opcional)
     */
    subst?: InfoSubstituicao;
    /**
     * Informações de IBS/CBS declaradas pelo emitente (opcional - obrigatório
     * a partir da competência de corte da reforma tributária)
     */
    IBSCBS?: InfoIBSCBS;
};

/**
 * Informações de IBS/CBS declaradas pelo emitente (grupo IBSCBS da DPS,
 * TCRTCInfoIBSCBS no schema NFSe 1.01 e 1.02)
 */
export type InfoIBSCBS = {
    /**
     * @deprecated Leiaute 1.01. No 1.02 use infDps.finNFSe (este valor ainda é aceito como alternativa).
     */
    finNFSe?: 0;
    /**
     * Indica operação de uso ou consumo pessoal (art. 57): 0 - Não; 1 - Sim (opcional)
     */
    indFinal?: 0 | 1;
    /**
     * Código indicador da operação de fornecimento (6 dígitos), conforme tabela oficial
     * (obrigatório no leiaute 1.01, opcional no 1.02)
     */
    cIndOp?: string;
    /**
     * Tipo de operação com entes governamentais ou bens imóveis (opcional):
     * 1 - Fornecimento com pagamento posterior;
     * 2 - Recebimento do pagamento com fornecimento já realizado;
     * 3 - Fornecimento com pagamento já realizado;
     * 4 - Recebimento do pagamento com fornecimento posterior;
     * 5 - Fornecimento e recebimento do pagamento concomitantes
     */
    tpOper?: 1 | 2 | 3 | 4 | 5;
    /**
     * Chaves de acesso das NFS-e referenciadas (opcional, até 99 ocorrências)
     */
    gRefNFSe?: { refNFSe: string[] };
    /**
     * Tipo de ente governamental (opcional): 1 - União; 2 - Estado; 3 - Distrito Federal; 4 - Município
     */
    tpEnteGov?: 1 | 2 | 3 | 4;
    /**
     * @deprecated Leiaute 1.01. No 1.02 use infDps.indDest (este valor ainda é aceito como alternativa).
     */
    indDest?: 0 | 1;
    /**
     * @deprecated Leiaute 1.01. No 1.02 use infDps.dest (este valor ainda é aceito como alternativa).
     */
    dest?: InfoDestIBSCBS;
    /**
     * Informações de bem imóvel, exceto obra (opcional).
     * O formato mudou no leiaute 1.02 (InfoImovelIBSCBSLeiaute102); é enviado como informado.
     */
    imovel?: InfoImovelIBSCBS | InfoImovelIBSCBSLeiaute102;
    /**
     * Leiaute 1.02: bens móveis (NCM) envolvidos na operação (opcional, até 1000)
     */
    bensMoveis?: { cNCMBemMovel: string; xNCMBemMovel: string; qtdNCMBemMovel: number }[];
    /**
     * Leiaute 1.02: cobrança de condomínio (TCRTCInfoCondominios, opcional); enviado como informado, na ordem do schema
     */
    condominios?: any;
    /**
     * Valores do serviço prestado para IBS e CBS
     */
    valores: InfoValoresIBSCBS;
};

/**
 * Identificação básica de pessoa dentro do grupo IBSCBS (compartilhada por
 * dest e pelo fornecedor de gReeRepRes)
 */
export type IdentificacaoIBSCBS = {
    CNPJ?: string;
    CPF?: string;
    /**
     * Número de Identificação Fiscal emitido por administração tributária no exterior
     */
    NIF?: string;
    /**
     * Motivo para não informação do NIF: 0 - Não informado na nota de origem; 1 - Dispensado; 2 - Não exigência
     */
    cNaoNIF?: 0 | 1 | 2;
};

/**
 * Informações do destinatário do serviço (grupo dest do IBSCBS)
 */
export type InfoDestIBSCBS = IdentificacaoIBSCBS & {
    xNome: string;
    end?: Endereco;
    fone?: string;
    email?: string;
};

/**
 * Informações de bem imóvel do IBSCBS (grupo imovel) - exige cCIB ou end
 */
export type InfoImovelIBSCBS = {
    /**
     * Inscrição imobiliária fiscal (opcional)
     */
    inscImobFisc?: string;
    /**
     * Código do Cadastro Imobiliário Brasileiro
     */
    cCIB?: string;
    /**
     * Endereço da obra do serviço prestado
     */
    end?: EnderecoObraIBSCBS;
};

/**
 * Bem imóvel do IBSCBS no leiaute 1.02 (TCRTCInfoImovel). Enviado como informado:
 * mantenha os campos na ordem do schema.
 */
export type InfoImovelIBSCBSLeiaute102 = {
    cMun: string;
    gLocacao?: {
        pCopropriedade: number;
        vTotOper: number;
        vDescIncondTot?: number;
        vDescCondTot?: number;
        dVencOrig?: string;
    };
    gUnidImob?: {
        inscImobFisc?: string;
        cCIB?: string;
        end?: { CEP: string; xLgr: string; nro: string; xCpl?: string; xBairro?: string };
        gAjusteBCLocImoveis?: { tpAjusteBCLocImoveis: string; xTpAjusteBCLocImoveis?: string; vAjusteBCLocImoveis: number }[];
    }[];
};

/**
 * Endereço do imóvel do IBSCBS (TCEnderObraEvento) - exige CEP (nacional) ou endExt (exterior)
 */
export type EnderecoObraIBSCBS = {
    CEP?: string;
    endExt?: any;
    xLgr: string;
    nro: string;
    xCpl?: string;
    xBairro: string;
};

/**
 * Documento fiscal eletrônico do Repositório Nacional (TCRTCListaDocDFe)
 */
export type DocumentoFiscalEletronicoReferenciado = {
    tipoChaveDFe: 1 | 2 | 3 | 9;
    /**
     * Obrigatório apenas quando tipoChaveDFe = 9 (Outro)
     */
    xTipoChaveDFe?: string;
    chaveDFe: string;
};

/**
 * Documento fiscal fora do Repositório Nacional (TCRTCListaDocFiscalOutro)
 */
export type DocumentoFiscalOutroReferenciado = {
    cMunDocFiscal: string;
    nDocFiscal: string;
    xDocFiscal: string;
};

/**
 * Documento não fiscal (TCRTCListaDocOutro)
 */
export type DocumentoOutroReferenciado = {
    nDoc: string;
    xDoc: string;
};

export type FornecedorReeRepRes = IdentificacaoIBSCBS & {
    xNome: string;
};

/**
 * Documento referenciado num reembolso, repasse ou ressarcimento de valores
 * já tributados por terceiros (TCRTCListaDoc) - exige exatamente uma das
 * três formas de identificar o documento: dFeNacional, docFiscalOutro ou docOutro
 */
export type DocumentoReeRepRes = {
    dFeNacional?: DocumentoFiscalEletronicoReferenciado;
    docFiscalOutro?: DocumentoFiscalOutroReferenciado;
    docOutro?: DocumentoOutroReferenciado;
    fornec?: FornecedorReeRepRes;
    dtEmiDoc: string;
    dtCompDoc: string;
    /**
     * 01 - Reembolso; 02 - Repasse; 03 - Ressarcimento; 04 - Complementação; 99 - Outros
     */
    tpReeRepRes: '01' | '02' | '03' | '04' | '99';
    /**
     * Obrigatório apenas quando tpReeRepRes = 99 (Outros)
     */
    xTpReeRepRes?: string;
    vlrReeRepRes: number;
};

/**
 * Valores do serviço prestado para IBS/CBS (grupo valores do IBSCBS)
 */
export type InfoValoresIBSCBS = {
    /**
     * Reembolso/repasse/ressarcimento de valores já tributados por terceiros
     * (opcional, até 1000 ocorrências). Só no leiaute 1.01: no 1.02 os
     * documentos vão para infDps.valores.vAjusteBC.documentos.
     */
    gReeRepRes?: { documentos: DocumentoReeRepRes[] };
    /**
     * Tributos relacionados ao IBS e à CBS
     */
    trib: InfoTributosIBSCBS;
};

export type InfoTributosIBSCBS = {
    gIBSCBS: InfoSitClasIBSCBS;
};

/**
 * Situação e classificação tributária do IBS e da CBS (grupo gIBSCBS).
 * No leiaute 1.02 o CST e o cClassTrib saem no grupo trib (fora de gIBSCBS);
 * a lib faz essa montagem, a entrada é a mesma nos dois leiautes.
 */
export type InfoSitClasIBSCBS = {
    /**
     * Código de Classificação Tributária do IBS e da CBS (6 dígitos).
     * O Código de Situação Tributária (CST) NÃO é informado à parte: são
     * sempre os 3 primeiros dígitos do cClassTrib (regra de negócio 627 do
     * SEFIN Nacional) - é derivado automaticamente ao montar o XML, pra
     * nunca gerar um par CST/cClassTrib inconsistente.
     */
    cClassTrib: string;
    /**
     * Código e classificação do crédito presumido (2 dígitos, opcional)
     */
    cCredPres?: string;
    /**
     * Tributação regular (opcional). CSTReg também é derivado do cClassTribReg.
     */
    gTribRegular?: { cClassTribReg: string };
    /**
     * Diferimento para IBS e CBS (opcional)
     */
    gDif?: {
        pDifUF: number;
        pDifMun: number;
        pDifCBS: number;
    };
};

/**
 * Informações do prestador
 */
export type InfoPrestador = {
    /**
     * CNPJ ou CPF ou NIF
     */
    CNPJ?: string;
    CPF?: string;
    NIF?: string;
    cNaoNIF?: 0 | 1 | 2;
    /**
     * CAEPF (opcional)
     */
    CAEPF?: string;
    /**
     * Inscrição Municipal (opcional)
     */
    IM?: string;
    /**
     * Nome/Razão Social (opcional)
     */
    xNome?: string;
    /**
     * Endereço (opcional)
     */
    end?: Endereco;
    /**
     * Telefone (opcional)
     */
    fone?: string;
    /**
     * E-mail (opcional)
     */
    email?: string;
    /**
     * Regime de tributação
     */
    regTrib: RegTrib;
};

/**
 * Informações de pessoa (tomador/intermediário)
 */
export type InfoPessoa = {
    /**
     * CNPJ ou CPF ou NIF
     */
    CNPJ?: string;
    CPF?: string;
    NIF?: string;
    cNaoNIF?: 0 | 1 | 2;
    /**
     * CAEPF (opcional)
     */
    CAEPF?: string;
    /**
     * Inscrição Municipal (opcional)
     */
    IM?: string;
    /**
     * Nome/Razão Social (obrigatório no leiaute 1.01, opcional no 1.02)
     */
    xNome?: string;
    /**
     * Endereço (opcional)
     */
    end?: Endereco;
    /**
     * Telefone (opcional)
     */
    fone?: string;
    /**
     * E-mail (opcional)
     */
    email?: string;
};

/**
 * Endereço
 */
export type Endereco = {
    /**
     * Endereço nacional ou exterior
     */
    endNac?: EnderecoNacional;
    endExt?: any;
    /**
     * Logradouro
     */
    xLgr: string;
    /**
     * Número
     */
    nro: string;
    /**
     * Complemento (opcional)
     */
    xCpl?: string;
    /**
     * Bairro
     */
    xBairro: string;
};

/**
 * Endereço nacional
 */
export type EnderecoNacional = {
    /**
     * Código do município (IBGE)
     */
    cMun: string;
    /**
     * CEP
     */
    CEP: string;
    /**
     * UF (opcional - não deve ser informado conforme schema NFSe)
     */
    UF?: string;
};

/**
 * Regime de tributação
 */
export type RegTrib = {
    /**
     * Situação perante o Simples Nacional:
     * 1 - Não Optante;
     * 2 - Optante - Microempreendedor Individual (MEI);
     * 3 - Optante - Microempresa ou Empresa de Pequeno Porte (ME/EPP)
     */
    opSimpNac: 1 | 2 | 3;
    /**
     * Regime de apuração do Simples Nacional (opcional)
     */
    regApTribSN?: 1 | 2 | 3;
    /**
     * Regime especial de tributação: 0 - Nenhum; 1-9 - Outros
     */
    regEspTrib: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 9;
};

/**
 * Informações do serviço
 */
export type InfoServico = {
    /**
     * Local da prestação do serviço (obrigatório - primeiro elemento)
     */
    locPrest: LocPrest;
    /**
     * Código do serviço prestado (obrigatório - segundo elemento)
     */
    cServ: CServ;
    /**
     * Comércio exterior (opcional)
     */
    comExt?: ComExterior;
    /**
     * Informações de obra (opcional)
     */
    obra?: any;
    /**
     * Atividade de evento (opcional)
     */
    atvEvento?: any;
    /**
     * Informações complementares (opcional)
     */
    infoCompl?: any;
};

/**
 * Local da prestação do serviço
 */
export type LocPrest = {
    /**
     * Código do município onde o serviço foi prestado (IBGE) - OU
     */
    cLocPrestacao?: string;
    /**
     * Código do país onde o serviço foi prestado (ISO) - OU
     */
    cPaisPrestacao?: string;
};

/**
 * Código do serviço prestado
 */
export type CServ = {
    /**
     * Código de tributação nacional do ISSQN (6 dígitos: 2 Item + 2 Subitem + 2 Desdobro)
     */
    cTribNac: string;
    /**
     * Código de tributação municipal do ISSQN (opcional)
     */
    cTribMun?: string;
    /**
     * Código NBS (opcional)
     */
    cNBS?: string;
    /**
     * Código interno do contribuinte (opcional)
     */
    cIntContrib?: string;
    /**
     * Descrição completa do serviço prestado (no leiaute 1.02 vai para o fim do cServ; a lib ordena)
     */
    xDescServ: string;
};

/**
 * Comércio exterior
 */
export type ComExterior = {
    /**
     * Modo de prestação: 0 - Desconhecido; 1 - Transfronteiriço; 2 - Consumo no Brasil; 3 - Presença física no exterior
     */
    mdPrestacao: 0 | 1 | 2 | 3;
    /**
     * Outras informações (opcional), enviadas como informadas: mantenha a ordem do schema.
     * Leiaute 1.02: vServMoeda, nDI e nRE saíram; entram nFatura, vFatura, nDUIMP, nDUE e nContCambio.
     */
    [key: string]: any;
};

/**
 * Informações de valores
 */
export type InfoValores = {
    /**
     * Valores do serviço prestado (obrigatório - primeiro elemento)
     */
    vServPrest: VServPrest;
    /**
     * Descontos condicionados e incondicionados (opcional)
     */
    vDescCondIncond?: VDescCondIncond;
    /**
     * Dedução/redução (opcional). Só no leiaute 1.01: no 1.02 use vAjusteBC.
     */
    vDedRed?: any;
    /**
     * Leiaute 1.02: ajustes da base de cálculo do ISSQN e do IBS/CBS (opcional, substitui vDedRed)
     */
    vAjusteBC?: InfoAjusteBC;
    /**
     * Tributação (obrigatório no leiaute 1.01, opcional no 1.02)
     */
    trib?: InfoTributacao;
};

/**
 * Ajustes da base de cálculo (TCInfoAjusteBC, leiaute 1.02). Enviado como
 * informado: mantenha os campos na ordem do schema.
 */
export type InfoAjusteBC = {
    /**
     * Percentual ou valor do ajuste da BC do ISSQN (no máximo um dos dois)
     */
    pAjusteBCISSQN?: number;
    vAjusteBCISSQN?: number;
    /**
     * Documentos que fundamentam o ajuste (até 1000)
     */
    documentos?: { docAjusteBC: DocumentoAjusteBC[] };
    /**
     * Ajuste da BC do IBS/CBS em comércio exterior (aceita valor negativo)
     */
    vAjusteBCIBSCBSComExt?: number;
};

/**
 * Documento de ajuste da base de cálculo (TCDocAjusteBC, leiaute 1.02) - exige
 * exatamente um de dFeNacional, docFiscalOutro ou docOutro
 */
export type DocumentoAjusteBC = {
    tpAjusteBC: string;
    xTpAjusteBC?: string;
    vTotDoc: number;
    vAjusteAplic: number;
    dtEmiDoc?: string;
    dtCompDoc?: string;
    dFeNacional?: DocumentoFiscalEletronicoReferenciado;
    docFiscalOutro?: DocumentoFiscalOutroReferenciado;
    docOutro?: DocumentoOutroReferenciado;
    fornec?: InfoPessoa;
};

/**
 * Valores do serviço prestado
 */
export type VServPrest = {
    /**
     * Valor recebido pelo intermediário (opcional)
     */
    vReceb?: number;
    /**
     * Valor dos serviços em R$ (obrigatório)
     */
    vServ: number;
};

/**
 * Descontos condicionados e incondicionados
 */
export type VDescCondIncond = {
    /**
     * Valor do desconto incondicionado (opcional)
     */
    vDescIncond?: number;
    /**
     * Valor do desconto condicionado (opcional)
     */
    vDescCond?: number;
};

/**
 * Informações de tributação
 */
export type InfoTributacao = {
    /**
     * Tributação municipal (obrigatório)
     */
    tribMun: TribMunicipal;
    /**
     * Tributação federal (opcional)
     */
    tribFed?: any;
    /**
     * Totais de tributos (obrigatório)
     */
    totTrib: any;
};

/**
 * Tributação municipal
 */
export type TribMunicipal = {
    /**
     * Tributação do ISSQN: 1 - Operação tributável; 2 - Imunidade; 3 - Exportação; 4 - Não Incidência
     */
    tribISSQN: 1 | 2 | 3 | 4;
    /**
     * Código do país de resultado (opcional)
     */
    cPaisResult?: string;
    /**
     * Tipo de imunidade (opcional)
     */
    tpImunidade?: number;
    /**
     * Exigibilidade suspensa (opcional)
     */
    exigSusp?: any;
    /**
     * Benefício municipal (opcional)
     */
    BM?: any;
    /**
     * Tipo de retenção do ISSQN: 1 - Não Retido; 2 - Retido pelo Tomador; 3 - Retido pelo Intermediário (obrigatório)
     */
    tpRetISSQN: 1 | 2 | 3;
    /**
     * Alíquota do ISSQN (%) (opcional)
     */
    pAliq?: number;
};


/**
 * Informações de substituição
 */
export type InfoSubstituicao = {
    /**
     * Chave de acesso da NFSe a ser substituída
     */
    chSubstda: string;
    /**
     * Código do motivo da substituição
     */
    cMotivo: string;
    /**
     * Descrição do motivo (opcional)
     */
    xMotivo?: string;
};
