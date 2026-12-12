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

import { NFeWizardProps } from '@nfewizard/types/shared';
import {
    MDFe, MDFeAutorizacaoResultado, MDFeEventoResultado, ConsultaMDFe, DFePorNSUMDFe, DFePorUltimoNSUMDFe,
    ConsultaNaoEncerradosMDFe, EventoMDFePayload, EventoMDFeCancelamento, EventoMDFeEncerramento,
    EventoMDFeInclusaoCondutor, EventoMDFeInclusaoDFe, EventoMDFePagamentoOperacao,
    EventoMDFeConfirmacaoServico, EventoMDFeAlteracaoPagamento, TipoEventoMDFe,
} from '@nfewizard/types/mdfe';
import { Environment, Utility, XmlBuilder, GerarConsulta, SaveFiles, logger } from '@nfewizard/shared';
import { AxiosInstance } from 'axios';
import { MDFEStatusServicoService } from './services/MDFEStatusServico/MDFEStatusServicoService.js';
import { MDFEStatusServico } from './operations/MDFEStatusServico/MDFEStatusServico.js';
import { MDFEConsultaProtocoloService } from './services/MDFEConsultaProtocolo/MDFEConsultaProtocoloService.js';
import { MDFEConsultaProtocolo } from './operations/MDFEConsultaProtocolo/MDFEConsultaProtocolo.js';
import { MDFEConsultaNaoEncerradosService } from './services/MDFEConsultaNaoEncerrados/MDFEConsultaNaoEncerradosService.js';
import { MDFEConsultaNaoEncerrados } from './operations/MDFEConsultaNaoEncerrados/MDFEConsultaNaoEncerrados.js';
import { MDFEDistribuicaoDFeService } from './services/MDFEDistribuicaoDFe/MDFEDistribuicaoDFeService.js';
import { MDFEDistribuicaoDFe } from './operations/MDFEDistribuicaoDFe/MDFEDistribuicaoDFe.js';
import { MDFEAutorizacaoService, MDFeMontado } from './services/MDFEAutorizacao/MDFEAutorizacaoService.js';
import { MDFEAutorizacao } from './operations/MDFEAutorizacao/MDFEAutorizacao.js';
import { MDFERecepcaoEvento } from './operations/MDFERecepcaoEvento/MDFERecepcaoEvento.js';
import { MDFECancelamentoService } from './services/MDFERecepcaoEvento/MDFECancelamentoService.js';
import { MDFEEncerramentoService } from './services/MDFERecepcaoEvento/MDFEEncerramentoService.js';
import { MDFEInclusaoCondutorService } from './services/MDFERecepcaoEvento/MDFEInclusaoCondutorService.js';
import { MDFEInclusaoDFeService } from './services/MDFERecepcaoEvento/MDFEInclusaoDFeService.js';
import { MDFEPagamentoOperacaoService } from './services/MDFERecepcaoEvento/MDFEPagamentoOperacaoService.js';
import { MDFEConfirmacaoServicoService } from './services/MDFERecepcaoEvento/MDFEConfirmacaoServicoService.js';
import { MDFEAlteracaoPagamentoService } from './services/MDFERecepcaoEvento/MDFEAlteracaoPagamentoService.js';

/**
 * Classe principal para operações de MDF-e (Manifesto Eletrônico de Documentos Fiscais, modelo 58).
 * Segue o mesmo padrão do `NFeWizard`/`CTEWizard`: `NFE_LoadEnvironment` e métodos `MDFE_*`.
 *
 * Todos os serviços do MDF-e são atendidos pelo Ambiente Nacional (SEFAZ Virtual RS), independentemente da UF.
 */
export class MDFEWizard {
    private config: NFeWizardProps = {} as NFeWizardProps;
    private environment: Environment = {} as Environment;
    private utility: Utility = {} as Utility;
    private xmlBuilder: XmlBuilder = {} as XmlBuilder;
    private axios: AxiosInstance = {} as AxiosInstance;
    private saveFiles: SaveFiles = {} as SaveFiles;
    private gerarConsulta: GerarConsulta = {} as GerarConsulta;

    constructor() {
        // Construtor vazio - environment será carregado via NFE_LoadEnvironment
    }

    /**
     * Carrega as configurações do ambiente (mesmo formato do pacote principal).
     * @param config - Configurações do NFeWizard
     */
    async NFE_LoadEnvironment({ config }: { config: NFeWizardProps }) {
        try {
            this.config = config;
            this.environment = new Environment(this.config);
            const { axios } = await this.environment.loadEnvironment();
            this.axios = axios;

            this.utility = new Utility(this.environment);
            this.saveFiles = new SaveFiles(this.environment, this.utility);

            this.xmlBuilder = new XmlBuilder(this.environment);
            this.gerarConsulta = new GerarConsulta(this.environment, this.utility, this.xmlBuilder);
        } catch (error) {
            logger.error(``, error, { context: 'NFE_LoadEnvironment' });
            throw new Error(`Erro ao inicializar a lib: ${error}`);
        }
    }

