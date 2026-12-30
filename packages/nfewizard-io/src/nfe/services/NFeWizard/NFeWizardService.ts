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

import { XmlBuilder } from '@nfewizard/shared';
import { Utility } from '@nfewizard/shared';
import { NFeWizardServiceImpl } from '@nfewizard/types/shared';
import { GerarConsulta } from '@nfewizard/shared';
import { SaveFiles } from '@nfewizard/shared';
import { Environment } from '@nfewizard/shared';
import { NFE_SchemaValidate, SchemaValidateMethod } from '@nfewizard/shared';
import { AxiosInstance } from 'axios';
import { NFEStatusServicoService } from '../NFEStatusServico/NFEStatusServicoService.js';
import { NFEConsultaProtocolo } from '../../operations/NFEConsultaProtocolo/NFEconsultaProtocolo.js';
import { NFEEpec } from '../../operations/NFERecepcaoEvento/NFEEpec.js';
import { NFECancelamento } from '../../operations/NFERecepcaoEvento/NFECancelamento.js';
import { NFECienciaDaOperacao } from '../../operations/NFERecepcaoEvento/NFECienciaDaOperacao.js';
import { NFEConfirmacaoDaOperacao } from '../../operations/NFERecepcaoEvento/NFEConfirmacaoDaOperacao.js';
import { NFEOperacaoNaoRealizada } from '../../operations/NFERecepcaoEvento/NFEOperacaoNaoRealizada.js';
import { MailController } from '../../../MailAdapter.js';
import { NFEDistribuicaoDFe } from '../../operations/NFEDistribuicaoDFe/NFEDistribuicaoDFe.js';
import { NFEDistribuicaoDFePorChave } from '../../operations/NFEDistribuicaoDFe/NFEDistribuicaoDFePorChave.js';
import { NFEDistribuicaoDFePorNSU } from '../../operations/NFEDistribuicaoDFe/NFEDistribuicaoDFePorNSU.js';
import { NFEDistribuicaoDFePorUltNSU } from '../../operations/NFEDistribuicaoDFe/NFEDistribuicaoDFePorUltNSU.js';
// CTe imports
import { NFEInutilizacao } from '../../operations/NFEInutilizacao/NFEInutilizacao.js';
import { NFECartaDeCorrecao } from '../../operations/NFERecepcaoEvento/NFECartaDeCorrecao.js';
import { NFEDesconhecimentoDaOperacao } from '../../operations/NFERecepcaoEvento/NFEDesconhecimentoDaOperacao.js';
import { NFEVinculacaoPagamento } from '../../operations/NFERecepcaoEvento/NFEVinculacaoPagamento.js';
import { NFEAtualizacaoDataPrevisaoEntrega } from '../../operations/NFERecepcaoEvento/NFEAtualizacaoDataPrevisaoEntrega.js';
import { NFECancelamentoEvento } from '../../operations/NFERecepcaoEvento/NFECancelamentoEvento.js';
import { NFEApropriacaoCreditoCBSDevolucao } from '../../operations/NFERecepcaoEvento/NFEApropriacaoCreditoCBSDevolucao.js';
import { NFEAceiteCreditoNotaDebito } from '../../operations/NFERecepcaoEvento/NFEAceiteCreditoNotaDebito.js';
import { NFEApresentacaoDesembaracoAreaIncentivada } from '../../operations/NFERecepcaoEvento/NFEApresentacaoDesembaracoAreaIncentivada.js';
import { NFEConclusaoDesembaracoAreaIncentivada } from '../../operations/NFERecepcaoEvento/NFEConclusaoDesembaracoAreaIncentivada.js';
import { NFEAutorizacaoService } from '../NFEAutorizacao/NFEAutorizacaoService.js';
import {
    Cancelamento,
    CancelamentoEvento,
    CartaDeCorrecao,
    CienciaDaOperacao,
    ConfirmacaoDaOperacao,
    ConsultaCadastroData,
    ConsultaNFe,
    DesconhecimentoDaOperacao,
    DFePorChaveNFe,
    DFePorNSU,
    DFePorUltimoNSU,
    EmailParams,
    EPEC,
    EventoNFe,
    InutilizacaoData,
    NFe,
    OperacaoNaoRealizada,
    VinculacaoPagamento,
    AtualizacaoDataPrevisaoEntrega,
    ApropriacaoCreditoCBSDevolucao,
    AceiteCreditoNotaDebito,
    ApresentacaoDesembaracoAreaIncentivada,
    ConclusaoDesembaracoAreaIncentivada
} from '@nfewizard/types/nfe';
import { NFeWizardProps } from '@nfewizard/types/shared';
import { NFEconsultaProtocoloService } from '../NFEConsultaProtocolo/NFEconsultaProtocoloService.js';
import { NFEConsultaCadastroService } from '../NFEConsultaCadastro/NFEConsultaCadastroService.js';
import { NFEConsultaCadastro } from '../../operations/NFEConsultaCadastro/NFEConsultaCadastro.js';
import { NFEStatusServico } from '../../operations/NFEStatusServico/NFEStatusServico.js';
import { NFERecepcaoEvento } from '../../operations/NFERecepcaoEvento/NFERecepcaoEvento.js';
import { NFERecepcaoEventoService } from '../NFERecepcaoEvento/NFERecepcaoEventoService.js';
import { NFECancelamentoService } from '../NFERecepcaoEvento/NFECancelamentoService.js';
import { NFECartaDeCorrecaoService } from '../NFERecepcaoEvento/NFECartaDeCorrecaoService.js';
import { NFECienciaDaOperacaoService } from '../NFERecepcaoEvento/NFECienciaDaOperacaoService.js';
import { NFEDesconhecimentoDaOperacaoService } from '../NFERecepcaoEvento/NFEDesconhecimentoDaOperacaoService.js';
import { NFEEpecService } from '../NFERecepcaoEvento/NFEEpecService.js';
import { NFEOperacaoNaoRealizadaService } from '../NFERecepcaoEvento/NFEOperacaoNaoRealizadaService.js';
import { NFEVinculacaoPagamentoService } from '../NFERecepcaoEvento/NFEVinculacaoPagamentoService.js';
import { NFEAtualizacaoDataPrevisaoEntregaService } from '../NFERecepcaoEvento/NFEAtualizacaoDataPrevisaoEntregaService.js';
import { NFECancelamentoEventoService } from '../NFERecepcaoEvento/NFECancelamentoEventoService.js';
import { NFEApropriacaoCreditoCBSDevolucaoService } from '../NFERecepcaoEvento/NFEApropriacaoCreditoCBSDevolucaoService.js';
import { NFEAceiteCreditoNotaDebitoService } from '../NFERecepcaoEvento/NFEAceiteCreditoNotaDebitoService.js';
import { NFEApresentacaoDesembaracoAreaIncentivadaService } from '../NFERecepcaoEvento/NFEApresentacaoDesembaracoAreaIncentivadaService.js';
import { NFEConclusaoDesembaracoAreaIncentivadaService } from '../NFERecepcaoEvento/NFEConclusaoDesembaracoAreaIncentivadaService.js';
import { NFEAutorizacao } from '../../operations/NFEAutorizacao/NFEAutorizacao.js';
import { NFEDistribuicaoDFeService } from '../NFEDistribuicaoDFe/NFEDistribuicaoDFeService.js';
import { NFEDistribuicaoDFePorUltNSUService } from '../NFEDistribuicaoDFe/NFEDistribuicaoDFePorUltNSU.js';
import { NFEDistribuicaoDFePorNSUService } from '../NFEDistribuicaoDFe/NFEDistribuicaoDFePorNSU.js';
import { NFEDistribuicaoDFePorChaveService } from '../NFEDistribuicaoDFe/NFEDistribuicaoDFePorChave.js';
import { NFEInutilizacaoService } from '../NFEInutilizacao/NFEInutilizacaoService.js';
import { logger } from '@nfewizard/shared';

