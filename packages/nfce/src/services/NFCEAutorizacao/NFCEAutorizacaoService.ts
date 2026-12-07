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
import { XmlParser, Environment, Utility, XmlBuilder, ValidaCPFCNPJ, BaseNFE, mountCOFINS, mountICMS, mountPIS, ordenarCamposSimplesNacional, ordenarIde, logger } from '@nfewizard/shared';
import { GenericObject, LayoutNFe, NFe, ProtNFe } from '@nfewizard/types/nfe';
import { GerarConsultaImpl, NFCEAutorizacaoServiceImpl, SaveFilesImpl } from '@nfewizard/types/shared';
import { formatarGrupoPgtoVinc } from '@nfewizard/shared';
import { format } from 'date-fns';
import { generateQRCodeURLOffline, generateQRCodeURLOnline } from './util/NFCEQRCode.js';
import xml2js, { Builder } from 'xml2js';
import { NFCERetornoAutorizacaoService } from '../NFCERetornoAutorizacao/NFCERetornoAutorizacaoService.js';
import { NFCERetornoAutorizacao } from '../../operations/NFCERetornoAutorizacao/NFCERetornoAutorizacao.js';
import { Agent } from 'http';

class NFCEAutorizacaoService extends BaseNFE implements NFCEAutorizacaoServiceImpl {
    xmlNFe: string[];

    private converterParaJson(data: NFe | string): NFe {
        return typeof data === 'string'
            ? new XmlParser().convertXmlEnvioNFeToJson(data) as NFe
            : data;
    }

    private validarTpEmisParaTransmissaoContingencia(dataAsJson: NFe): void {
        const notas = Array.isArray(dataAsJson.NFe) ? dataAsJson.NFe : [dataAsJson.NFe];

        for (const nota of notas) {
            const tpEmis = nota.infNFe.ide.tpEmis;
            if (![4, 9].includes(tpEmis)) {
                throw new Error(`NFCE_TransmitirContingencia: tpEmis=${tpEmis} inválido. Use apenas tpEmis=4 (EPEC) ou tpEmis=9 (Off-line).`);
            }
        }
    }

