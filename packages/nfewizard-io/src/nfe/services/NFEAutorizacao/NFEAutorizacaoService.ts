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
import { NFERetornoAutorizacao } from '../../operations/NFERetornoAutorizacao/NFERetornoAutorizacao.js';
import { XmlParser, Environment, Utility, XmlBuilder, ValidaCPFCNPJ, BaseNFE, mountCOFINS, mountICMS, mountPIS, ordenarCamposSimplesNacional, ordenarIde } from '@nfewizard/shared';
import { GenericObject, LayoutNFe, NFe, NFeGerarXmlResponse, ProtNFe } from '@nfewizard/types/nfe';
import { format } from 'date-fns';
import { GerarConsultaImpl, NFEAutorizacaoServiceImpl, SaveFilesImpl } from '@nfewizard/types/shared';
import { NFERetornoAutorizacaoService } from '../NFERetornoAutorizacao/NFERetornoAutorizacaoService.js';
import { logger, formatarGrupoPgtoVinc } from '@nfewizard/shared';
import { Agent } from 'http';
import { generateQRCodeURLOffline, generateQRCodeURLOnline } from './util/NFEQRCode.js';

const T_MED = 5; // Tempo médio de resposta padrão em segundos

const MODELO_SVC: Record<number, string> = { 6: 'NFeSVC-AN', 7: 'NFeSVC-RS' };

export class NFEAutorizacaoService extends BaseNFE implements NFEAutorizacaoServiceImpl {
    xmlNFe: string[];

    private converterParaJson(data: NFe | string): NFe {
        if (typeof data !== 'string') {
            return JSON.parse(JSON.stringify(data));
        }

        const dataAsJson = new XmlParser().convertXmlEnvioNFeToJson(data) as NFe;

        const notas = Array.isArray(dataAsJson.NFe) ? dataAsJson.NFe : [dataAsJson.NFe];
        for (const nota of notas) {
            const ide = nota?.infNFe?.ide;
            if (!ide) continue;

            for (const campo of ['tpAmb', 'tpImp', 'tpEmis'] as const) {
                if (typeof ide[campo] === 'string') ide[campo] = Number(ide[campo]);
            }
        }

        return dataAsJson;
    }

    private validarTpEmisParaTransmissaoContingencia(dataAsJson: NFe): void {
        const notas = Array.isArray(dataAsJson.NFe) ? dataAsJson.NFe : [dataAsJson.NFe];

        for (const nota of notas) {
            const tpEmis = nota.infNFe.ide.tpEmis;
            if (![4, 5, 9].includes(tpEmis)) {
                throw new Error(`NFE_TransmitirContingencia: tpEmis=${tpEmis} inválido. Use apenas tpEmis=4 (EPEC), tpEmis=5 (FS-DA) ou tpEmis=9 (Off-line).`);
            }
        }
    }

    private mapearXmlsComAssinatura(xmls: Array<{ NFe: LayoutNFe; protNFe: ProtNFe }>) {
        return xmls.map((item, index) => ({
            ...item,
            xmlAssinado: this.xmlNFe[index],
        }));
    }

    protected getModelo(data: NFe): string {
        const notas = Array.isArray(data.NFe) ? data.NFe : [data.NFe];

        // Em contingência SVC a nota é autorizada pela SEFAZ Virtual, e não pela UF do emitente
        const svcs = new Set(notas.map(nota => MODELO_SVC[nota.infNFe.ide.tpEmis]));
        if (svcs.size > 1) {
            throw new Error('NFE_Autorizacao: o lote mistura notas com tpEmis de autorizadores diferentes. Envie as notas em contingência SVC-AN (tpEmis=6) e SVC-RS (tpEmis=7) em lotes separados.');
        }

        const [svc] = svcs;
        if (svc) return svc;

        return notas.some(nota => !nota.infNFe.emit.IE) ? 'NFeSVRS' : super.getModelo(data);
    }