    private deps() {
        return [this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta] as const;
    }

    private async executar<T>(contexto: string, fn: () => Promise<T>): Promise<T> {
        try {
            return await fn();
        } catch (error) {
            logger.error(``, error, { context: contexto });
            throw error;
        }
    }

    /**
     * Consulta o status do serviço do Ambiente Autorizador.
     * @returns cStat 107=em operação, 108=paralisado momentaneamente, 109=paralisado sem previsão.
     * Aguarde no mínimo 3 minutos entre consultas em loop.
     */
    async MDFE_ConsultaStatusServico(): Promise<any> {
        return this.executar('MDFE_ConsultaStatusServico', async () => {
            const response = await new MDFEStatusServico(new MDFEStatusServicoService(...this.deps())).Exec();
            if (response?.cStat) {
                console.table([{ Status: response.cStat, Motivo: response.xMotivo, TempoMedio: response.tMed || '-' }]);
            }
            return response;
        });
    }

    /**
     * Consulta a situação do MDF-e pela chave de acesso (limitada a 180 dias da emissão).
     * @returns cStat 100=autorizado, 101=cancelamento homologado, 132=encerramento homologado
     */
    async MDFE_ConsultaProtocolo(chMDFe: string): Promise<any> {
        return this.executar('MDFE_ConsultaProtocolo', async () => {
            const response = await new MDFEConsultaProtocolo(new MDFEConsultaProtocoloService(...this.deps())).Exec(chMDFe);
            if (response?.cStat) {
                console.table([{ Status: response.cStat, Motivo: response.xMotivo }]);
            }
            return response;
        });
    }

    /**
     * Consulta os MDF-e autorizados e não encerrados do emitente.
     * @returns cStat 111 (há MDF-e não encerrados) ou 112 (nenhum)
     */
    async MDFE_ConsultaNaoEncerrados(data: ConsultaNaoEncerradosMDFe): Promise<any> {
        return this.executar('MDFE_ConsultaNaoEncerrados', async () => {
            const response = await new MDFEConsultaNaoEncerrados(new MDFEConsultaNaoEncerradosService(...this.deps())).Exec(data);
            if (response?.cStat) {
                console.table([{ Status: response.cStat, Motivo: response.xMotivo }]);
            }
            return response;
        });
    }

    /**
     * Autoriza um ou mais MDF-e (modelo 58). Aceita o payload em JSON (`{ MDFe: LayoutMDFe | LayoutMDFe[] }`)
     * ou um XML já montado (`mdfeProc`/`MDFe`). Cada MDF-e é transmitido em uma chamada síncrona separada.
     * A lib calcula a chave de acesso, DV, `cMDF`, QR Code e assina o XML.
     * @returns `{ success, xMotivo, xmls }` — em `xmls[i]`: MDFe normalizado, `protMDFe`, `xmlAssinado` e `xmlProc` (mdfeProc).
     */
    async MDFE_Autorizacao(data: MDFe | string): Promise<MDFeAutorizacaoResultado> {
        return this.executar('MDFE_Autorizacao', async () => {
            const response = await new MDFEAutorizacao(new MDFEAutorizacaoService(...this.deps())).Exec(data);
            if (response?.xMotivo?.length) {
                console.table(response.xMotivo.map((item: any) => ({ Chave: item.chMDFe || '-', Status: item.cStat, Motivo: item.xMotivo })));
            }
            return response;
        });
    }

    /**
     * Gera o XML assinado e o QR Code do MDF-e **sem transmitir**. Use na contingência off-line (`ide.tpEmis=2`):
     * emita, imprima o DAMDFE e, restabelecido o serviço, transmita com `MDFE_TransmitirContingencia` em até 168 horas.
     */
    async MDFE_GerarXml(data: MDFe | string): Promise<MDFeMontado[]> {
        return this.executar('MDFE_GerarXml', async () => new MDFEAutorizacaoService(...this.deps()).ExecGerarXml(data));
    }

    /**
     * Transmite MDF-e emitidos em contingência off-line (`tpEmis=2`), mantendo a mesma chave de acesso (informe o
     * `ide.cMDF` e `ide.dhEmi` do documento emitido). Prazo de 168 horas contado da emissão.
     */
    async MDFE_TransmitirContingencia(data: MDFe | string): Promise<MDFeAutorizacaoResultado> {
        return this.executar('MDFE_TransmitirContingencia', async () =>
            new MDFEAutorizacao(new MDFEAutorizacaoService(...this.deps())).ExecTransmitirContingencia(data));
    }

    // ------------------------------------------------------------------ eventos

