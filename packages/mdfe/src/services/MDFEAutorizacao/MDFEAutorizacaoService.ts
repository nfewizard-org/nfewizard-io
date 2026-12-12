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
import pako from 'pako';
import { format } from 'date-fns';
import { Environment, Utility, XmlBuilder, XmlParser, ValidaCPFCNPJ, BaseNFE, getCodIBGE, logger } from '@nfewizard/shared';
import { GerarConsultaImpl, SaveFilesImpl, MDFEAutorizacaoServiceImpl, GenericObject } from '@nfewizard/types/shared';
import { MDFe, LayoutMDFe, MDFeAutorizacaoResultado, MDFeAutorizacaoResultadoItem } from '@nfewizard/types/mdfe';
import { MDFE_VERSAO, MDFE_NAMESPACE } from '../util/MDFeBaseService.js';
import { anoMesDeDhEmi, documentoParaChave, gerarCodigoNumericoMDFe, montarChaveMDFe, validarChaveMDFe } from '../util/MDFeChaveAcesso.js';
import { TP_EMIS, PRAZO_CONTINGENCIA_HORAS, emContingencia, horasDesdeEmissao } from '../util/MDFeContingencia.js';
import { gerarQrCodeMDFe } from '../util/MDFeQrCode.js';
import { ordenarInfMDFe, ordenarModal } from '../util/ordenarPorSchema.js';

const METHOD_NAME = 'MDFeAutorizacao';
/** Método de schema usado para validar o XML antes da compactação (o serviço trafega GZip/Base64). */
const SCHEMA_MDFE = 'MDFeAutorizacaoXml';

type TagModal = 'rodo' | 'aereo' | 'aquav' | 'ferrov';
const MODAIS: Record<string, { tag: TagModal; schema: string; nome: string }> = {
    '1': { tag: 'rodo', schema: 'MDFeModalRodoviario', nome: 'rodoviário' },
    '2': { tag: 'aereo', schema: 'MDFeModalAereo', nome: 'aéreo' },
    '3': { tag: 'aquav', schema: 'MDFeModalAquaviario', nome: 'aquaviário' },
    '4': { tag: 'ferrov', schema: 'MDFeModalFerroviario', nome: 'ferroviário' },
};

export interface MDFeMontado {
    /** Chave de acesso (44 posições). */
    chMDFe: string;
    /** MDF-e normalizado, com os campos calculados pela lib (cDV, cMDF, verProc, qrCodMDFe...). */
    MDFe: LayoutMDFe;
    /** XML assinado, pronto para transmitir (sem compactação). */
    xmlAssinado: string;
    /** Texto do QR Code (`infMDFeSupl/qrCodMDFe`). */
    qrCodMDFe: string;
    /** XML isolado do modal, usado na validação do schema do modal. */
    modalXml: string;
    modalSchema: string;
}

/**
 * Autorização do MDF-e (modelo 58) — serviço síncrono `MDFeRecepcaoSinc`, método `mdfeRecepcao`.
 *
 *  - Cada MDF-e é transmitido em uma chamada própria (não existe lote); arrays de `MDFe` viram chamadas sequenciais.
 *  - O corpo de `mdfeDadosMsg` é o XML assinado compactado em GZip e convertido para Base64.
 *  - A chave de acesso, o DV, o `cMDF`, o QR Code e a assinatura são gerados pela lib.
 *  - O grupo `infModal` (xs:any) é montado a partir de `rodo`/`aereo`/`aquav`/`ferrov` e validado contra o XSD do modal.
 *  - Contingência off-line (`tpEmis=2`): a lib assina a chave no QR Code (`sign`); use `ExecGerarXml` para obter o XML/QR
 *    para impressão do DAMDFE e `ExecTransmitirContingencia` (ou `Exec`) para transmitir em até 168 horas.
 */