class NFeWizardService implements NFeWizardServiceImpl {
    private config: NFeWizardProps = {} as NFeWizardProps;
    private environment: Environment = {} as Environment;
    private utility: Utility = {} as Utility;
    private xmlBuilder: XmlBuilder = {} as XmlBuilder;
    private axios: AxiosInstance = {} as AxiosInstance;
    private saveFiles: SaveFiles = {} as SaveFiles;
    private gerarConsulta: GerarConsulta = {} as GerarConsulta;

    constructor() {
        if (new.target) {
            return new Proxy(this, {
                get(target: NFeWizardService, prop: string | symbol, receiver: any): any {
                    const origMethod: any = target[prop as keyof typeof target];
                    if (typeof origMethod === 'function') {
                        return async function (...args: any[]): Promise<any> {
                            if (prop === 'NFE_LoadEnvironment') {
                                return origMethod.apply(target, args);
                            }
                            // Lógica de validação antes de cada método
                            await target.validateEnvironment(prop as string);
                            // Chama o método original
                            return origMethod.apply(target, args);
                        };
                    }
                    return Reflect.get(target, prop, receiver);
                }
            });
        }
    }

    async NFE_LoadEnvironment({ config }: { config: NFeWizardProps }) {
        try {
            this.config = config;
            // Carrega Ambiente
            this.environment = new Environment(this.config);
            const { axios } = await this.environment.loadEnvironment();
            this.axios = axios;

            // Inicia método de Utilitários
            this.utility = new Utility(this.environment)
            this.saveFiles = new SaveFiles(this.environment, this.utility);

            // Inicia método de geração de XML
            this.xmlBuilder = new XmlBuilder(this.environment)
            this.gerarConsulta = new GerarConsulta(this.environment, this.utility, this.xmlBuilder);

            // console.log('===================================');
            // console.log('Biblioteca Inicializada com Sucesso');
            // console.log('===================================');

        } catch (error) {
            logger.error(``, error, { context: 'NFE_LoadEnvironment', });
            throw new Error(`Erro ao inicializar a lib: ${error}`)
        }
    }

