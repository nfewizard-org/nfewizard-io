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
import { format } from 'date-fns';
import { Environment, Utility, XmlBuilder, ValidaCPFCNPJ, logger } from '@nfewizard/shared';
import { GerarConsultaImpl, SaveFilesImpl, MDFERecepcaoEventoServiceImpl, GenericObject } from '@nfewizard/types/shared';
import { EventoMDFe, TipoEventoMDFe, MDFeEventoResultado } from '@nfewizard/types/mdfe';
import { MDFEBaseService, MDFE_VERSAO, MDFE_NAMESPACE } from '../util/MDFeBaseService.js';
import { autorDaChave, validarChaveMDFe } from '../util/MDFeChaveAcesso.js';
import { ordenarEvento } from '../util/ordenarPorSchema.js';

const METHOD_NAME = 'MDFeRecepcaoEvento';

/** Tag raiz do grupo específico (`detEvento/<tag>`) por tipo de evento. */
export const TAG_EVENTO: Record<string, string> = {
    '110111': 'evCancMDFe',
    '110112': 'evEncMDFe',
    '110114': 'evIncCondutorMDFe',
    '110115': 'evIncDFeMDFe',
    '110116': 'evPagtoOperMDFe',
    '110117': 'evConfirmaServMDFe',
    '110118': 'evAlteracaoPagtoServMDFe',
};

/** `descEvento` exigido pelo schema de cada evento (valores sem acento onde o XSD assim define). */
export const DESC_EVENTO: Record<string, string> = {
    '110111': 'Cancelamento',
    '110112': 'Encerramento',
    '110114': 'Inclusao Condutor',
    '110115': 'Inclusão DF-e',
    '110116': 'Pagamento Operação MDF-e',
    '110117': 'Confirmação Serviço Transporte',
    '110118': 'Alteração Pagamento Serviço MDFe',
};

const NOME_EVENTO: Record<string, string> = {
    '110111': 'Cancelamento',
    '110112': 'Encerramento',
    '110114': 'Inclusão de Condutor',
    '110115': 'Inclusão de DF-e',
    '110116': 'Pagamento da Operação de Transporte',
    '110117': 'Confirmação do Serviço de Transporte',
    '110118': 'Alteração do Pagamento do Serviço de Transporte',
};

/** Eventos cujo autor não é o emitente da chave (o contratante): CNPJ/CPF do autor é obrigatório. */
const EVENTOS_DE_TERCEIROS = ['110117'];

/** Eventos que admitem uma única ocorrência (`nSeqEvento` = 1). */
const EVENTOS_SEQ_UNICO = ['110111', '110112'];

/**
 * Motor genérico de registro de eventos do MDF-e (`MDFeRecepcaoEvento`, método `mdfeRecepcaoEvento`).
 * O serviço recebe `eventoMDFe` diretamente (um evento por chamada, sem lote). Cada evento concreto
 * (Cancelamento, Encerramento, ...) é uma subclasse que fixa o `tpEvento` esperado.
 */