export class MDFEAutorizacaoService extends BaseNFE implements MDFEAutorizacaoServiceImpl {
    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl, metodo: string = METHOD_NAME) {
        super(environment, utility, xmlBuilder, metodo, axios, saveFiles, gerarConsulta);
    }

    protected setContentType(): 'application/soap+xml' {
        return 'application/soap+xml';
    }

    // ---------------------------------------------------------------- entrada

    private converterParaJson(data: MDFe | string): MDFe {
        if (typeof data === 'string') {
            return { MDFe: new XmlParser().convertXmlMdfeProcToJson(data).data.MDFe as LayoutMDFe };
        }
        if (!data || !data.MDFe) {
            throw new Error('Payload inválido: informe `{ MDFe: LayoutMDFe | LayoutMDFe[] }` ou o XML do MDF-e.');
        }
        return data;
    }

    private listar(data: MDFe | string): LayoutMDFe[] {
        const json = this.converterParaJson(data);
        const lista = Array.isArray(json.MDFe) ? json.MDFe : [json.MDFe];
        // clone: o payload do consumidor não é alterado; o resultado devolve o MDF-e normalizado
        return lista.map(mdfe => structuredClone(mdfe));
    }

    private validaDocumento(doc: string, campo: string): 'CPF' | 'CNPJ' {
        const { documentoValido, tipoDoDocumento } = new ValidaCPFCNPJ().validarCpfCnpj(String(doc));
        if (!documentoValido || tipoDoDocumento === 'Desconhecido') {
            throw new Error(tipoDoDocumento === 'Desconhecido'
                ? `Documento do ${campo} ausente ou inválido`
                : `${tipoDoDocumento} do ${campo} é inválido`);
        }
        return tipoDoDocumento;
    }

    // ----------------------------------------------------------------- montagem

    /** Troca `CNPJCPF` (alias interno) pelo campo `CNPJ` ou `CPF` do schema, validando o documento. */
    private normalizaEmitente(emit: any): { emit: any; documento: string } {
        const documento = String(emit.CNPJCPF ?? emit.CNPJ ?? emit.CPF ?? '');
        const tipo = this.validaDocumento(documento, 'emitente');
        const { CNPJCPF, CNPJ, CPF, ...resto } = emit;
        return { emit: { [tipo]: documento, ...resto }, documento };
    }

    private aplicarPadroes(mdfe: LayoutMDFe): void {
        const { dfe: { UF }, nfe: { ambiente } } = this.environment.getConfig();
        const ide: any = mdfe.infMDFe.ide;

        ide.cUF = ide.cUF ?? getCodIBGE(UF);
        ide.tpAmb = ide.tpAmb ?? ambiente;
        ide.mod = ide.mod ?? 58;
        ide.tpEmis = ide.tpEmis ?? TP_EMIS.NORMAL;
        ide.procEmi = ide.procEmi ?? 0;
        ide.verProc = ide.verProc || '1.0.0.0';
        ide.dhEmi = ide.dhEmi || format(new Date(), "yyyy-MM-dd'T'HH:mm:ssxxx");
    }

    private validar(mdfe: LayoutMDFe): void {
        const { nfe: { ambiente } } = this.environment.getConfig();
        const { ide, infSolicNFF } = mdfe.infMDFe as any;
        const tpEmis = Number(ide.tpEmis);

        if (Number(ide.tpAmb) !== Number(ambiente)) {
            throw new Error(`ide.tpAmb (${ide.tpAmb}) diverge do ambiente configurado (${ambiente}). O ambiente de recebimento rejeitaria o MDF-e (cStat 252).`);
        }
        if (Number(ide.mod) !== 58) {
            throw new Error('ide.mod deve ser 58 (MDF-e).');
        }
        if (![TP_EMIS.NORMAL, TP_EMIS.CONTINGENCIA, TP_EMIS.NFF].includes(tpEmis as any)) {
            throw new Error(`ide.tpEmis ${ide.tpEmis} inválido: use 1 (normal), 2 (contingência off-line) ou 3 (Regime Especial NFF).`);
        }
        if (tpEmis === TP_EMIS.NFF && !infSolicNFF) {
            throw new Error('Emissão pelo Regime Especial da NFF (tpEmis=3) exige o grupo infSolicNFF.');
        }
        if (tpEmis !== TP_EMIS.NFF && infSolicNFF) {
            throw new Error('infSolicNFF só pode ser informado quando tpEmis=3 (Regime Especial da NFF).');
        }
        if (!MODAIS[String(ide.modal)]) {
            throw new Error(`ide.modal ${ide.modal} inválido: use 1 (rodoviário), 2 (aéreo), 3 (aquaviário) ou 4 (ferroviário).`);
        }
    }

    /** Número de CT-e, NF-e e MDF-e relacionados nos municípios de descarregamento. */
    private contarDocumentos(infDoc: any): { qCTe: number; qNFe: number; qMDFe: number } {
        const total = { qCTe: 0, qNFe: 0, qMDFe: 0 };
        const municipios = infDoc?.infMunDescarga ? [].concat(infDoc.infMunDescarga) : [];
        for (const mun of municipios as any[]) {
            total.qCTe += mun.infCTe ? [].concat(mun.infCTe).length : 0;
            total.qNFe += mun.infNFe ? [].concat(mun.infNFe).length : 0;
            total.qMDFe += mun.infMDFeTransp ? [].concat(mun.infMDFeTransp).length : 0;
        }
        return total;
    }

    private preencherTotais(infMDFe: any): void {
        const { qCTe, qNFe, qMDFe } = this.contarDocumentos(infMDFe.infDoc);
        infMDFe.tot = infMDFe.tot ?? {};
        if (infMDFe.tot.qCTe === undefined && qCTe > 0) infMDFe.tot.qCTe = qCTe;
        if (infMDFe.tot.qNFe === undefined && qNFe > 0) infMDFe.tot.qNFe = qNFe;
        if (infMDFe.tot.qMDFe === undefined && qMDFe > 0) infMDFe.tot.qMDFe = qMDFe;
    }

    /** Monta o `infModal` (xs:any) a partir do grupo do modal informado, que precisa corresponder a `ide.modal`. */
    private montarModal(infMDFe: any): { infModal: any; modalXml: string; modalSchema: string } {
        const { tag, schema, nome } = MODAIS[String(infMDFe.ide.modal)];
        const { versaoModal, ...grupos } = infMDFe.infModal ?? {};

        const informados = Object.keys(grupos).filter(k => grupos[k] !== undefined);
        if (!grupos[tag]) {
            throw new Error(`ide.modal=${infMDFe.ide.modal} (${nome}) exige o grupo infModal.${tag}${informados.length ? `; informado: ${informados.join(', ')}` : ''}.`);
        }
        const extras = informados.filter(k => k !== tag);
        if (extras.length) {
            throw new Error(`infModal contém grupos de outro modal (${extras.join(', ')}); o modal ${nome} usa somente "${tag}".`);
        }

        const conteudo = ordenarModal(grupos[tag], tag);
        const modalXml = this.xmlBuilder.gerarXml({ $: { xmlns: MDFE_NAMESPACE }, ...conteudo }, tag, this.metodo);

        return {
            infModal: { $: { versaoModal: versaoModal ?? MDFE_VERSAO }, [tag]: conteudo },
            modalXml,
            modalSchema: schema,
        };
    }

    private resolverChave(mdfe: LayoutMDFe, emitDocumento: string): string {
        const infMDFe: any = mdfe.infMDFe;
        const ide = infMDFe.ide;

        if (infMDFe.Id) {
            const chave = String(infMDFe.Id).replace(/^MDFe/, '');
            const motivo = validarChaveMDFe(chave);
            if (motivo) throw new Error(`infMDFe.Id inválido: ${motivo}.`);
            return chave;
        }

        const cMDF = ide.cMDF ? String(ide.cMDF).padStart(8, '0') : gerarCodigoNumericoMDFe(ide.nMDF);
        const { chave } = montarChaveMDFe({
            cUF: ide.cUF,
            anoMes: anoMesDeDhEmi(ide.dhEmi),
            documento: documentoParaChave(emitDocumento),
            mod: ide.mod,
            serie: ide.serie,
            nMDF: ide.nMDF,
            tpEmis: ide.tpEmis,
            cMDF,
        });
        return chave;
    }

    /**
     * Monta, ordena conforme o schema e assina o XML de um único MDF-e, sem transmitir.
     * Não altera o objeto recebido: devolve o MDF-e normalizado em `MDFe`.
     */
    montar(entrada: LayoutMDFe): MDFeMontado {
        logger.info('Montando estrutura do XML em JSON', { context: 'MDFEAutorizacaoService' });

        const mdfe = structuredClone(entrada) as LayoutMDFe;
        delete (mdfe as any).Signature;
        const infMDFe: any = mdfe.infMDFe;
        if (!infMDFe?.ide || !infMDFe.emit) {
            throw new Error('MDF-e inválido: os grupos infMDFe.ide e infMDFe.emit são obrigatórios.');
        }

        this.aplicarPadroes(mdfe);
        this.validar(mdfe);

        const { emit, documento } = this.normalizaEmitente(infMDFe.emit);
        infMDFe.emit = emit;

        const chMDFe = this.resolverChave(mdfe, documento);
        const ide = infMDFe.ide;
        ide.cMDF = chMDFe.substring(35, 43);
        ide.cDV = chMDFe.substring(43);

        this.chaveNfe = chMDFe;

        this.preencherTotais(infMDFe);
        const { infModal, modalXml, modalSchema } = this.montarModal(infMDFe);
        infMDFe.infModal = infModal;

        const { Id, versao, ...conteudo } = infMDFe;
        const ordenado: any = ordenarInfMDFe(conteudo);
        // `infModal` é montado à parte (atributo versaoModal)
        ordenado.infModal = infModal;

        const tpEmis = Number(ide.tpEmis);
        const url = this.utility.getWebServiceUrl('MDFeQrCode', false, MDFE_VERSAO, 'MDFe');
        const qrCodMDFe = (mdfe as any).infMDFeSupl?.qrCodMDFe
            || gerarQrCodeMDFe({
                url,
                chMDFe,
                tpAmb: ide.tpAmb,
                privateKey: emContingencia(tpEmis) ? this.environment.getCertKey() : undefined,
            });

        const xmlObject = {
            $: { xmlns: MDFE_NAMESPACE },
            infMDFe: { $: { versao: MDFE_VERSAO, Id: `MDFe${chMDFe}` }, ...ordenado },
            infMDFeSupl: { qrCodMDFe },
        };

        const xml = this.xmlBuilder.gerarXml(xmlObject, 'MDFe', this.metodo);
        const xmlAssinado = this.xmlBuilder.assinarXML(xml, 'infMDFe');

        (mdfe as any).infMDFeSupl = { qrCodMDFe };
        infMDFe.Id = `MDFe${chMDFe}`;
        infMDFe.versao = MDFE_VERSAO;

        return { chMDFe, MDFe: mdfe, xmlAssinado, qrCodMDFe, modalXml, modalSchema };
    }

    protected gerarXml(mdfe: LayoutMDFe): string {
        return this.montar(mdfe).xmlAssinado;
    }

    // ---------------------------------------------------------------- validação

    private async validarSchema(xml: string, metodo: string): Promise<void> {
        const { lib } = this.environment.getConfig() as any;
        try {
            if (lib?.useForSchemaValidation !== 'validateSchemaJsBased') {
                await this.utility.validateSchemaJavaBased(xml, metodo);
            } else {
                await this.utility.validateSchemaJsBased(xml, metodo);
            }
        } catch (error: any) {
            logger.error('Erro de validação de schema do MDF-e', error, { context: 'MDFEAutorizacaoService', schema: metodo });
            throw new Error(error?.message ?? String(error));
        }
    }

    // ------------------------------------------------------------ transmissão

    private compactarXml(xml: string): string {
        return Buffer.from(pako.gzip(xml)).toString('base64');
    }

    private extrairProtocoloXml(xmlRetorno: unknown): string | undefined {
        if (typeof xmlRetorno !== 'string') return undefined;
        return xmlRetorno.match(/<protMDFe[\s\S]*?<\/protMDFe>/)?.[0];
    }

    /** `mdfeProc` = MDF-e assinado + protocolo, no formato de armazenamento/distribuição. */
    private montarProc(xmlAssinado: string, protXml?: string): string | undefined {
        if (!protXml) return undefined;
        return `<?xml version="1.0" encoding="UTF-8"?><mdfeProc versao="${MDFE_VERSAO}" xmlns="${MDFE_NAMESPACE}">${xmlAssinado}${protXml}</mdfeProc>`;
    }

    private async autorizarUm(entrada: LayoutMDFe): Promise<MDFeAutorizacaoResultadoItem> {
        let xmlAssinado = '';
        let xmlConsultaSoap = '';
        let responseInJson: GenericObject | undefined;
        let xmlRetorno: AxiosResponse<any, any> = {} as AxiosResponse<any, any>;
        const ContentType = this.setContentType();

        try {
            const montado = this.montar(entrada);
            xmlAssinado = montado.xmlAssinado;

            await this.validarSchema(xmlAssinado, SCHEMA_MDFE);
            await this.validarSchema(montado.modalXml, montado.modalSchema);

            const { xmlFormated, agent, webServiceUrl, action } = await this.gerarConsulta.gerarConsulta(
                this.compactarXml(xmlAssinado),
                this.metodo,
                true,
                MDFE_VERSAO,
                'MDFe',
                false,
                '',
                'mdfeDadosMsg'
            );
            xmlConsultaSoap = xmlFormated;

            xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);
            responseInJson = this.utility.verificaRejeicao(xmlRetorno.data, this.metodo);

            return {
                MDFe: montado.MDFe,
                protMDFe: (responseInJson as any)?.protMDFe,
                xmlAssinado,
                xmlProc: this.montarProc(xmlAssinado, this.extrairProtocoloXml(xmlRetorno.data)),
            };
        } finally {
            this.utility.salvaConsulta(xmlAssinado, xmlConsultaSoap, this.metodo);
            this.utility.salvaRetorno(xmlRetorno.data, responseInJson, this.metodo);
        }
    }

    protected async autorizar(mdfes: LayoutMDFe[]): Promise<MDFeAutorizacaoResultado> {
        const resultados: MDFeAutorizacaoResultadoItem[] = [];
        for (const mdfe of mdfes) {
            resultados.push(await this.autorizarUm(mdfe));
        }

        const xMotivo = resultados.map(r => ({
            chMDFe: r.protMDFe?.infProt?.chMDFe,
            cStat: r.protMDFe?.infProt?.cStat,
            xMotivo: r.protMDFe?.infProt?.xMotivo,
        }));
        const success = resultados.every(r => String(r.protMDFe?.infProt?.cStat) === '100');

        logger.info('MDF-e transmitido(s)', { context: 'MDFEAutorizacaoService' });

        return { success, xMotivo, xmls: resultados };
    }

    /** Autoriza um ou mais MDF-e (payload JSON, ou XML `mdfeProc`/`MDFe`). */
    async Exec(data: MDFe | string): Promise<MDFeAutorizacaoResultado> {
        return this.autorizar(this.listar(data));
    }

    /**
     * Gera o XML assinado e o QR Code sem transmitir — fluxo da contingência off-line: gere com `ide.tpEmis=2`,
     * imprima o DAMDFE e transmita depois com `ExecTransmitirContingencia`.
     */
    async ExecGerarXml(data: MDFe | string): Promise<MDFeMontado[]> {
        const montados: MDFeMontado[] = [];
        for (const mdfe of this.listar(data)) {
            const montado = this.montar(mdfe);
            await this.validarSchema(montado.xmlAssinado, SCHEMA_MDFE);
            await this.validarSchema(montado.modalXml, montado.modalSchema);
            montados.push(montado);
        }
        return montados;
    }

    /**
     * Transmite MDF-e emitidos em contingência off-line (`tpEmis=2`) após o restabelecimento do serviço.
     * Mantém a chave de acesso e o `cMDF` originais (informe `ide.cMDF` e `ide.dhEmi` do MDF-e emitido) e respeita o
     * prazo de 168 horas contado da emissão.
     */
    async ExecTransmitirContingencia(data: MDFe | string): Promise<MDFeAutorizacaoResultado> {
        const mdfes = this.listar(data);
        for (const mdfe of mdfes) {
            const { tpEmis, dhEmi, cMDF } = mdfe.infMDFe.ide as any;
            if (Number(tpEmis) !== TP_EMIS.CONTINGENCIA) {
                throw new Error(`MDFE_TransmitirContingencia: tpEmis=${tpEmis} inválido. Use apenas tpEmis=2 (contingência off-line).`);
            }
            if (!cMDF && !(mdfe.infMDFe as any).Id) {
                throw new Error('MDFE_TransmitirContingencia: informe ide.cMDF (ou infMDFe.Id) do MDF-e emitido em contingência para manter a mesma chave de acesso.');
            }
            if (dhEmi && horasDesdeEmissao(dhEmi) > PRAZO_CONTINGENCIA_HORAS) {
                throw new Error(`Prazo de ${PRAZO_CONTINGENCIA_HORAS} horas para transmitir o MDF-e emitido em contingência excedido (emitido em ${dhEmi}).`);
            }
        }
        return this.autorizar(mdfes);
    }
}

export default MDFEAutorizacaoService;