    /**
     * Status Serviço
     */
    async NFE_ConsultaStatusServico() {
        try {
            const nfeStatusServicoService = new NFEStatusServicoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeStatusServico = new NFEStatusServico(nfeStatusServicoService);

            const response = await nfeStatusServico.Exec();

            console.log('Retorno NFE_ConsultaStatusServico');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ConsultaStatusServico', });
            throw new Error(`NFE_ConsultaStatusServico: ${error.message}`)
        }
    }

    /**
     * Consulta Protocolo
     */
    async NFE_ConsultaProtocolo(chave: string) {
        try {
            const nfeConsultaProtocoloService = new NFEconsultaProtocoloService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeConsultaProtocolo = new NFEConsultaProtocolo(nfeConsultaProtocoloService);

            const response = await nfeConsultaProtocolo.Exec(chave);

            console.log('Retorno NFE_ConsultaProtocolo');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ConsultaProtocolo', });
            throw new Error(`NFE_ConsultaProtocolo: ${error.message}`)
        }
    }

    /**
     * Consulta Cadastro de Contribuintes (CNPJ/CPF/IE)
     */
    async NFE_ConsultaCadastro(data: ConsultaCadastroData) {
        try {
            const nfeConsultaCadastroService = new NFEConsultaCadastroService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeConsultaCadastro = new NFEConsultaCadastro(nfeConsultaCadastroService);

            const response = await nfeConsultaCadastro.Exec(data);

            console.log('Retorno NFE_ConsultaCadastro');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ConsultaCadastro', });
            throw new Error(`NFE_ConsultaCadastro: ${error.message}`)
        }
    }