    private logEventoResultado(response: MDFeEventoResultado) {
        if (response?.xMotivos?.length) {
            console.table(response.xMotivos.map(item => ({
                Chave: item.chMDFe || '-',
                Evento: item.tpEvento,
                Status: item.cStat,
                Motivo: item.xMotivo,
            })));
        }
    }

    private async executarEvento<T extends TipoEventoMDFe>(
        contexto: string,
        service: { Exec(data: any): Promise<MDFeEventoResultado> },
        data: EventoMDFePayload<T>
    ): Promise<MDFeEventoResultado> {
        return this.executar(contexto, async () => {
            const response = await new MDFERecepcaoEvento(service as any).Exec(data);
            this.logEventoResultado(response);
            return response;
        });
    }

    /**
     * Cancela um MDF-e (evento 110111). Prazo: 24 horas da autorização (168 h no Regime Especial NFF), salvo
     * liberação do Fisco. Não cancela MDF-e encerrado, nem com circulação registrada.
     */
    async MDFE_Cancelamento(data: EventoMDFePayload<EventoMDFeCancelamento>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_Cancelamento', new MDFECancelamentoService(...this.deps()), data);
    }

    /** Encerra o MDF-e (110112) informando UF e município de encerramento. `indEncPorTerceiro=1` para transportador terceiro. */
    async MDFE_Encerramento(data: EventoMDFePayload<EventoMDFeEncerramento>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_Encerramento', new MDFEEncerramentoService(...this.deps()), data);
    }

    /** Inclui condutor (110114) em MDF-e do modal rodoviário. */
    async MDFE_InclusaoCondutor(data: EventoMDFePayload<EventoMDFeInclusaoCondutor>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_InclusaoCondutor', new MDFEInclusaoCondutorService(...this.deps()), data);
    }

    /** Inclui NF-e (110115) em MDF-e emitido com carregamento posterior (`indCarregaPosterior=1`). */
    async MDFE_InclusaoDFe(data: EventoMDFePayload<EventoMDFeInclusaoDFe>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_InclusaoDFe', new MDFEInclusaoDFeService(...this.deps()), data);
    }

    /** Pagamento da operação de transporte (110116): TAC-Agregado ou equiparado, modal rodoviário. */
    async MDFE_PagamentoOperacao(data: EventoMDFePayload<EventoMDFePagamentoOperacao>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_PagamentoOperacao', new MDFEPagamentoOperacaoService(...this.deps()), data);
    }

    /** Confirmação do serviço de transporte (110117). Autor: contratante — informe seu CNPJ/CPF. */
    async MDFE_ConfirmacaoServico(data: EventoMDFePayload<EventoMDFeConfirmacaoServico>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_ConfirmacaoServico', new MDFEConfirmacaoServicoService(...this.deps()), data);
    }

    /** Alteração do pagamento do serviço de transporte (110118), modal rodoviário. */
    async MDFE_AlteracaoPagamento(data: EventoMDFePayload<EventoMDFeAlteracaoPagamento>): Promise<MDFeEventoResultado> {
        return this.executarEvento('MDFE_AlteracaoPagamento', new MDFEAlteracaoPagamentoService(...this.deps()), data);
    }

    // ------------------------------------------------------------- distribuição

    private async distribuir(contexto: string, data: ConsultaMDFe) {
        return this.executar(contexto, async () => {
            const response = await new MDFEDistribuicaoDFe(new MDFEDistribuicaoDFeService(...this.deps())).Exec(data);
            const ret = response?.data?.retDistDFeInt ?? response?.data;
            if (ret?.cStat) {
                console.table([{
                    Status: ret.cStat,
                    Motivo: ret.xMotivo,
                    UltNSU: ret.ultNSU || '-',
                    MaxNSU: ret.maxNSU || '-',
                    Arquivos: response.filesList?.length || 0,
                }]);
            }
            return response;
        });
    }

    /** Distribuição de DF-e do MDF-e (`distNSU` ou `consNSU`). */
    async MDFE_DistribuicaoDFe(data: ConsultaMDFe) {
        return this.distribuir('MDFE_DistribuicaoDFe', data);
    }

    /** Distribuição de DF-e a partir do último NSU recebido. Se `ultNSU` = `maxNSU`, aguarde 1 hora. */
    async MDFE_DistribuicaoDFePorUltNSU(data: DFePorUltimoNSUMDFe) {
        return this.distribuir('MDFE_DistribuicaoDFePorUltNSU', data);
    }

    /** Consulta pontual de um NSU específico (fecha lacunas na sequência). */
    async MDFE_DistribuicaoDFePorNSU(data: DFePorNSUMDFe) {
        return this.distribuir('MDFE_DistribuicaoDFePorNSU', data);
    }

    /** Obtém a instância do Environment (para acesso avançado). */
    getEnvironment(): Environment {
        return this.environment;
    }
}
