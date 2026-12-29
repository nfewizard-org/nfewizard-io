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
import { XmlBuilder, Environment, Utility, logger, XmlParser, BaseNFSe } from '@nfewizard/shared';
import { GerarConsultaImpl, NFSeAutorizacaoServiceImpl, SaveFilesImpl, GenericObject, LayoutDPS, LayoutNFSe, NFSe, NFSeAutorizacaoResponse, NFSeConfig } from '@nfewizard/types';
import { AxiosInstance } from 'axios';
import { Buffer } from 'buffer';
import { gunzipSync, gzipSync } from 'zlib';

type NFSeErrorDetail = {
    codigo?: string;
    descricao?: string;
    complemento?: string;
    statusHttp?: number;
    raw?: any;
};

type NFSeError = Error & {
    nfseErrorDetail?: NFSeErrorDetail;
};

class NFSeAutorizacaoService extends BaseNFSe implements NFSeAutorizacaoServiceImpl {
    private dpsXmlGZipB64: string = '';
    private dpsXmlAssinadoConsulta: string = '';

    private static readonly BRASILIA_OFFSET_MINUTES = 180;

    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, 'NFSe_Autorizacao', axios, saveFiles, gerarConsulta);
    }

    /**
     * Gera o ID do DPS conforme regra do schema:
     * "DPS" + Cód.Mun (7) + Tipo de Inscrição Federal (1) + Inscrição Federal (14) + Série DPS (5) + Núm. DPS (15)
     * Total: 45 caracteres
     * 
     * Tipo de Inscrição: 1 = CNPJ, 2 = CPF
     */
    private gerarIdDPS(dps: LayoutDPS): string {
        // Código do município (7 dígitos)
        const cLocEmi = dps.infDps.cLocEmi.replace(/\D/g, '').padStart(7, '0').substring(0, 7);

        // Tipo de inscrição e número
        // IMPORTANTE: tpInscFed: 1 = CPF, 2 = CNPJ (invertido do que parece lógico!)
        const prestador = dps.infDps.prest;
        let tipoInscricao: string;
        let inscricaoFederal: string;

        if (prestador.CNPJ) {
            tipoInscricao = '2'; // CNPJ = 2
            inscricaoFederal = prestador.CNPJ.replace(/[^0-9A-Za-z]/g, '').toUpperCase().padStart(14, '0').substring(0, 14);
        } else if (prestador.CPF) {
            tipoInscricao = '1'; // CPF = 1
            inscricaoFederal = prestador.CPF.replace(/\D/g, '').padStart(14, '0').substring(0, 14);
        } else {
            // Fallback: assume CNPJ se não houver nenhum
            tipoInscricao = '2';
            inscricaoFederal = '0'.repeat(14);
        }

        // Série DPS (5 dígitos) - apenas números, se houver letras, converte para números
        // O schema permite até 5 dígitos, mas o ID precisa ter exatamente 5 dígitos com zeros à esquerda
        const serieOriginal = dps.infDps.serie.replace(/\D/g, '');
        const serie = serieOriginal.padStart(5, '0').substring(0, 5);

        // Número DPS (15 dígitos)
        // IMPORTANTE: O schema TSNumDPS não permite números que começam com zero (pattern: [1-9]{1}[0-9]{0,14})
        // Mas o ID precisa ter exatamente 15 dígitos. O servidor faz o padding ao validar.
        // Usamos o valor original sem padding para o XML, mas com padding para o ID
        const nDPSOriginal = dps.infDps.nDPS.replace(/\D/g, '');
        // Garante que não comece com zero (conforme schema) e depois adiciona zeros à esquerda para o ID
        const nDPS = nDPSOriginal.padStart(15, '0').substring(0, 15);

        const idDPS = `DPS${cLocEmi}${tipoInscricao}${inscricaoFederal}${serie}${nDPS}`;

        // Log detalhado para debug
        logger.info('Gerando ID do DPS', {
            context: 'NFSeAutorizacaoService',
            valores: {
                cLocEmi: dps.infDps.cLocEmi,
                cLocEmiFormatado: cLocEmi,
                tipoInscricao,
                inscricaoFederal,
                serieOriginal: dps.infDps.serie,
                serieFormatada: serie,
                nDPSOriginal: dps.infDps.nDPS,
                nDPSFormatado: nDPS,
                idDPS,
                tamanho: idDPS.length
            }
        });

        // Validação: deve ter exatamente 45 caracteres
        if (idDPS.length !== 45) {
            throw new Error(`ID do DPS deve ter 45 caracteres, mas tem ${idDPS.length}: ${idDPS}`);
        }

        return idDPS;
    }

    private formatarDataHoraBrasilia(dataHora: string): string {
        const data = new Date(dataHora);

        if (Number.isNaN(data.getTime())) {
            return dataHora;
        }

        const brasilia = new Date(data.getTime() - (NFSeAutorizacaoService.BRASILIA_OFFSET_MINUTES * 60 * 1000));
        const ano = brasilia.getUTCFullYear();
        const mes = String(brasilia.getUTCMonth() + 1).padStart(2, '0');
        const dia = String(brasilia.getUTCDate()).padStart(2, '0');
        const hora = String(brasilia.getUTCHours()).padStart(2, '0');
        const minuto = String(brasilia.getUTCMinutes()).padStart(2, '0');
        const segundo = String(brasilia.getUTCSeconds()).padStart(2, '0');

        return `${ano}-${mes}-${dia}T${hora}:${minuto}:${segundo}-03:00`;
    }

    private formatarDataCompetencia(dataCompetencia: string): string {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dataCompetencia)) {
            return dataCompetencia;
        }

        if (/^\d{8}$/.test(dataCompetencia)) {
            return `${dataCompetencia.slice(0, 4)}-${dataCompetencia.slice(4, 6)}-${dataCompetencia.slice(6, 8)}`;
        }

        const data = new Date(dataCompetencia);

        if (Number.isNaN(data.getTime())) {
            return dataCompetencia;
        }

        const brasilia = new Date(data.getTime() - (NFSeAutorizacaoService.BRASILIA_OFFSET_MINUTES * 60 * 1000));
        const ano = brasilia.getUTCFullYear();
        const mes = String(brasilia.getUTCMonth() + 1).padStart(2, '0');
        const dia = String(brasilia.getUTCDate()).padStart(2, '0');

        return `${ano}-${mes}-${dia}`;
    }

    private normalizarEnderecoNacional(endNac: any): any {
        if (!endNac) {
            return endNac;
        }

        const enderecoNormalizado: any = {
            cMun: endNac.cMun,
            CEP: endNac.CEP,
        };

        if (endNac.UF) {
            enderecoNormalizado.UF = endNac.UF;
        }

        return enderecoNormalizado;
    }

    private normalizarEndereco(endereco: any): any {
        if (!endereco) {
            return endereco;
        }

        const enderecoNormalizado: any = {};

        if (endereco.endNac) {
            enderecoNormalizado.endNac = this.normalizarEnderecoNacional(endereco.endNac);
        }

        if (endereco.endExt) {
            enderecoNormalizado.endExt = endereco.endExt;
        }

        enderecoNormalizado.xLgr = endereco.xLgr;
        enderecoNormalizado.nro = endereco.nro;

        if (endereco.xCpl) {
            enderecoNormalizado.xCpl = endereco.xCpl;
        }

        enderecoNormalizado.xBairro = endereco.xBairro;

        return enderecoNormalizado;
    }

    private normalizarServico(servico: any, versao: string): any {
        const servicoNormalizado: any = {
            locPrest: servico.locPrest,
            cServ: {
                cTribNac: servico.cServ.cTribNac,
            },
        };

        if (servico.cServ.cTribMun) {
            servicoNormalizado.cServ.cTribMun = servico.cServ.cTribMun;
        }

        // No leiaute 1.02 o xDescServ passa para o fim do cServ
        if (versao === '1.01') {
            servicoNormalizado.cServ.xDescServ = servico.cServ.xDescServ;
        }

        if (servico.cServ.cNBS) {
            servicoNormalizado.cServ.cNBS = servico.cServ.cNBS;
        }

        if (servico.cServ.cIntContrib) {
            servicoNormalizado.cServ.cIntContrib = servico.cServ.cIntContrib;
        }

        if (versao !== '1.01') {
            servicoNormalizado.cServ.xDescServ = servico.cServ.xDescServ;
        }

        if (servico.comExt) {
            servicoNormalizado.comExt = servico.comExt;
        }

        if (servico.obra) {
            servicoNormalizado.obra = servico.obra;
        }

        if (servico.atvEvento) {
            servicoNormalizado.atvEvento = servico.atvEvento;
        }

        if (servico.infoCompl) {
            servicoNormalizado.infoCompl = servico.infoCompl;
        }

        return servicoNormalizado;
    }

    /**
     * O Código de Situação Tributária (CST) nunca é informado à parte: são
     * sempre os 3 primeiros dígitos do cClassTrib (regra de negócio 627 do
     * SEFIN Nacional). Deriva aqui pra nunca gerar um par CST/cClassTrib
     * inconsistente.
     */
    private derivarCstDoClassTrib(cClassTrib: string): string {
        return cClassTrib.slice(0, 3);
    }

    private normalizarSituacaoTributariaIBSCBS(gIBSCBS: any): any {
        const situacaoNormalizada: any = {
            CST: this.derivarCstDoClassTrib(gIBSCBS.cClassTrib),
            cClassTrib: gIBSCBS.cClassTrib,
        };

        if (gIBSCBS.cCredPres) {
            situacaoNormalizada.cCredPres = gIBSCBS.cCredPres;
        }

        if (gIBSCBS.gTribRegular) {
            situacaoNormalizada.gTribRegular = {
                CSTReg: this.derivarCstDoClassTrib(gIBSCBS.gTribRegular.cClassTribReg),
                cClassTribReg: gIBSCBS.gTribRegular.cClassTribReg,
            };
        }

        if (gIBSCBS.gDif) {
            situacaoNormalizada.gDif = gIBSCBS.gDif;
        }

        return situacaoNormalizada;
    }

    private normalizarDocumentoReeRepRes(doc: any): any {
        const documentoNormalizado: any = {};

        if (doc.dFeNacional) {
            documentoNormalizado.dFeNacional = doc.dFeNacional;
        } else if (doc.docFiscalOutro) {
            documentoNormalizado.docFiscalOutro = doc.docFiscalOutro;
        } else if (doc.docOutro) {
            documentoNormalizado.docOutro = doc.docOutro;
        } else {
            throw new Error('IBSCBS.valores.gReeRepRes: cada documento precisa informar dFeNacional, docFiscalOutro ou docOutro.');
        }

        if (doc.fornec) {
            documentoNormalizado.fornec = {
                ...doc.fornec,
            };
        }

        documentoNormalizado.dtEmiDoc = doc.dtEmiDoc;
        documentoNormalizado.dtCompDoc = doc.dtCompDoc;
        documentoNormalizado.tpReeRepRes = doc.tpReeRepRes;

        if (doc.xTpReeRepRes) {
            documentoNormalizado.xTpReeRepRes = doc.xTpReeRepRes;
        }

        documentoNormalizado.vlrReeRepRes = doc.vlrReeRepRes;

        return documentoNormalizado;
    }

    private normalizarIBSCBS(ibscbs: any): any {
        if (!ibscbs) {
            return ibscbs;
        }

        const ibscbsNormalizado: any = {
            finNFSe: ibscbs.finNFSe,
        };

        if (ibscbs.indFinal !== undefined) {
            ibscbsNormalizado.indFinal = ibscbs.indFinal;
        }

        ibscbsNormalizado.cIndOp = ibscbs.cIndOp;

        if (ibscbs.tpOper !== undefined) {
            ibscbsNormalizado.tpOper = ibscbs.tpOper;
        }

        if (ibscbs.gRefNFSe) {
            ibscbsNormalizado.gRefNFSe = ibscbs.gRefNFSe;
        }

        if (ibscbs.tpEnteGov !== undefined) {
            ibscbsNormalizado.tpEnteGov = ibscbs.tpEnteGov;
        }

        ibscbsNormalizado.indDest = ibscbs.indDest;

        if (ibscbs.dest) {
            ibscbsNormalizado.dest = this.normalizarPessoa(ibscbs.dest);
        }

        if (ibscbs.imovel) {
            ibscbsNormalizado.imovel = ibscbs.imovel;
        }

        const valoresNormalizados: any = {};

        if (ibscbs.valores?.gReeRepRes?.documentos?.length) {
            valoresNormalizados.gReeRepRes = {
                documentos: ibscbs.valores.gReeRepRes.documentos.map((doc: any) => this.normalizarDocumentoReeRepRes(doc)),
            };
        }

        valoresNormalizados.trib = {
            gIBSCBS: this.normalizarSituacaoTributariaIBSCBS(ibscbs.valores.trib.gIBSCBS),
        };

        ibscbsNormalizado.valores = valoresNormalizados;

        return ibscbsNormalizado;
    }

    private normalizarPessoa(pessoa: any): any {
        const pessoaNormalizada: any = {
            ...pessoa,
        };

        if (pessoa.end) {
            pessoaNormalizada.end = this.normalizarEndereco(pessoa.end);
        }

        return pessoaNormalizada;
    }

    private normalizarAjusteBC(ajuste: any): any {
        const ajusteNormalizado: any = {};

        if (ajuste.pAjusteBCISSQN !== undefined) {
            ajusteNormalizado.pAjusteBCISSQN = ajuste.pAjusteBCISSQN;
        } else if (ajuste.vAjusteBCISSQN !== undefined) {
            ajusteNormalizado.vAjusteBCISSQN = ajuste.vAjusteBCISSQN;
        }

        if (ajuste.documentos?.docAjusteBC?.length) {
            ajusteNormalizado.documentos = {
                docAjusteBC: ajuste.documentos.docAjusteBC.map((doc: any) => this.normalizarDocumentoAjusteBC(doc)),
            };
        }

        if (ajuste.vAjusteBCIBSCBSComExt !== undefined) {
            ajusteNormalizado.vAjusteBCIBSCBSComExt = ajuste.vAjusteBCIBSCBSComExt;
        }

        return ajusteNormalizado;
    }

    private normalizarDocumentoAjusteBC(doc: any): any {
        const documentoNormalizado: any = {
            tpAjusteBC: doc.tpAjusteBC,
        };

        for (const campo of ['xTpAjusteBC', 'vTotDoc', 'vAjusteAplic', 'dtEmiDoc', 'dtCompDoc']) {
            if (doc[campo] !== undefined) {
                documentoNormalizado[campo] = doc[campo];
            }
        }

        if (doc.dFeNacional) {
            documentoNormalizado.dFeNacional = doc.dFeNacional;
        } else if (doc.docFiscalOutro) {
            documentoNormalizado.docFiscalOutro = doc.docFiscalOutro;
        } else if (doc.docOutro) {
            documentoNormalizado.docOutro = doc.docOutro;
        } else {
            throw new Error('valores.vAjusteBC.documentos: cada documento precisa informar dFeNacional, docFiscalOutro ou docOutro.');
        }

        if (doc.fornec) {
            documentoNormalizado.fornec = this.normalizarPessoa(doc.fornec);
        }

        return documentoNormalizado;
    }

    /**
     * Grupo valores do infDPS no leiaute 1.02: vDedRed foi substituído por vAjusteBC (NT SE/CGNFS-e 009)
     */
    private normalizarValores(valores: any): any {
        if (valores.vDedRed) {
            throw new Error('valores.vDedRed não existe no leiaute 1.02 (NT SE/CGNFS-e 009): informe a dedução/redução em valores.vAjusteBC.');
        }

        const valoresNormalizados: any = {
            vServPrest: valores.vServPrest,
        };

        if (valores.vDescCondIncond) {
            valoresNormalizados.vDescCondIncond = valores.vDescCondIncond;
        }

        if (valores.vAjusteBC) {
            valoresNormalizados.vAjusteBC = this.normalizarAjusteBC(valores.vAjusteBC);
        }

        if (valores.trib) {
            valoresNormalizados.trib = valores.trib;
        }

        return valoresNormalizados;
    }

    /**
     * Grupo IBSCBS no leiaute 1.02 (NT SE/CGNFS-e 009): finNFSe, indDest e dest
     * vão para o infDPS, CST/cClassTrib sobem de gIBSCBS para trib e o
     * gReeRepRes deixa de existir (os documentos vão para valores.vAjusteBC).
     */
    private normalizarIBSCBSLeiaute102(ibscbs: any): any {
        if (ibscbs.valores?.gReeRepRes) {
            throw new Error('IBSCBS.valores.gReeRepRes não existe no leiaute 1.02 (NT SE/CGNFS-e 009): informe os documentos em valores.vAjusteBC.documentos.');
        }

        const ibscbsNormalizado: any = {};

        for (const campo of ['indFinal', 'cIndOp', 'tpOper', 'gRefNFSe', 'tpEnteGov', 'imovel', 'bensMoveis', 'condominios']) {
            if (ibscbs[campo] !== undefined) {
                ibscbsNormalizado[campo] = ibscbs[campo];
            }
        }

        const { CST, cClassTrib, ...gIBSCBS } = this.normalizarSituacaoTributariaIBSCBS(ibscbs.valores.trib.gIBSCBS);
        const trib: any = { CST, cClassTrib };

        if (Object.keys(gIBSCBS).length > 0) {
            trib.gIBSCBS = gIBSCBS;
        }

        ibscbsNormalizado.valores = { trib };

        return ibscbsNormalizado;
    }

    private normalizarInfDps(infDps: any, ambiente: number, versao: string): any {
        const dhEmi = this.formatarDataHoraBrasilia(infDps.dhEmi);
        const dCompet = this.formatarDataCompetencia(infDps.dCompet);

        if (dCompet > dhEmi.slice(0, 10)) {
            throw new Error(`dCompet deve ser no mesmo dia ou anterior a dhEmi no fuso de Brasília. dhEmi=${dhEmi}, dCompet=${dCompet}`);
        }

        const infDpsNormalizado: any = {
            tpAmb: ambiente,
            dhEmi,
            verAplic: infDps.verAplic,
            serie: infDps.serie,
            nDPS: infDps.nDPS,
            dCompet,
            tpEmit: infDps.tpEmit,
        };

        if (infDps.cMotivoEmisTI) {
            infDpsNormalizado.cMotivoEmisTI = infDps.cMotivoEmisTI;
        }

        // finNFSe, indDest e dest ficavam no IBSCBS até o leiaute 1.01 e estão no infDPS a partir do 1.02.
        // Aceita os dois lugares na entrada, para quem já monta o objeto no formato antigo.
        const leiaute102 = versao !== '1.01';
        const finNFSe = infDps.finNFSe ?? infDps.IBSCBS?.finNFSe ?? 0;
        const indDest = infDps.indDest ?? infDps.IBSCBS?.indDest ?? 0;
        const dest = infDps.dest ?? infDps.IBSCBS?.dest;

        if (leiaute102) {
            infDpsNormalizado.finNFSe = finNFSe;
        }

        if (infDps.chNFSeRej) {
            infDpsNormalizado.chNFSeRej = infDps.chNFSeRej;
        }

        infDpsNormalizado.cLocEmi = infDps.cLocEmi;

        if (infDps.subst) {
            infDpsNormalizado.subst = infDps.subst;
        }

        infDpsNormalizado.prest = {
            ...infDps.prest,
        };

        if (infDps.prest?.end) {
            infDpsNormalizado.prest.end = this.normalizarEndereco(infDps.prest.end);
        }

        if (infDps.toma) {
            infDpsNormalizado.toma = this.normalizarPessoa(infDps.toma);
        }

        if (leiaute102) {
            infDpsNormalizado.indDest = indDest;

            if (dest) {
                infDpsNormalizado.dest = this.normalizarPessoa(dest);
            }
        }

        if (infDps.interm) {
            infDpsNormalizado.interm = this.normalizarPessoa(infDps.interm);
        }

        infDpsNormalizado.serv = this.normalizarServico(infDps.serv, versao);
        infDpsNormalizado.valores = leiaute102 ? this.normalizarValores(infDps.valores) : infDps.valores;

        if (infDps.IBSCBS) {
            infDpsNormalizado.IBSCBS = leiaute102
                ? this.normalizarIBSCBSLeiaute102(infDps.IBSCBS)
                : this.normalizarIBSCBS({ ...infDps.IBSCBS, finNFSe, indDest, dest });
        }

        return infDpsNormalizado;
    }

    /**
     * Monta o XML do DPS a partir do objeto JSON
     */
    private gerarXmlDPS(dps: LayoutDPS): string {
        const config = this.environment.getConfig() as unknown as NFSeConfig;
        const ambiente = config.nfse.ambiente || 2;
        const versao = this.getVersaoLeiaute();

        // Gera o ID do DPS se não foi fornecido
        const idDPS = dps.infDps.Id || this.gerarIdDPS(dps);

        // Monta o objeto XML com a estrutura correta e com a ordem exigida pelo schema.
        const infDPSObject: any = this.normalizarInfDps(dps.infDps, ambiente, versao);
        infDPSObject.$ = {
            Id: idDPS
        };

        const dpsObject = {
            $: {
                versao,
                xmlns: 'http://www.sped.fazenda.gov.br/nfse'
            },
            infDPS: infDPSObject  // Nome exato conforme schema: infDPS (maiúsculas)
        };

        // Gera o XML
        let xml = this.xmlBuilder.gerarXml(dpsObject, 'DPS', this.metodo);

        // Verifica se o atributo Id está presente no XML gerado
        const temIdNoXml = xml.includes(`Id="${idDPS}"`) || xml.includes(`Id='${idDPS}'`);

        // Adiciona a declaração XML com encoding UTF-8 se não existir
        if (!xml.trim().startsWith('<?xml')) {
            xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml;
        } else {
            // Garante que a declaração tenha encoding UTF-8
            xml = xml.replace(/^<\?xml[^>]*\?>/, '<?xml version="1.0" encoding="UTF-8"?>');
        }

        logger.info('XML do DPS gerado', {
            context: 'NFSeAutorizacaoService',
            idDPS,
            tamanho: xml.length,
            comDeclaracao: xml.trim().startsWith('<?xml'),
            temIdNoXml,
            xmlPreview: xml.substring(0, 300)
        });

        if (!temIdNoXml) {
            logger.warn('Atributo Id não encontrado no XML gerado (antes da assinatura)', {
                context: 'NFSeAutorizacaoService',
                idDPS,
                xmlPreview: xml.substring(0, 500)
            });
        }

        // Assina o XML (usa o nome exato do elemento conforme schema)
        // NOTA: `assinaturaDPS` é uma flag EXPERIMENTAL/PROVISÓRIA (issue #93 - E0714 SEFIN Nacional)
        // para testar diferentes perfis de algoritmo XMLDSig. Default mantém o comportamento legado.
        const assinaturaDPS = config.lib?.assinaturaDPS ?? 'legado';
        let xmlAssinado = this.xmlBuilder.assinarXML(xml, 'infDPS', assinaturaDPS);

        // Garante que o XML assinado tenha a declaração UTF-8
        if (!xmlAssinado.trim().startsWith('<?xml')) {
            xmlAssinado = '<?xml version="1.0" encoding="UTF-8"?>\n' + xmlAssinado;
        } else {
            // Garante que a declaração tenha encoding UTF-8
            xmlAssinado = xmlAssinado.replace(/^<\?xml[^>]*\?>/, '<?xml version="1.0" encoding="UTF-8"?>');
        }

        // Verifica se o atributo Id está presente no XML
        const temId = xmlAssinado.includes(`Id="${idDPS}"`) || xmlAssinado.includes(`Id='${idDPS}'`);

        logger.info('XML do DPS assinado', {
            context: 'NFSeAutorizacaoService',
            tamanho: xmlAssinado.length,
            comDeclaracao: xmlAssinado.trim().startsWith('<?xml'),
            declaracao: xmlAssinado.substring(0, 50),
            temId,
            idDPS
        });

        if (!temId) {
            logger.warn('Atributo Id não encontrado no XML assinado', {
                context: 'NFSeAutorizacaoService',
                idDPS,
                xmlPreview: xmlAssinado.substring(0, 500)
            });
        }

        return xmlAssinado;
    }

    /**
     * Processa o DPS: monta XML, assina, compacta e codifica
     */
    private processarDPS(data: NFSe): string {
        // Se já foi fornecido o Base64, usa diretamente
        if (data.dpsXmlGZipB64) {
            this.dpsXmlAssinadoConsulta = '';
            return data.dpsXmlGZipB64;
        }

        // Se foi fornecido o JSON, processa
        if (data.DPS) {
            const dpsArray = Array.isArray(data.DPS) ? data.DPS : [data.DPS];
            const xmls: string[] = [];

            for (const dps of dpsArray) {
                // Monta e assina o XML
                const xml = this.gerarXmlDPS(dps);
                this.dpsXmlAssinadoConsulta = xml;

                // Compacta em GZip
                const gzip = gzipSync(Buffer.from(xml, 'utf-8'));

                // Codifica em Base64
                const base64 = gzip.toString('base64');

                xmls.push(base64);
            }

            // Se houver apenas um DPS, retorna o Base64 diretamente
            // Se houver múltiplos, precisaria de um lote (por enquanto, retorna o primeiro)
            return xmls[0];
        }

        throw new Error('É necessário fornecer DPS (JSON) ou dpsXmlGZipB64 (Base64)');
    }

    /**
     * Implementação do método abstrato da BaseNFSe (REST API)
     * Prepara os dados JSON que serão enviados ao webservice
     */
    protected prepararDados(data: NFSe): any {
        // Processa o DPS antes de enviar
        this.dpsXmlGZipB64 = this.processarDPS(data);

        return {
            dpsXmlGZipB64: this.dpsXmlGZipB64
        };
    }

    protected getHttpMethod(): 'GET' | 'POST' | 'PUT' | 'DELETE' {
        return 'POST';
    }

    private extrairResumoNFSeAutorizada(nfseXml: string): Record<string, any> {
        const capturar = (tag: string): string | undefined => {
            const match = nfseXml.match(new RegExp(`<${tag}>([^<]+)</${tag}>`));
            return match?.[1];
        };

        const cStat = capturar('cStat');
        const xMotivo = capturar('xMotivo');
        const nNFSe = capturar('nNFSe');
        const dhProc = capturar('dhProc');

        return {
            cStat,
            codigoRetorno: cStat,
            mensagemRetorno: xMotivo || (cStat === '100' ? 'Autorizado' : undefined),
            nNFSe,
            dhProc,
        };
    }

    public async Exec(data: NFSe): Promise<{
        success: boolean;
        status: number;
        response: NFSeAutorizacaoResponse | GenericObject;
        xmls?: {
            NFSe: LayoutNFSe;
        }[];
    }> {
        const config = this.environment.getConfig();
        this.dpsXmlAssinadoConsulta = '';

        try {
            const response = await super.Exec(data) as NFSeAutorizacaoResponse;

            let xmls: { NFSe: LayoutNFSe }[] = [];

            // Se a resposta contém NFSe em base64 gzip, descompacta e parseia
            if (response.nfseXmlGZipB64) {
                try {
                    const nfseBuffer = Buffer.from(response.nfseXmlGZipB64, 'base64');
                    const nfseXml = gunzipSync(nfseBuffer).toString('utf-8');
                    const resumoAutorizacao = this.extrairResumoNFSeAutorizada(nfseXml);

                    // Salva o XML da NFSe descompactado
                    if (config.dfe.armazenarXMLAutorizacao && response.chaveAcesso) {
                        this.utility.salvaXML({
                            data: nfseXml,
                            fileName: response.chaveAcesso,
                            metodo: this.metodo,
                            path: config.dfe.pathXMLAutorizacao,
                        });
                    }

                    if (config.dfe.armazenarXMLRetorno) {
                        this.utility.salvaJSON({
                            data: {
                                ...response,
                                sucesso: true,
                                statusHttp: 200,
                                ...resumoAutorizacao,
                            },
                            fileName: `${this.metodo}-retorno`,
                            metodo: this.metodo,
                            path: config.dfe.pathXMLRetorno,
                        });
                    }

                    const json = new XmlParser();
                    const nfseJson = json.convertXmlToJson(nfseXml, 'NFSeAutorizacao');

                    xmls.push({
                        NFSe: nfseJson as LayoutNFSe
                    });
                } catch (error: any) {
                    // Log como warning ao invés de error, pois a NFSe foi autorizada com sucesso
                    // O erro é apenas no processamento do XML descompactado, não na autorização
                    logger.warn('Aviso ao processar XML da NFSe descompactada', {
                        context: 'NFSeAutorizacaoService',
                        message: error.message,
                        note: 'A NFSe foi autorizada com sucesso, mas o XML não pôde ser processado automaticamente'
                    });
                }
            }

            return {
                success: true,
                status: 200,
                response,
                xmls: xmls.length > 0 ? xmls : undefined
            };
        } catch (error: any) {
            const erroComDetalhe = error as NFSeError;
            const detalheErro = erroComDetalhe?.nfseErrorDetail;

            if (config.dfe.armazenarXMLRetorno) {
                this.utility.salvaJSON({
                    data: {
                        sucesso: false,
                        metodo: this.metodo,
                        codigo: detalheErro?.codigo,
                        mensagem: error.message,
                        complemento: detalheErro?.complemento,
                        statusHttp: detalheErro?.statusHttp,
                        dataHora: new Date().toISOString(),
                    },
                    fileName: `${this.metodo}-retorno`,
                    metodo: this.metodo,
                    path: config.dfe.pathXMLRetorno,
                });
            }

            logger.error('Erro na autorização de NFSe', error, {
                context: 'NFSeAutorizacaoService',
                codigo: detalheErro?.codigo,
                complemento: detalheErro?.complemento,
                statusHttp: detalheErro?.statusHttp,
            });
            throw error;
        } finally {
            if (config.dfe.armazenarXMLConsulta && this.dpsXmlAssinadoConsulta) {
                this.utility.salvaXML({
                    data: this.dpsXmlAssinadoConsulta,
                    fileName: `${this.metodo}-consulta`,
                    metodo: this.metodo,
                    path: config.dfe.pathXMLConsulta,
                });

                this.utility.salvaJSON({
                    data: {
                        dpsXmlGZipB64: this.dpsXmlGZipB64,
                    },
                    fileName: `${this.metodo}-consulta-json`,
                    metodo: this.metodo,
                    path: config.dfe.pathXMLConsulta,
                });
            }
        }
    }
}

export default NFSeAutorizacaoService;