    /**
     * Recepção de Eventos
     */
    async NFE_RecepcaoEvento(evento: EventoNFe) {
        try {
            const nfeRecepcaoEventoService = new NFERecepcaoEventoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeRecepcaoEvento = new NFERecepcaoEvento(nfeRecepcaoEventoService);
            const response = await nfeRecepcaoEvento.Exec(evento);

            console.log('Retorno NFE_RecepcaoEvento');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_RecepcaoEvento', });
            throw new Error(`NFE_RecepcaoEvento: ${error.message}`)
        }
    }
    async NFE_EventoPrevioDeEmissaoEmContingencia(evento: EPEC) {
        try {
            const nfeEpecService = new NFEEpecService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeEpec = new NFEEpec(nfeEpecService);
            const response = await nfeEpec.Exec(evento);

            console.log('Retorno NFEEpec');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_EventoPrevioDeEmissaoEmContingencia', });
            throw new Error(`NFEEpec: ${error.message}`)
        }
    }
    async NFE_Cancelamento(evento: Cancelamento) {
        try {
            const nfeCancelamentoService = new NFECancelamentoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeCancelamento = new NFECancelamento(nfeCancelamentoService);
            const response = await nfeCancelamento.Exec(evento);

            console.log('Retorno NFE_Cancelamento');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_Cancelamento', });
            throw new Error(`NFE_Cancelamento: ${error.message}`)
        }
    }
    async NFE_CienciaDaOperacao(evento: CienciaDaOperacao) {
        try {
            const nfeCienciaDaOperacaoService = new NFECienciaDaOperacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeCienciaDaOperacao = new NFECienciaDaOperacao(nfeCienciaDaOperacaoService);
            const response = await nfeCienciaDaOperacao.Exec(evento);

            console.log('Retorno NFE_CienciaDaOperacao');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_CienciaDaOperacao', });
            throw new Error(`NFE_CienciaDaOperacao: ${error.message}`)
        }
    }
    async NFE_ConfirmacaoDaOperacao(evento: ConfirmacaoDaOperacao) {
        try {
            const nfeConfirmacaoDaOperacaoService = new NFECienciaDaOperacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeConfirmacaoDaOperacao = new NFEConfirmacaoDaOperacao(nfeConfirmacaoDaOperacaoService);
            const response = await nfeConfirmacaoDaOperacao.Exec(evento);

            console.log('Retorno NFE_ConfirmacaoDaOperacao');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ConfirmacaoDaOperacao', });
            throw new Error(`NFE_ConfirmacaoDaOperacao: ${error.message}`)
        }
    }
    async NFE_OperacaoNaoRealizada(evento: OperacaoNaoRealizada) {
        try {
            const nfeOperacaoNaoRealizadaService = new NFEOperacaoNaoRealizadaService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeOperacaoNaoRealizada = new NFEOperacaoNaoRealizada(nfeOperacaoNaoRealizadaService);
            const response = await nfeOperacaoNaoRealizada.Exec(evento);

            console.log('Retorno NFE_OperacaoNaoRealizada');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_OperacaoNaoRealizada', });
            throw new Error(`NFE_OperacaoNaoRealizada: ${error.message}`)
        }
    }
    async NFE_CartaDeCorrecao(evento: CartaDeCorrecao) {
        try {
            const nfeCartaDeCorrecaoService = new NFECartaDeCorrecaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeCartaDeCorrecao = new NFECartaDeCorrecao(nfeCartaDeCorrecaoService);
            const response = await nfeCartaDeCorrecao.Exec(evento);

            console.log('Retorno NFE_CartaDeCorrecao');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_CartaDeCorrecao', });
            throw new Error(`NFE_CartaDeCorrecao: ${error.message}`)
        }
    }
    async NFE_DesconhecimentoDaOperacao(evento: DesconhecimentoDaOperacao) {
        try {
            const nfeDesconhecimentoDaOperacaoService = new NFEDesconhecimentoDaOperacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeDesconhecimentoDaOperacao = new NFEDesconhecimentoDaOperacao(nfeDesconhecimentoDaOperacaoService);
            const response = await nfeDesconhecimentoDaOperacao.Exec(evento);

            console.log('Retorno NFE_DesconhecimentoDaOperacao');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_DesconhecimentoDaOperacao', });
            throw new Error(`NFE_DesconhecimentoDaOperacao: ${error.message}`)
        }
    }
    async NFE_VinculacaoPagamento(evento: VinculacaoPagamento) {
        try {
            const nfeVinculacaoPagamentoService = new NFEVinculacaoPagamentoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeVinculacaoPagamento = new NFEVinculacaoPagamento(nfeVinculacaoPagamentoService);
            const response = await nfeVinculacaoPagamento.Exec(evento);

            console.log('Retorno NFE_VinculacaoPagamento');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_VinculacaoPagamento', });
            throw new Error(`NFE_VinculacaoPagamento: ${error.message}`)
        }
    }
    async NFE_AtualizacaoDataPrevisaoEntrega(evento: AtualizacaoDataPrevisaoEntrega) {
        try {
            const nfeAtualizacaoDataPrevisaoEntregaService = new NFEAtualizacaoDataPrevisaoEntregaService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeAtualizacaoDataPrevisaoEntrega = new NFEAtualizacaoDataPrevisaoEntrega(nfeAtualizacaoDataPrevisaoEntregaService);
            const response = await nfeAtualizacaoDataPrevisaoEntrega.Exec(evento);

            console.log('Retorno NFE_AtualizacaoDataPrevisaoEntrega');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_AtualizacaoDataPrevisaoEntrega', });
            throw new Error(`NFE_AtualizacaoDataPrevisaoEntrega: ${error.message}`)
        }
    }
    async NFE_CancelamentoEvento(evento: CancelamentoEvento) {
        try {
            const nfeCancelamentoEventoService = new NFECancelamentoEventoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeCancelamentoEvento = new NFECancelamentoEvento(nfeCancelamentoEventoService);
            const response = await nfeCancelamentoEvento.Exec(evento);

            console.log('Retorno NFE_CancelamentoEvento');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_CancelamentoEvento', });
            throw new Error(`NFE_CancelamentoEvento: ${error.message}`)
        }
    }