export class MDFERecepcaoEventoService extends MDFEBaseService implements MDFERecepcaoEventoServiceImpl {
    /** Quando definido, só aceita eventos desse tipo e preenche `tpEvento` se omitido. */
    protected tpEventoFixo?: string;

    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, METHOD_NAME, axios, saveFiles, gerarConsulta);
    }

    /** Id do evento: "ID" + tpEvento + chMDFe + nSeqEvento (2 ou 3 dígitos) = 54 ou 55 caracteres. */
    protected getID(tpEvento: string, chMDFe: string, nSeqEvento: number): string {
        if (typeof tpEvento !== 'string' || !/^\d{6}$/.test(tpEvento)) {
            throw new Error('tpEvento deve ser uma string com 6 dígitos.');
        }
        const motivo = validarChaveMDFe(chMDFe);
        if (motivo) {
            throw new Error(`Chave de acesso do MDF-e inválida: ${motivo}.`);
        }
        if (!Number.isInteger(nSeqEvento) || nSeqEvento < 1 || nSeqEvento > 999) {
            throw new Error('nSeqEvento deve ser um número inteiro entre 1 e 999.');
        }
        return `ID${tpEvento}${chMDFe}${String(nSeqEvento).padStart(nSeqEvento > 99 ? 3 : 2, '0')}`;
    }

    private resolverTipo(evento: TipoEventoMDFe): TipoEventoMDFe {
        const tpEvento = (evento.tpEvento ?? this.tpEventoFixo) as string | undefined;
        if (!tpEvento) {
            throw new Error('tpEvento é obrigatório.');
        }
        if (this.tpEventoFixo && tpEvento !== this.tpEventoFixo) {
            throw new Error(`tpEvento ${tpEvento} incompatível com este método (esperado ${this.tpEventoFixo}).`);
        }
        if (!TAG_EVENTO[tpEvento]) {
            throw new Error(`tpEvento ${tpEvento} não suportado por este serviço.`);
        }
        return { ...evento, tpEvento } as TipoEventoMDFe;
    }

    /** Validações locais (antes de consumir a SEFAZ) dos grupos específicos mais sujeitos a erro. */
    protected validarDetalhe(evento: TipoEventoMDFe, nSeqEvento: number): void {
        const { tpEvento } = evento;
        const det: any = evento.detEvento;

        if (EVENTOS_SEQ_UNICO.includes(tpEvento) && nSeqEvento !== 1) {
            throw new Error(`O evento ${tpEvento} admite somente nSeqEvento=1.`);
        }
        if (tpEvento === '110111' && String(det.xJust ?? '').length < 15) {
            throw new Error('xJust (justificativa do cancelamento) deve ter no mínimo 15 caracteres.');
        }
        if (tpEvento === '110114') {
            const cpf = String(det.condutor?.CPF ?? '');
            const { documentoValido, tipoDoDocumento } = new ValidaCPFCNPJ().validarCpfCnpj(cpf);
            if (!documentoValido || tipoDoDocumento !== 'CPF') {
                throw new Error('CPF do condutor inválido.');
            }
        }
        if (tpEvento === '110116' || tpEvento === '110118') {
            this.validarPagamento(det.infPag);
        }
    }

    /** Regras K07-K16 (Pagamento da Operação) e K05-K14 (Alteração do Pagamento). */
    private validarPagamento(infPag: any): void {
        const itens: any[] = infPag === undefined ? [] : [].concat(infPag);
        if (!itens.length) throw new Error('infPag é obrigatório no evento de pagamento.');

        for (const pag of itens) {
            const comps: any[] = pag.Comp === undefined ? [] : [].concat(pag.Comp);
            const soma = comps.reduce((acc, c) => acc + Number(c.vComp), 0);
            if (Math.abs(soma - Number(pag.vContrato)) > 0.011) {
                throw new Error('A soma dos componentes do pagamento (Comp.vComp) deve ser igual a vContrato (tolerância de R$ 0,01).');
            }
            const prazos: any[] = pag.infPrazo === undefined ? [] : [].concat(pag.infPrazo);
            if (Number(pag.indPag) === 1) {
                if (!prazos.length) throw new Error('indPag=1 (a prazo) exige o grupo infPrazo.');
                const somaParcelas = prazos.reduce((acc, p) => acc + Number(p.vParcela), 0) + Number(pag.vAdiant ?? 0);
                if (Math.abs(somaParcelas - Number(pag.vContrato)) > 0.011) {
                    throw new Error('vParcela + vAdiant deve ser igual a vContrato (tolerância de R$ 0,01).');
                }
                prazos.forEach((p, i) => {
                    if (Number(p.nParcela) !== i + 1) {
                        throw new Error(`nParcela inválido (${p.nParcela}): as parcelas devem ser sequenciais e consecutivas.`);
                    }
                    if (i > 0 && String(p.dVenc) <= String(prazos[i - 1].dVenc)) {
                        throw new Error(`dVenc da parcela ${p.nParcela} deve ser posterior ao da parcela anterior.`);
                    }
                });
            } else {
                if (prazos.length) throw new Error('indPag=0 (à vista) não admite o grupo infPrazo.');
                if (pag.vAdiant !== undefined) throw new Error('indPag=0 (à vista) não admite vAdiant.');
            }
        }
    }

    private montarDetEvento(evento: TipoEventoMDFe) {
        const tag = TAG_EVENTO[evento.tpEvento];
        const detalhe: any = { ...evento.detEvento };
        detalhe.descEvento = detalhe.descEvento ?? DESC_EVENTO[evento.tpEvento];

        if (evento.tpEvento === '110115') {
            detalhe.infDoc = detalhe.infDoc === undefined ? [] : [].concat(detalhe.infDoc);
        }

        return { [tag]: ordenarEvento(detalhe, tag) };
    }

    /** XML (assinado) do evento e a parte específica isolada para validação de schema. */
    montar(entrada: TipoEventoMDFe): { xml: string; detalheXml: string; tpEvento: string; chMDFe: string; nSeqEvento: number } {
        logger.info('Montando estrutura do XML em JSON', { context: 'MDFERecepcaoEventoService' });

        const evento = this.resolverTipo(entrada);
        const { nfe: { ambiente } } = this.environment.getConfig();
        const { chMDFe, tpEvento, CNPJ, CPF, cOrgao, dhEvento, versaoEvento, infSolicNFF } = evento;
        const nSeqEvento = Number(evento.nSeqEvento ?? 1);

        if (EVENTOS_DE_TERCEIROS.includes(tpEvento) && !CNPJ && !CPF) {
            throw new Error(`O evento ${tpEvento} é de autoria do contratante: informe CNPJ ou CPF do autor.`);
        }
        if (CNPJ && CPF) {
            throw new Error('Informe CNPJ ou CPF do autor do evento (apenas um).');
        }

        const idEvento = this.getID(tpEvento, chMDFe, nSeqEvento);
        this.validarDetalhe(evento, nSeqEvento);

        const autor = CNPJ ? { CNPJ } : CPF ? { CPF } : autorDaChave(chMDFe);
        const det = this.montarDetEvento(evento);
        const tag = TAG_EVENTO[tpEvento];

        const eventoObject: any = {
            $: { versao: MDFE_VERSAO, xmlns: MDFE_NAMESPACE },
            infEvento: {
                $: { Id: idEvento },
                cOrgao: cOrgao ?? Number(chMDFe.substring(0, 2)),
                tpAmb: ambiente,
                ...autor,
                chMDFe,
                dhEvento: dhEvento || format(new Date(), "yyyy-MM-dd'T'HH:mm:ssxxx"),
                tpEvento,
                nSeqEvento,
                detEvento: {
                    $: { versaoEvento: versaoEvento || MDFE_VERSAO },
                    ...det,
                },
                ...(infSolicNFF ? { infSolicNFF } : {}),
            },
        };

        const xml = this.xmlBuilder.gerarXml(eventoObject, 'eventoMDFe', this.metodo);
        const detalheXml = this.xmlBuilder.gerarXml({ $: { xmlns: MDFE_NAMESPACE }, ...(det[tag] as object) }, tag, this.metodo);

        return { xml: this.xmlBuilder.assinarXML(xml, 'infEvento'), detalheXml, tpEvento, chMDFe, nSeqEvento };
    }

    protected gerarXml(evento: TipoEventoMDFe): string {
        return this.montar(evento).xml;
    }

    private async validarDetalheSchema(detalheXml: string, tpEvento: string): Promise<void> {
        const { lib } = this.environment.getConfig() as any;
        const metodo = `MDFeEvento_${tpEvento}`;
        try {
            if (lib?.useForSchemaValidation !== 'validateSchemaJsBased') {
                await this.utility.validateSchemaJavaBased(detalheXml, metodo);
            } else {
                await this.utility.validateSchemaJsBased(detalheXml, metodo);
            }
        } catch (error: any) {
            logger.error('Erro de validação de schema do evento', error, { context: 'MDFERecepcaoEventoService', schema: metodo });
            throw new Error(error?.message ?? String(error));
        }
    }

    private extrairProcEvento(xmlEvento: string, xmlRetorno: unknown): string | undefined {
        if (typeof xmlRetorno !== 'string') return undefined;
        const ret = xmlRetorno.match(/<retEventoMDFe[\s\S]*?<\/retEventoMDFe>/)?.[0];
        if (!ret) return undefined;
        return `<?xml version="1.0" encoding="UTF-8"?><procEventoMDFe versao="${MDFE_VERSAO}" xmlns="${MDFE_NAMESPACE}">${xmlEvento}${ret}</procEventoMDFe>`;
    }

    /** Transmite um único evento (uma chamada ao serviço). */
    private async enviarUm(evento: TipoEventoMDFe): Promise<{ retorno: GenericObject; xmlProc?: string }> {
        let xmlEvento = '';
        let xmlConsultaSoap = '';
        let responseInJson: GenericObject | undefined;
        let xmlRetorno: AxiosResponse<any, any> = {} as AxiosResponse<any, any>;
        const ContentType = this.setContentType();

        try {
            const montado = this.montar(evento);
            xmlEvento = montado.xml;
            await this.validarDetalheSchema(montado.detalheXml, montado.tpEvento);

            const { xmlFormated, agent, webServiceUrl, action } = await this.gerarConsulta.gerarConsulta(
                xmlEvento,
                this.metodo,
                true,
                this.versaoServico,
                'MDFe',
                false,
                '',
                'mdfeDadosMsg'
            );
            xmlConsultaSoap = xmlFormated;

            xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);
            responseInJson = this.utility.verificaRejeicao(xmlRetorno.data, this.metodo);

            return { retorno: responseInJson, xmlProc: this.extrairProcEvento(xmlEvento, xmlRetorno.data) };
        } catch (error: any) {
            logger.error(``, error, { context: this.constructor.name, method: this.metodo });
            throw error;
        } finally {
            this.utility.salvaConsulta(xmlEvento, xmlConsultaSoap, this.metodo);
            this.utility.salvaRetorno(xmlRetorno.data, responseInJson, this.metodo);
        }
    }

    async Exec(data: EventoMDFe | { evento: any }): Promise<MDFeEventoResultado> {
        const eventos = (Array.isArray(data.evento) ? data.evento : [data.evento]) as TipoEventoMDFe[];

        const response: MDFeEventoResultado['response'] = [];
        for (const evento of eventos) {
            const { retorno, xmlProc } = await this.enviarUm(evento);
            const inf: any = (retorno as any)?.infEvento ?? {};
            response.push({
                chMDFe: inf.chMDFe || evento.chMDFe,
                tpEvento: inf.tpEvento || evento.tpEvento || this.tpEventoFixo,
                cStat: inf.cStat,
                xMotivo: inf.xMotivo,
                nProt: inf.nProt,
                xmlProc,
                response: retorno,
            });
        }

        const xMotivos = response.map(({ chMDFe, tpEvento, cStat, xMotivo }) => ({
            chMDFe,
            tpEvento: NOME_EVENTO[String(tpEvento)] ?? tpEvento,
            cStat,
            xMotivo,
        }));
        const success = response.every(r => ['135', '136', '134'].includes(String(r.cStat)));

        return { success, xMotivos, response };
    }
}

export default MDFERecepcaoEventoService;