    private mapearXmlsComAssinatura(xmls: Array<{ NFe: LayoutNFe; protNFe: ProtNFe }>) {
        return xmls.map((item, index) => ({
            ...item,
            xmlAssinado: this.xmlNFe[index],
        }));
    }

    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, 'NFEAutorizacao', axios, saveFiles, gerarConsulta);
        this.xmlNFe = [];
    }

    protected gerarXml(data: NFe): string {
        return this.gerarXmlNFCEAutorizacao(data);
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
                xmlAutorizacaoInJson = json.convertXmlToJson(xmlAutorizacao[i], 'NFCEAutorizacaoFinal');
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

    private async trataRetorno(xmlRetorno: string, indSinc: number, _responseInJson: GenericObject) {
        try {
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
            const nfeRetornoAutService = new NFCERetornoAutorizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeRetornoAut = new NFCERetornoAutorizacao(nfeRetornoAutService);

            const retorno = await nfeRetornoAut.getXmlRetorno({
                tipoEmissao,
                nRec,
                protNFe,
                xmlNFe: this.xmlNFe
            });

            return retorno;
        } catch (error: any) {
            throw new Error(error.message)
        }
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
        // Extrai o dia (DD) diretamente da string ISO para evitar problemas de fuso horário UTC.
        // Em servidores UTC, getDate() retorna o dia seguinte durante a janela 21:00-23:59 BRT,
        // e o QR Code da contingência offline deixa de corresponder ao documento.
        const match = String(dhEmi).match(/^\d{4}-\d{2}-(\d{2})/);
        if (match) return match[1];
        return new Date(dhEmi).getUTCDate().toString().padStart(2, '0');
    }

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
        } = data;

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

    private normalizaDestinatario(dest: NonNullable<LayoutNFe['infNFe']['dest']>, xNomeOverride?: string) {
        const documentoNacional = dest.CNPJCPF || dest.CNPJ || dest.CPF;
        const xNome = xNomeOverride !== undefined ? xNomeOverride : dest.xNome;

        if (dest.idEstrangeiro != null && !documentoNacional) {
            const { CNPJCPF, CNPJ, CPF, xNome: _xNome, idEstrangeiro, ...restoDest } = dest;

            return {
                idEstrangeiro,
                ...(xNome !== undefined ? { xNome } : {}),
                ...restoDest,
            };
        }

        const tipoDocumento = this.validaDocumento(String(documentoNacional || ''), 'destinatário');
        const { CNPJCPF, CNPJ, CPF, xNome: _xNome, ...restoDest } = dest;

        return {
            [tipoDocumento]: documentoNacional || '',
            ...(xNome !== undefined ? { xNome } : {}),
            ...restoDest,
        };
    }

    private extrairDigestValue(xmlAssinado: string): string {
        const match = xmlAssinado.match(/<DigestValue>([^<]+)<\/DigestValue>/);
        if (match && match[1]) {
            return match[1];
        }
        throw new Error('DigestValue não encontrado no XML assinado.');
    }

    private gerarXmlNFCEAutorizacao(data: NFe) {
        logger.info('Montando estrutuda do XML em JSON', {
            context: 'NFCEAutorizacaoService',
        });
        const createXML = (NFe: LayoutNFe) => {
            // Validações de contingência conforme NT 2018.006
            const { tpEmis, mod, dhCont, xJust } = NFe.infNFe.ide;

            // Validação 1: Contingência off-line (tpEmis=9) só é permitida para NFC-e (mod=65)
            if (tpEmis === 9 && mod !== 65) {
                throw new Error('Contingência off-line (tpEmis=9) só é permitida para NFC-e (mod=65)');
            }

            // Validação 2: Campos dhCont e xJust são obrigatórios quando tpEmis = 4 ou 9
            if ([4, 9].includes(tpEmis)) {
                if (!dhCont || dhCont.trim() === '') {
                    throw new Error(`Campo dhCont (Data e Hora de entrada em contingência) é obrigatório quando tpEmis=${tpEmis}`);
                }
                if (!xJust || xJust.trim() === '' || xJust.length < 15) {
                    throw new Error(`Campo xJust (Justificativa da entrada em contingência) é obrigatório e deve ter no mínimo 15 caracteres quando tpEmis=${tpEmis}`);
                }
            }

            // Verificando se existe mais de um produto
            if (NFe?.infNFe?.det instanceof Array) {
                // Adicionando indice ao item
                const formatedItens = NFe.infNFe.det.map((det, index) => {
                    if (det.imposto.ICMS?.dadosICMS) {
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
            const { chaveAcesso, dv } = this.calcularDigitoVerificador(NFe)
            NFe.infNFe.ide.cDV = dv;
            NFe.infNFe.ide.verProc = NFe.infNFe.ide.verProc || '1.0.0.0';
            ordenarIde(NFe.infNFe.ide);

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
                const xNomeValue = NFe.infNFe.ide.tpAmb === 2 
                    ? 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL'
                    : NFe.infNFe.dest.xNome;

                NFe.infNFe.dest = this.normalizaDestinatario(NFe.infNFe.dest, xNomeValue);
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

            const { nfe: { idCSC, tokenCSC } } = this.environment.getConfig();

            let qrCode = '';
            if (![4, 9].includes(NFe.infNFe.ide.tpEmis)) {
                qrCode = generateQRCodeURLOnline(chaveAcesso, '2', NFe.infNFe.ide.tpAmb, Number(idCSC), String(tokenCSC), this.utility);
            }

            const urlConsultaNFCe = this.utility.getUrlNFCe('URL-ConsultaNFCe', false, '');

            const nfeWithQrCode = {
                ...NFe,
                infNFeSupl: {
                    qrCode: qrCode,
                    urlChave: urlConsultaNFCe,
                }
            }
            NFe = nfeWithQrCode;

            ordenarCamposSimplesNacional(NFe.infNFe);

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
                infNFeSupl: {
                    ...NFe.infNFeSupl
                }
            }

            const eventoXML = this.xmlBuilder.gerarXml(xmlObject, 'NFe', this.metodo)
            let xmlAssinado = this.xmlBuilder.assinarXML(eventoXML, 'infNFe')

            if ([4, 9].includes(NFe.infNFe.ide.tpEmis)) {
                // capturar digestValue
                const digestValue = this.extrairDigestValue(xmlAssinado);

                // substituir tag qrcode
                const tpAmb = NFe.infNFe.ide.tpAmb;
                const valNF = NFe.infNFe.total.ICMSTot.vNF;

                const diaEmissao = this.diaEmissao(NFe.infNFe.ide.dhEmi);
                qrCode = generateQRCodeURLOffline(chaveAcesso, '2', tpAmb, diaEmissao, valNF, digestValue, Number(idCSC), String(tokenCSC), this.utility);

                xml2js.parseString(xmlAssinado, (err, result) => {
                    if (err) {
                        throw new Error('Erro ao parsear o XML para atualização do qrCode:');
                    } else {
                        if (result.NFe?.infNFeSupl[0]?.qrCode) {
                            result.NFe.infNFeSupl[0].qrCode[0] = qrCode;

                            const builder = new Builder({
                                headless: true, renderOpts: {
                                    pretty: false
                                },
                            });
                            xmlAssinado = builder.buildObject(result)
                        } else {
                            throw new Error('Tag qrCode não encontrada no XML.');
                        }
                    }
                });


            }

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

        const { nfe: { tokenCSC } } = this.environment.getConfig();

        const headers = {
            'Content-Type': ContentType,
            'SOAPAction': action,
            'CSC': tokenCSC,
        }

        logger.http('Iniciando comunicação com o webservice', {
            context: `NFCEAutorizacaoService`,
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
            context: `NFCEAutorizacaoService`,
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
        let houveTransmissao = false;
        const ContentType = this.setContentType();

        // Verifica se está em contingência (tpEmis = 4 ou 9)
        const nfeData = Array.isArray(dataAsJson.NFe) ? dataAsJson.NFe[0] : dataAsJson.NFe;
        const emContingencia = [4, 9].includes(nfeData.infNFe.ide.tpEmis);
        
        try {
            // Gerando XML da NFC-e
            xmlConsulta = this.gerarXmlNFCEAutorizacao(dataAsJson);

            // Se está em contingência (tpEmis = 4 ou 9), NÃO transmite para SEFAZ
            // Conforme NT 2018.006: "As NFC-e são geradas, assinadas e os respectivos 
            // DANFE NFC-e são impressos sem a autorização prévia da SEFAZ."
            if (emContingencia && !transmitirContingencia) {
                logger.info('NFC-e gerada em CONTINGÊNCIA - Não será transmitida para SEFAZ', {
                    context: 'NFCEAutorizacaoService',
                    tpEmis: nfeData.infNFe.ide.tpEmis,
                    nNF: nfeData.infNFe.ide.nNF,
                });

                // Extrai os XMLs das NFCe geradas (já assinados)
                const xmlsGerados = this.xmlNFe.map((xmlAssinado, index) => {
                    const nfeItem = Array.isArray(dataAsJson.NFe) ? dataAsJson.NFe[index] : dataAsJson.NFe;
                    return {
                        NFe: nfeItem,
                        xmlAssinado: xmlAssinado,
                    };
                });

                // Salva os arquivos XML localmente
                const config = this.environment.getConfig();
                xmlsGerados.forEach(({ xmlAssinado }) => {
                    const chaveNFe = this.chaveNfe;
                    
                    if (config.dfe.armazenarXMLAutorizacao) {
                        const fileName = `NFCe-Contingencia-${chaveNFe}`;
                        this.utility.salvaXML({
                            data: xmlAssinado,
                            fileName,
                            metodo: this.metodo,
                            path: config.dfe.pathXMLAutorizacao,
                        });

                        logger.info('XML de contingência salvo localmente', {
                            context: 'NFCEAutorizacaoService',
                            fileName: `${fileName}.xml`,
                            path: config.dfe.pathXMLAutorizacao,
                        });
                    }
                });

                const mensagemContingencia = nfeData.infNFe.ide.tpEmis === 4 
                    ? 'NFC-e gerada em Contingência EPEC (tpEmis=4)'
                    : 'NFC-e gerada em Contingência Off-line (tpEmis=9)';

                return {
                    success: true,
                    emContingencia: true,
                    xMotivo: [{
                        chNFe: this.chaveNfe,
                        xMotivo: mensagemContingencia + '. Transmita para autorização quando o problema técnico for resolvido (prazo: até o final do primeiro dia útil subsequente).',
                        cStat: '000', // Código customizado para contingência
                    }],
                    xmls: xmlsGerados.map(({ NFe, xmlAssinado }) => ({
                        NFe,
                        xmlAssinado,
                        protNFe: {
                            $: {
                                xmlns: 'http://www.portalfiscal.inf.br/nfe',
                                versao: '4.00',
                            },
                            infProt: {
                                $: {
                                    Id: 'IDCONTINGENCIA',
                                },
                                tpAmb: NFe.infNFe.ide.tpAmb,
                                verAplic: 'contingencia',
                                chNFe: this.chaveNfe,
                                dhRecbto: new Date().toISOString(),
                                nProt: 'CONTINGENCIA',
                                digVal: '',
                                cStat: '000',
                                xMotivo: mensagemContingencia,
                            }
                        } as ProtNFe
                    })),
                };
            }

            if (transmitirContingencia && !emContingencia) {
                throw new Error(`NFCE_TransmitirContingencia: tpEmis=${nfeData.infNFe.ide.tpEmis} inválido. Use apenas tpEmis=4 (EPEC) ou tpEmis=9 (Off-line).`);
            }

            // Transmite normalmente (tpEmis=1) ou em retransmissão de contingência (tpEmis=4/9)
            const { xmlFormated, agent, webServiceUrl, action } = await this.gerarConsulta.gerarConsulta(xmlConsulta, this.metodo, false, '', 'NFCe');

            xmlConsultaSoap = xmlFormated;

            // Efetua requisição para o webservice NFCEAutorizacao
            xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);
            houveTransmissao = true;

            /**
             * Verifica se houve rejeição no processamento do lote
             */
            responseInJson = this.utility.verificaRejeicao(xmlRetorno.data, this.metodo);

            const retorno = await this.trataRetorno(xmlRetorno.data, dataAsJson.indSinc, responseInJson);

            const xmlFinal = this.salvaArquivos(xmlConsulta, responseInJson, xmlRetorno.data,
                {
                    xmlAutorizacao: retorno.data,
                    xMotivo: retorno.message
                })

            xmlFinal.xMotivo = xmlFinal.xMotivo.map((item: any) => ({
                ...item,
                xMotivo: item.xMotivo.replace('NF-e', 'NFC-e')
            }));

            logger.info('NFCe transmitida com sucesso', {
                context: 'NFCEAutorizacaoService',
            });

            return {
                success: true,
                xMotivo: xmlFinal.xMotivo,
                xmls: this.mapearXmlsComAssinatura(xmlFinal.response),
            }

        } finally {
            // Salva XML de Consulta quando houver transmissão para SEFAZ
            if (houveTransmissao && xmlConsulta) {
                this.utility.salvaConsulta(xmlConsulta, xmlConsultaSoap, this.metodo);
            }

            // Salva XML de Retorno quando houver transmissão para SEFAZ
            if (houveTransmissao && xmlRetorno.data) {
                this.utility.salvaRetorno(xmlRetorno.data, responseInJson, this.metodo);
            }
        }
    }

    async Exec(data: NFe | string): Promise<{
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

    async ExecTransmitirContingencia(data: NFe | string): Promise<{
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

}

export { NFCEAutorizacaoService };