    async NFE_ApropriacaoCreditoCBSDevolucao(evento: ApropriacaoCreditoCBSDevolucao) {
        try {
            const nfeApropriacaoCreditoCBSDevolucaoService = new NFEApropriacaoCreditoCBSDevolucaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeApropriacaoCreditoCBSDevolucao = new NFEApropriacaoCreditoCBSDevolucao(nfeApropriacaoCreditoCBSDevolucaoService);
            const response = await nfeApropriacaoCreditoCBSDevolucao.Exec(evento);

            console.log('Retorno NFE_ApropriacaoCreditoCBSDevolucao');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ApropriacaoCreditoCBSDevolucao', });
            throw new Error(`NFE_ApropriacaoCreditoCBSDevolucao: ${error.message}`)
        }
    }
    async NFE_AceiteCreditoNotaDebito(evento: AceiteCreditoNotaDebito) {
        try {
            const nfeAceiteCreditoNotaDebitoService = new NFEAceiteCreditoNotaDebitoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeAceiteCreditoNotaDebito = new NFEAceiteCreditoNotaDebito(nfeAceiteCreditoNotaDebitoService);
            const response = await nfeAceiteCreditoNotaDebito.Exec(evento);

            console.log('Retorno NFE_AceiteCreditoNotaDebito');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_AceiteCreditoNotaDebito', });
            throw new Error(`NFE_AceiteCreditoNotaDebito: ${error.message}`)
        }
    }
    async NFE_ApresentacaoDesembaracoAreaIncentivada(evento: ApresentacaoDesembaracoAreaIncentivada) {
        try {
            const nfeApresentacaoDesembaracoAreaIncentivadaService = new NFEApresentacaoDesembaracoAreaIncentivadaService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeApresentacaoDesembaracoAreaIncentivada = new NFEApresentacaoDesembaracoAreaIncentivada(nfeApresentacaoDesembaracoAreaIncentivadaService);
            const response = await nfeApresentacaoDesembaracoAreaIncentivada.Exec(evento);

            console.log('Retorno NFE_ApresentacaoDesembaracoAreaIncentivada');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ApresentacaoDesembaracoAreaIncentivada', });
            throw new Error(`NFE_ApresentacaoDesembaracoAreaIncentivada: ${error.message}`)
        }
    }
    async NFE_ConclusaoDesembaracoAreaIncentivada(evento: ConclusaoDesembaracoAreaIncentivada) {
        try {
            const nfeConclusaoDesembaracoAreaIncentivadaService = new NFEConclusaoDesembaracoAreaIncentivadaService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const nfeConclusaoDesembaracoAreaIncentivada = new NFEConclusaoDesembaracoAreaIncentivada(nfeConclusaoDesembaracoAreaIncentivadaService);
            const response = await nfeConclusaoDesembaracoAreaIncentivada.Exec(evento);

            console.log('Retorno NFE_ConclusaoDesembaracoAreaIncentivada');
            console.table(response.xMotivos);
            console.log('===================================');

            return response.response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_ConclusaoDesembaracoAreaIncentivada', });
            throw new Error(`NFE_ConclusaoDesembaracoAreaIncentivada: ${error.message}`)
        }
    }
    /**
     * Distribuição DFe
     */
    async NFE_DistribuicaoDFe(data: ConsultaNFe) {
        try {
            const distribuicaoDFeService = new NFEDistribuicaoDFeService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const distribuicaoDFe = new NFEDistribuicaoDFe(distribuicaoDFeService);
            const response = await distribuicaoDFe.Exec(data);

            console.log('Retorno NFE_DistribuicaoDFe');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response.data
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_DistribuicaoDFe', });
            throw new Error(`NFE_DistribuicaoDFe: ${error.message}`)
        }
    }
    async NFE_DistribuicaoDFePorUltNSU(data: DFePorUltimoNSU) {
        try {
            const distribuicaoDFeService = new NFEDistribuicaoDFePorUltNSUService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const distribuicaoDFe = new NFEDistribuicaoDFePorUltNSU(distribuicaoDFeService);
            const response = await distribuicaoDFe.Exec(data);

            console.log('Retorno NFE_DistribuicaoDFePorUltNSU');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response.data
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_DistribuicaoDFePorUltNSU', });
            throw new Error(`NFE_DistribuicaoDFePorUltNSU: ${error.message}`)
        }
    }
    async NFE_DistribuicaoDFePorNSU(data: DFePorNSU) {
        try {
            const distribuicaoDFeService = new NFEDistribuicaoDFePorNSUService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const distribuicaoDFe = new NFEDistribuicaoDFePorNSU(distribuicaoDFeService);
            const response = await distribuicaoDFe.Exec(data);

            console.log('Retorno NFE_DistribuicaoDFePorNSU');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response.data
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_DistribuicaoDFePorNSU', });
            throw new Error(`NFE_DistribuicaoDFePorNSU: ${error.message}`)
        }
    }
    async NFE_DistribuicaoDFePorChave(data: DFePorChaveNFe) {
        try {
            const distribuicaoDFeService = new NFEDistribuicaoDFePorChaveService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const distribuicaoDFe = new NFEDistribuicaoDFePorChave(distribuicaoDFeService);
            const response = await distribuicaoDFe.Exec(data);

            console.log('Retorno NFE_DistribuicaoDFePorChave');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response.data
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_DistribuicaoDFePorChave', });
            throw new Error(`NFE_DistribuicaoDFePorChave: ${error.message}`)
        }
    }