    private retornarContingenciaOffline(notas: LayoutNFe[]) {
        const config = this.environment.getConfig();
        const xMotivo = 'NF-e gerada em Contingência Off-line (tpEmis=9)';

        const xmls = this.xmlNFe.map((xmlAssinado, index) => {
            const chNFe = xmlAssinado.match(/Id="NFe([0-9A-Z]{44})"/)?.[1] || '';

            if (config.dfe.armazenarXMLAutorizacao) {
                this.utility.salvaXML({
                    data: xmlAssinado,
                    fileName: `NFe-Contingencia-${chNFe}`,
                    metodo: this.metodo,
                    path: config.dfe.pathXMLAutorizacao,
                });
            }

            return {
                NFe: notas[index],
                xmlAssinado,
                protNFe: {
                    infProt: {
                        tpAmb: notas[index].infNFe.ide.tpAmb,
                        verAplic: 'contingencia',
                        chNFe,
                        dhRecbto: new Date().toISOString(),
                        nProt: 'CONTINGENCIA',
                        digVal: '',
                        cStat: '000',
                        xMotivo,
                    }
                } as ProtNFe,
            };
        });

        return {
            success: true,
            emContingencia: true,
            xMotivo: xmls.map(({ protNFe }) => ({
                chNFe: protNFe.infProt.chNFe,
                xMotivo: `${xMotivo}. Transmita para autorização com NFE_TransmitirContingencia.`,
                cStat: '000',
            })),
            xmls,
        };
    }

    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, 'NFEAutorizacao', axios, saveFiles, gerarConsulta);
        this.xmlNFe = [];
    }

    protected gerarXml(data: NFe): string {
        return this.gerarXmlNFeAutorizacao(data);
    }

    protected salvaArquivos(_xmlConsulta: string, responseInJson: GenericObject, _xmlRetorno: AxiosResponse<any, any>, options?: Record<string, any>): GenericObject {

        // Recupera configuração do ambiente para verificar se os arquivos gerados serão gravados em disco
        const config = this.environment.getConfig();
        let dateAndTimeInFileName = config.dfe.incluirTimestampNoNomeDosArquivos;

        const createFileName = (prefix: string | undefined, includeMethodName?: boolean) => {
            const dtaTime = dateAndTimeInFileName ? `-${format(new Date(), 'dd-MM-yyyy-HHmm')}` : '';

            const baseFileName = includeMethodName ? `${this.metodo}` : '';
            const prefixPart = prefix ? includeMethodName ? `-${prefix}` : `${prefix}` : '';
            const nfePart = responseInJson.chNFe ? `-${responseInJson.chNFe}` : '';
            const dateTimePart = dtaTime;

            return `${baseFileName}${prefixPart}${nfePart}${dateTimePart}`;
        }

        const salvarArquivo = (data: any, prefix: string | undefined, path: string | undefined, fileType: 'xml' | 'json', includeMethodName?: boolean) => {
            const fileName = createFileName(prefix, includeMethodName);
            const method = fileType === 'xml' ? 'salvaXML' : 'salvaJSON';

            this.utility[method]({
                data: data,
                fileName,
                metodo: this.metodo,
                path,
            });
        };

        let xmlAutorizacaoInJson: GenericObject = {} as GenericObject;
        let xMotivoPorXml: GenericObject[] = [];
        let xmlsInJson: GenericObject[] = [];
        if (options) {
            const { xmlAutorizacao } = options;

            const json = new XmlParser();

            for (let i = 0; i < xmlAutorizacao.length; i++) {
                xmlAutorizacaoInJson = json.convertXmlToJson(xmlAutorizacao[i], 'NFEAutorizacaoFinal');
                xmlsInJson.push(xmlAutorizacaoInJson);

                const chNFe = xmlAutorizacaoInJson.protNFe.infProt.chNFe;
                const xMotivo = xmlAutorizacaoInJson.protNFe.infProt.xMotivo;
                const cStat = xmlAutorizacaoInJson.protNFe.infProt.cStat;
                const alertas = this.utility.getAlertas(xmlAutorizacaoInJson.protNFe.infProt);
                xMotivoPorXml.push({
                    chNFe,
                    xMotivo,
                    cStat,
                    ...(alertas.length > 0 ? { alertas } : {}),
                })

                if (config.dfe.armazenarXMLAutorizacao) {
                    salvarArquivo(xmlAutorizacao[i], chNFe, config.dfe.pathXMLAutorizacao, 'xml', false);
                    salvarArquivo(xmlAutorizacaoInJson, chNFe, config.dfe.pathXMLAutorizacao, 'json', false);
                }
            }

            return {
                success: true,
                xMotivo: xMotivoPorXml,
                response: xmlsInJson,
            }
        }
        return {
            success: true,
            xMotivo: xMotivoPorXml,
            response: xmlsInJson,
        }
    }

    private async trataRetorno(xmlRetorno: string, indSinc: number, responseInJson: GenericObject, modelo: string) {
        /**
         * Captura o valor nRec e protNFe
         */
        const { nRec, protNFe } = this.utility.getProtNFe(xmlRetorno);

        /**
         * 0 - assíncrona
         * 1 - síncrona
         */
        let tipoEmissao = 0;
        if (indSinc === 1 && protNFe) {
            tipoEmissao = 1;
        }

        const nfeRetornoAutService = new NFERetornoAutorizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
        nfeRetornoAutService.modelo = modelo;
        const nfeRetornoAut = new NFERetornoAutorizacao(nfeRetornoAutService);

        /**
         * Aguarda o Tempo médio de resposta do serviço (em segundos) dos últimos 5 minutos
         * A informação do tMed só é recebida caso o processamento for assíncrono (indSinc = 0)
         */
        if (tipoEmissao !== 1) await new Promise(resolve => setTimeout(resolve, Number(responseInJson.infRec?.tMed || T_MED) * 1000));

        const retorno = await nfeRetornoAut.getXmlRetorno({
            tipoEmissao,
            nRec,
            protNFe,
            xmlNFe: this.xmlNFe
        });

        return retorno;
    }

    /**
     * Método utilitário para criação do XML a partir de um Objeto
     */


    private anoMesEmissao(dhEmi: string) {
        // Extrai AAMM diretamente da string ISO para evitar problemas de fuso horário UTC.
        // Em servidores UTC, getMonth()/getFullYear() podem retornar o mês/ano seguinte
        // durante a janela 21:00-23:59 BRT no último dia do mês.
        const match = String(dhEmi).match(/^(\d{4})-(\d{2})/);
        if (match) return match[1].slice(-2) + match[2];
        const dataAtual = new Date(dhEmi);
        const ano = dataAtual.getUTCFullYear().toString().slice(-2);
        const mes = (dataAtual.getUTCMonth() + 1).toString().padStart(2, '0');
        return ano + mes;
    }

    private diaEmissao(dhEmi: string) {
        return String(dhEmi).slice(8, 10);
    }

    private gerarInfNFeSupl(NFe: LayoutNFe, chaveAcesso: string) {
        const { tpEmis, tpAmb, dhEmi } = NFe.infNFe.ide;
        const dest = NFe.infNFe.dest;

        let qrCode = generateQRCodeURLOnline(chaveAcesso, tpAmb, this.utility);
        if (tpEmis === 9) {
            const tpIdDest = dest?.CNPJ ? '1' : dest?.CPF ? '2' : dest?.idEstrangeiro !== undefined ? '3' : '';
            const idDest = String(dest?.CNPJ || dest?.CPF || '');
            qrCode = generateQRCodeURLOffline(chaveAcesso, tpAmb, this.diaEmissao(dhEmi), String(NFe.infNFe.total.ICMSTot.vNF), tpIdDest, idDest, this.environment.getCertKey(), this.utility);
        }

        return {
            qrCode,
            urlChave: this.utility.getUrlNFCe('URL-ConsultaNFCe', false, ''),
        };
    }

    // private _gerarCodigoNumerico() {
    //     // Lógica para gerar um código numérico aleatório de 8 dígitos
    //     return Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
    // }

    private calcularModulo11(sequencia: string) {
        const pesos = [4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

        let somatoria = 0;

        for (let i = 0; i < sequencia.length; i++) {
            somatoria += (sequencia.charCodeAt(i) - 48) * pesos[i];
        }

        const restoDivisao = somatoria % 11;
        const digitoVerificador = restoDivisao === 0 || restoDivisao === 1 ? 0 : 11 - restoDivisao;

        return digitoVerificador;
    }

    private calcularDigitoVerificador(data: LayoutNFe) {
        const {
            infNFe: {
                Id,
                ide: { cUF, mod, serie, nNF, tpEmis, cNF, dhEmi },
                emit: { CNPJCPF },
            },
        } = data

        if (Id) {
            this.chaveNfe = Id
            return {
                chaveAcesso: `NFe${Id}`,
                dv: parseInt(Id.charAt(Id.length - 1), 10),
            }
        }

        const anoMes = this.anoMesEmissao(dhEmi);

        // Montando a sequência para o cálculo do dígito verificador
        const sequencia = `${cUF}${anoMes}${String(CNPJCPF).padStart(14, '0')}${mod}${String(serie).padStart(3, '0')}${String(nNF).padStart(9, '0')}${tpEmis}${cNF}`;

        // Calculando o dígito verificador
        const dv = this.calcularModulo11(sequencia);

        // Montando a chave de acesso
        const chaveAcesso = `NFe${sequencia}` + dv;
        this.chaveNfe = `${sequencia}${dv}`;

        return {
            chaveAcesso,
            dv
        };
    }

    private validaDocumento(doc: string, campo: string) {
        // Valida se CPF ou CNPJ
        const nfeAutorizacaoHandler = new ValidaCPFCNPJ();
        const { documentoValido, tipoDoDocumento } = nfeAutorizacaoHandler.validarCpfCnpj(doc);
        if (!documentoValido || tipoDoDocumento === 'Desconhecido') {
            const message = tipoDoDocumento === 'Desconhecido'
                ? `Documento do ${campo} ausente ou inválido`
                : `${tipoDoDocumento} do ${campo} é inválido`
            throw new Error(message);
        }

        return tipoDoDocumento;
    }

    private normalizaDestinatario(dest: NonNullable<LayoutNFe['infNFe']['dest']>) {
        const documentoNacional = dest.CNPJCPF || dest.CNPJ || dest.CPF;

        if (dest.idEstrangeiro != null && !documentoNacional) {
            const { CNPJCPF, CNPJ, CPF, idEstrangeiro, ...restoDest } = dest;

            return {
                idEstrangeiro,
                ...restoDest,
            };
        }

        const tipoDocumento = this.validaDocumento(String(documentoNacional || ''), 'destinatário');
        const { CNPJCPF, CNPJ, CPF, ...restoDest } = dest;

        return {
            [tipoDocumento]: documentoNacional || '',
            ...restoDest,
        };
    }

    private gerarXmlNFeAutorizacao(data: NFe) {
        logger.info('Montando estrutuda do XML em JSON', {
            context: 'NFEAutorizacaoService',
        });
        const createXML = (NFe: LayoutNFe) => {
            if (NFe.infNFe.ide.tpEmis === 9 && NFe.infNFe.ide.tpImp !== 6) {
                throw new Error('Contingência off-line (tpEmis=9) na NF-e só é permitida com DANFE Simplificado Tipo 2 (tpImp=6)');
            }

            // Verificando se existe mais de um produto
            if (NFe?.infNFe?.det instanceof Array) {
                // Adicionando indice ao item
                const formatedItens = NFe.infNFe.det.map((det, index) => {
                    if (det.imposto?.ICMS?.dadosICMS) {
                        const icms = mountICMS(det.imposto.ICMS.dadosICMS);
                        det.imposto.ICMS = icms;
                    }
                    if (det.imposto.PIS?.dadosPIS) {
                        const pis = mountPIS(det.imposto.PIS.dadosPIS);
                        det.imposto.PIS = pis;
                    }
                    if (det.imposto.COFINS?.dadosCOFINS) {
                        const cofins = mountCOFINS(det.imposto.COFINS.dadosCOFINS);
                        det.imposto.COFINS = cofins
                    }
                    return {
                        $: {
                            nItem: index + 1,
                        },
                        ...det,
                    };
                });
                NFe.infNFe.det = formatedItens;
            }

            // Cria chave da nota e grava digito verificador
            const { chaveAcesso, dv } = this.calcularDigitoVerificador(NFe);

            NFe.infNFe.ide.cDV = dv;
            NFe.infNFe.ide.verProc = NFe.infNFe.ide.verProc || '1.0.0.0';
            delete NFe.infNFe.Id

            // Gera hashCSRT automaticamente se infRespTec e idCSRT existirem
            if (NFe.infNFe.infRespTec?.idCSRT) {
                const csrt = this.environment.getConfig().nfe?.CSRT;
                if (csrt) {
                    // Remove o prefixo "NFe" da chave de acesso para concatenar apenas os 44 dígitos
                    const chaveAcessoSemPrefixo = chaveAcesso.replace('NFe', '');
                    NFe.infNFe.infRespTec.hashCSRT = this.utility.gerarHashCSRT(csrt, chaveAcessoSemPrefixo);
                }
            }

            // Valida Documento do emitente
            NFe.infNFe.emit = Object.assign({ [this.validaDocumento(String(NFe.infNFe.emit.CNPJCPF), 'emitente')]: NFe.infNFe.emit.CNPJCPF }, NFe.infNFe.emit)
            delete NFe.infNFe.emit.CNPJCPF;

            // Valida Documento do destinatário
            if (NFe.infNFe.dest) {
                NFe.infNFe.dest = this.normalizaDestinatario(NFe.infNFe.dest);
            }
            // Valida Documento do transportador
            if (NFe.infNFe.transp.transporta) {
                NFe.infNFe.transp.transporta = Object.assign({ [this.validaDocumento(String(NFe.infNFe.transp.transporta?.CNPJCPF), 'transportador')]: NFe.infNFe.transp.transporta?.CNPJCPF }, NFe.infNFe.transp.transporta)
                delete NFe.infNFe.transp.transporta?.CNPJCPF;
            }

            // Valida Documento do produtor rural
            if (NFe.infNFe?.NFref instanceof Array) {
                const NFrefArray = NFe.infNFe.NFref;
                if (NFrefArray && NFrefArray.length > 0) {
                    NFe.infNFe.NFref = NFrefArray.map(NFref => {
                        if (NFref.refNFP) {
                            NFref.refNFP = Object.assign(
                                { [this.validaDocumento(String(NFref.refNFP.CNPJCPF), 'produtor rural')]: NFref.refNFP.CNPJCPF },
                                NFref.refNFP
                            );
                            delete NFref.refNFP.CNPJCPF;
                        }
                        return NFref;
                    });
                }
            } else {
                if (NFe.infNFe.NFref && NFe.infNFe.NFref.refNFP) {
                    NFe.infNFe.NFref.refNFP = Object.assign(
                        { [this.validaDocumento(String(NFe.infNFe.NFref.refNFP.CNPJCPF), 'produtor rural')]: NFe.infNFe.NFref.refNFP.CNPJCPF },
                        NFe.infNFe.NFref.refNFP
                    )
                }
            }

            formatarGrupoPgtoVinc(NFe.infNFe);

            // Caso Seja hambiente de homologação
            if (NFe.infNFe.dest) {
                if (NFe.infNFe.ide.tpAmb === 2) {
                    NFe.infNFe.dest.xNome = 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL';
                }
            }

            ordenarCamposSimplesNacional(NFe.infNFe);
            ordenarIde(NFe.infNFe);

            const xmlObject = {
                $: {
                    xmlns: 'http://www.portalfiscal.inf.br/nfe'
                },
                infNFe: {
                    $: {
                        versao: "4.00",
                        Id: chaveAcesso,
                    },
                    ...NFe.infNFe
                },
                ...(NFe.infNFe.ide.tpImp === 6 ? { infNFeSupl: this.gerarInfNFeSupl(NFe, chaveAcesso) } : {}),
            }

            const eventoXML = this.xmlBuilder.gerarXml(xmlObject, 'NFe', this.metodo)
            const xmlAssinado = this.xmlBuilder.assinarXML(eventoXML, 'infNFe')
            this.xmlNFe.push(xmlAssinado);
        }

        if (data.NFe instanceof Array) {
            for (let i = 0; i < data.NFe.length; i++) {
                const NFe = data.NFe[i];
                createXML(NFe);
            }
        } else {
            createXML(data.NFe);
        }

        // Base do XML
        const baseXML = {
            $: {
                versao: "4.00",
                xmlns: 'http://www.portalfiscal.inf.br/nfe'
            },
            idLote: data.idLote,
            indSinc: data.indSinc,
            _: '[XML]'
        }

        // Gera base do XML
        const xml = this.xmlBuilder.gerarXml(baseXML, 'enviNFe', this.metodo)

        return xml.replace('[XML]', this.xmlNFe.join(''));
    }

    protected async callWebService(xmlConsulta: string, webServiceUrl: string, ContentType: string, action: string, agent: Agent): Promise<AxiosResponse<any, any>> {
        const startTime = Date.now();

        const headers = {
            'Content-Type': ContentType,
        };

        logger.http('Iniciando comunicação com o webservice', {
            context: `NFEAutorizacaoService`,
            method: this.metodo,
            url: webServiceUrl,
            action,
            headers,
        });

        const response = await this.axios.post(webServiceUrl, xmlConsulta, {
            headers,
            httpsAgent: agent
        });

        const duration = Date.now() - startTime;

        logger.http('Comunicação concluída com sucesso', {
            context: `NFEAutorizacaoService`,
            method: this.metodo,
            duration: `${duration}ms`,
            responseSize: response.data ? JSON.stringify(response.data).length : 0
        });

        return response;
    }

    private async executarAutorizacao(dataAsJson: NFe, transmitirContingencia: boolean): Promise<{
        success: boolean;
        xMotivo: GenericObject;
        xmls: {
            NFe: LayoutNFe;
            protNFe: ProtNFe;
            xmlAssinado?: string;
        }[];
        emContingencia?: boolean;
    }> {
        this.xmlNFe = [];

        let xmlConsulta: string = '';
        let xmlConsultaSoap: string = '';
        let responseInJson: GenericObject | undefined = undefined;
        let xmlRetorno: AxiosResponse<any, any> = {} as AxiosResponse<any, any>;
        const ContentType = this.setContentType();
        const modelo = this.getModelo(dataAsJson);
        const notas = Array.isArray(dataAsJson.NFe) ? dataAsJson.NFe : [dataAsJson.NFe];

        try {
            // Gerando XML para consulta de Status do Serviço
            xmlConsulta = this.gerarXmlNFeAutorizacao(dataAsJson);

            if (!transmitirContingencia && notas.some(nota => nota.infNFe.ide.tpEmis === 9)) {
                return this.retornarContingenciaOffline(notas);
            }

            const { xmlFormated, agent, webServiceUrl, action } = await this.gerarConsulta.gerarConsulta(xmlConsulta, this.metodo, false, '', modelo);

            xmlConsultaSoap = xmlFormated;

            // Efetua requisição para o webservice NFEStatusServico
            xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);

            /**
             * Verifica se houve rejeição no processamento do lote
             */
            responseInJson = this.utility.verificaRejeicao(xmlRetorno.data, this.metodo);

            const retorno = await this.trataRetorno(xmlRetorno.data, dataAsJson.indSinc, responseInJson, modelo);

            const xmlFinal = this.salvaArquivos(xmlConsulta, responseInJson, xmlRetorno.data,
                {
                    xmlAutorizacao: retorno.data,
                    xMotivo: retorno.message
                });

            logger.info('NFe transmitida com sucesso', {
                context: 'NFEAutorizacaoService',
            });

            return {
                success: true,
                xMotivo: xmlFinal.xMotivo,
                xmls: this.mapearXmlsComAssinatura(xmlFinal.response),
            };

        } finally {
            // Salva XML de Consulta
            this.utility.salvaConsulta(xmlConsulta, xmlConsultaSoap, this.metodo);

            // Salva XML de Retorno
            this.utility.salvaRetorno(xmlRetorno.data, responseInJson, this.metodo);
        }
    }

    public async Exec(data: NFe | string): Promise<{
        success: boolean;
        xMotivo: GenericObject;
        xmls: {
            NFe: LayoutNFe;
            protNFe: ProtNFe;
            xmlAssinado?: string;
        }[];
        emContingencia?: boolean;
    }> {
        const dataAsJson = this.converterParaJson(data);
        return this.executarAutorizacao(dataAsJson, false);
    }

    public async ExecTransmitirContingencia(data: NFe | string): Promise<{
        success: boolean;
        xMotivo: GenericObject;
        xmls: {
            NFe: LayoutNFe;
            protNFe: ProtNFe;
            xmlAssinado?: string;
        }[];
        emContingencia?: boolean;
    }> {
        const dataAsJson = this.converterParaJson(data);
        this.validarTpEmisParaTransmissaoContingencia(dataAsJson);
        return this.executarAutorizacao(dataAsJson, true);
    }

    public async ExecGerarXml(data: NFe | string): Promise<NFeGerarXmlResponse> {
        const dataAsJson = this.converterParaJson(data);
        this.xmlNFe = [];

        // Monta e assina o XML sem validar o schema, transmitir à SEFAZ ou gravar arquivos
        const xmlEnviNFe = this.gerarXmlNFeAutorizacao(dataAsJson);

        logger.info('XML da NFe gerado sem transmissão', {
            context: 'NFEAutorizacaoService',
        });

        return {
            xmlEnviNFe,
            nfes: this.xmlNFe.map(xmlAssinado => ({
                chNFe: xmlAssinado.match(/Id="NFe([0-9A-Z]{44})"/)?.[1] || '',
                xmlAssinado,
            })),
        };
    }
}

export default NFEAutorizacaoService;