    /**
     * Autorização
     */
    async NFE_Autorizacao(data: NFe | string) {
        try {
            const autorizacaoService = new NFEAutorizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const autorizacao = new NFEAutorizacao(autorizacaoService);
            const response = await autorizacao.Exec(data);

            console.log('Retorno NFE_Autorizacao');
            console.table(response.xMotivo);
            console.log('===================================');

            return response.xmls
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_Autorizacao', });
            throw new Error(`NFE_Autorizacao: ${error.message}`)
        }
    }

    /**
     * Retransmite uma NFe emitida em contingência para obter autorização.
     * Regras: tpEmis permitido apenas 4 (EPEC) ou 5 (FS-DA).
     */
    async NFE_TransmitirContingencia(data: NFe | string) {
        try {
            const autorizacaoService = new NFEAutorizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const autorizacao = new NFEAutorizacao(autorizacaoService);
            const response = await autorizacao.ExecTransmitirContingencia(data);

            console.log('Retorno NFE_TransmitirContingencia');
            console.table(response.xMotivo);
            console.log('===================================');

            return response.xmls
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_TransmitirContingencia', });
            throw new Error(`NFE_TransmitirContingencia: ${error.message}`)
        }
    }

    /**
     * Monta e assina o XML da NFe sem transmitir à SEFAZ.
     * Não valida o schema XSD, não chama o webservice e não grava arquivos.
     */
    async NFE_GerarXml(data: NFe | string) {
        try {
            const autorizacaoService = new NFEAutorizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const autorizacao = new NFEAutorizacao(autorizacaoService);
            const response = await autorizacao.ExecGerarXml(data);

            console.log('Retorno NFE_GerarXml');
            console.table(response.nfes, ['chNFe']);
            console.log('===================================');

            return response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_GerarXml', });
            throw new Error(`NFE_GerarXml: ${error.message}`)
        }
    }

    /**
     * Inutilização
     */
    async NFE_Inutilizacao(data: InutilizacaoData) {
        try {
            const inutilizacaoService = new NFEInutilizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
            const inutilizacao = new NFEInutilizacao(inutilizacaoService);
            const response = await inutilizacao.Exec(data);

            console.log('Retorno NFE_Inutilizacao');
            console.log(`   ${response.xMotivo}`);
            console.log('===================================');

            return response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_Inutilizacao', });
            throw new Error(`NFE_Inutilizacao: ${error.message}`)
        }
    }

    /**
     * Valida um XML contra o schema XSD do método fiscal informado.
     * O `environment` é injetado automaticamente a partir da configuração da lib.
     *
     * @param xml      - String XML a ser validada.
     * @param metodo   - Nome do método/operação fiscal (ex.: `'NFeAutorizacao'`).
     * @param validator - Força um validador específico. Se omitido, usa
     *                    `lib.useForSchemaValidation` do config; caso não definido,
     *                    usa `'validateSchemaJsBased'` como padrão.
     */
    async NFE_SchemaValidate(xml: string, metodo: SchemaValidateMethod, validator?: 'validateSchemaJsBased' | 'validateSchemaJavaBased') {
        try {
            const response = await NFE_SchemaValidate(xml, metodo, { validator, environment: this.environment });

            console.log(response.report);
            console.table(response.tableRows);

            return response;
        } catch (error: any) {
            // Quando o erro vem do próprio NFE_SchemaValidate, é um SchemaValidationResult enriquecido.
            if (error && typeof error === 'object' && 'errors' in error && 'report' in error) {
                console.log(error.report);
                console.table(error.tableRows);
                logger.error('', { message: error.message, errors: error.errors }, { context: 'NFE_SchemaValidate' });
                const err = new Error(`NFE_SchemaValidate: ${error.message}`);
                (err as any).errors = error.errors;
                (err as any).report = error.report;
                (err as any).tableRows = error.tableRows;
                throw err;
            }
            logger.error('', error, { context: 'NFE_SchemaValidate' });
            throw new Error(`NFE_SchemaValidate: ${error?.message ?? error}`);
        }
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/danfe
     */
    async NFE_GerarDanfe(_data: any) {
        console.warn('⚠️  AVISO: NFE_GerarDanfe foi movido para o pacote @nfewizard/danfe');
        console.warn('📦 Instale: pnpm add @nfewizard/danfe');
        console.warn('📖 Use: import { NFEGerarDanfe } from "@nfewizard/danfe"');
        throw new Error('NFE_GerarDanfe não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/danfe');
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/danfe
     */
    async NFCE_GerarDanfe(_data: any) {
        console.warn('⚠️  AVISO: NFCE_GerarDanfe foi movido para o pacote @nfewizard/danfe');
        console.warn('📦 Instale: pnpm add @nfewizard/danfe');
        console.warn('📖 Use: import { NFCEGerarDanfe } from "@nfewizard/danfe"');
        throw new Error('NFCE_GerarDanfe não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/danfe');
    }

    /**
     * Método para envio de e-mail
     * @param {EmailParams} mailParams - Mensagem de texto (aceita html)
     */
    NFE_EnviaEmail(mailParams: EmailParams) {
        try {
            const mailController = new MailController(this.environment);
            const response = mailController.sendEmail(mailParams);

            console.log('Retorno NFE_EnviaEmail');
            console.log('E-mail enviado com sucesso.');
            console.log('===================================');

            return response
        } catch (error: any) {
            logger.error(``, error, { context: 'NFE_EnviaEmail', });
            throw new Error(`NFE_EnviaEmail: ${error.message}`)
        }
    }

    /**
     * Validação de ambiente
     */
    private async validateEnvironment(prop: string): Promise<void> {
        if (!this.environment.isLoaded) {
            throw new Error(`Ambiente não carregado. Por favor, carregue o ambiente utilizando o método "NFE_LoadEnvironment({ sua_configuracao })" antes de chamar o método ${prop}.`);
        }
    }
}

export default NFeWizardService;
