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
import { Environment, GerarConsulta, logger, NFE_SchemaValidate, resolverVersaoLeiauteNFSe, SaveFiles, SchemaValidateMethod, Utility, XmlBuilder } from '@nfewizard/shared';
import {
  DpsConsultaPorId,
  NFeWizardProps,
  NFSeAlteracaoBeneficioMunicipal,
  NFSeAlteracaoRetencoes,
  NFSeConfig,
  NFSeConsultaAliquota,
  NFSeConsultaBeneficio,
  NFSeConsultaConvenio,
  NFSeConsultaHistoricoAliquotas,
  NFSeConsultaPorChave,
  NFSeConsultaRegimesEspeciais,
  NFSeDistribuicaoPorNSU,
  NFSeEventoConsulta,
  NFSeEventoRequest,
  NFSeEventosPorChave,
  NFSe as NFSeType,
} from '@nfewizard/types';
import type { AxiosInstance } from 'axios';
import {
  NFSeAutorizacao,
  NFSeConsulta,
  NFSeDistribuicao,
  NFSeEventos,
  NFSeParametrosMunicipais,
} from '../operations/index.js';
import {
  NFSeAutorizacaoService,
  NFSeConsultaService,
  NFSeDistribuicaoService,
  NFSeEventosService,
  NFSeParametrosMunicipaisService,
} from '../services/index.js';

export default class NFSe {
  private environment: Environment;
  private axios!: AxiosInstance;
  private utility!: Utility;
  private xmlBuilder!: XmlBuilder;
  private saveFiles!: SaveFiles;
  private gerarConsulta!: GerarConsulta;
  private loadEnvironmentPromise: Promise<void>;

  constructor(config: NFSeConfig) {
    // Valida se a configuração obrigatória foi fornecida
    if (!config.nfse?.ambiente) {
      throw new Error('Configuração NFSe incompleta. Por favor, forneça "nfse.ambiente".');
    }

    // Environment é compartilhado com os pacotes NFe/NFCe e é tipado com a
    // chave "nfe" (comum a esses pacotes), enquanto o NFSeConfig expõe "nfse".
    // Mapeamos nfse -> nfe aqui para que o shared (que lê config.nfe.ambiente)
    // funcione sem exigir que o consumidor informe as duas chaves.
    // nfse.versao é a versão do leiaute (DPS/pedRegEvento). Qualquer outro valor (ex.: a versão do
    // aplicativo, como documentado antes) é ignorado e vale o padrão do ambiente.
    const versao = resolverVersaoLeiauteNFSe(config.nfse.versao, config.nfse.ambiente);
    if (config.nfse.versao !== undefined && config.nfse.versao !== '1.01' && config.nfse.versao !== '1.02') {
      logger.warn(`nfse.versao "${config.nfse.versao}" não é uma versão de leiaute NFS-e ('1.01' ou '1.02'); usando '${versao}'.`, { context: 'NFSe' });
    }

    const environmentConfig: NFeWizardProps = {
      ...(config as unknown as NFeWizardProps),
      nfse: {
        ...config.nfse,
        versao,
      },
      nfe: {
        ambiente: config.nfse.ambiente,
        versaoDF: versao,
      },
    } as NFeWizardProps;
    const environment = new Environment(environmentConfig);
    this.environment = environment;

    // Carrega o environment automaticamente
    this.loadEnvironmentPromise = (async () => {
      try {
        const { axios: axiosInstance } = await environment.loadEnvironment();
        this.axios = axiosInstance;
        this.utility = new Utility(environment);
        this.saveFiles = new SaveFiles(environment, this.utility);
        this.xmlBuilder = new XmlBuilder(environment);
        this.gerarConsulta = new GerarConsulta(environment, this.utility, this.xmlBuilder);
      } catch (error) {
        logger.error(``, error, { context: 'NFSE_LoadEnvironment' });
        throw new Error(`Erro ao inicializar a lib NFSe: ${error}`);
      }
    })();
  }

  private wrapErrorWithMethod(method: string, error: any): Error {
    const errorMessage = error instanceof Error && error.message ? error.message : String(error);
    const wrappedError = new Error(`${method}: ${errorMessage}`);

    if (error && typeof error === 'object') {
      // Não usar Object.assign(wrappedError, error): erros do axios trazem
      // `config`/`request`/`response`, que referenciam o https.Agent usado na
      // requisição TLS (certificado e chave privada do cliente). Copiamos só
      // os campos conhecidos e seguros para não vazar material criptográfico
      // nem estruturas circulares para quem serializar o erro (loggers, etc).
      if (typeof error.stack === 'string') {
        wrappedError.stack = error.stack;
      }

      if ('cause' in error) {
        (wrappedError as any).cause = (error as any).cause;
      }

      if ('nfseErrorDetail' in error) {
        (wrappedError as any).nfseErrorDetail = (error as any).nfseErrorDetail;
      }

      if ('code' in error) {
        (wrappedError as any).code = (error as any).code;
      }
    }

    return wrappedError;
  }

  /**
   * Autorização de NFSe
   */
  async Autorizacao(data: NFSeType) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeAutorizacaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeAutorizacao(service);
      const response = await operation.Exec(data);
      console.log('Retorno NFSE_Autorizacao');
      console.log(`   Chave de Acesso: ${response.response.chaveAcesso || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_Autorizacao' });
      throw this.wrapErrorWithMethod('NFSE_Autorizacao', error);
    }
  }

  /**
   * Consulta NFSe por chave de acesso
   */
  async Consulta(data: NFSeConsultaPorChave) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeConsultaService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeConsulta(service);
      const response = await operation.Exec(data);
      console.log('Retorno NFSE_Consulta');
      console.log(`   Chave de Acesso: ${response.chaveAcesso || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_Consulta' });
      throw this.wrapErrorWithMethod('NFSE_Consulta', error);
    }
  }

  /**
   * Consulta DPS por ID
   */
  async ConsultaDPS(data: DpsConsultaPorId) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeConsultaService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeConsulta(service);
      const response = await operation.ConsultaDPS(data);
      console.log('Retorno NFSE_ConsultaDPS');
      console.log(`   Chave de Acesso: ${response.chaveAcesso || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultaDPS' });
      throw this.wrapErrorWithMethod('NFSE_ConsultaDPS', error);
    }
  }

  /**
   * Registro de Eventos
   */
  async RegistrarEvento(data: NFSeEventoRequest) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeEventosService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeEventos(service);
      const response = await operation.RegistrarEvento(data);
      console.log('Retorno NFSE_RegistrarEvento');
      console.log(`   Processado com sucesso`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_RegistrarEvento' });
      throw this.wrapErrorWithMethod('NFSE_RegistrarEvento', error);
    }
  }

  /**
   * Consulta de Eventos
   */
  async ConsultarEvento(data: NFSeEventoConsulta) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeEventosService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeEventos(service);
      const response = await operation.ConsultarEvento(data);
      console.log('Retorno NFSE_ConsultarEvento');
      console.log(`   Processado com sucesso`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultarEvento' });
      throw this.wrapErrorWithMethod('NFSE_ConsultarEvento', error);
    }
  }

  /**
   * Distribuição por NSU
   */
  async DistribuicaoPorNSU(data: NFSeDistribuicaoPorNSU) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeDistribuicaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeDistribuicao(service);
      const response = await operation.DistribuicaoPorNSU(data);
      console.log('Retorno NFSE_DistribuicaoPorNSU');
      console.log(`   Status: ${response.StatusProcessamento || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_DistribuicaoPorNSU' });
      throw this.wrapErrorWithMethod('NFSE_DistribuicaoPorNSU', error);
    }
  }

  /**
   * Eventos por chave de acesso
   */
  async EventosPorChave(data: NFSeEventosPorChave) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeDistribuicaoService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeDistribuicao(service);
      const response = await operation.EventosPorChave(data);
      console.log('Retorno NFSE_EventosPorChave');
      console.log(`   Status: ${response.StatusProcessamento || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_EventosPorChave' });
      throw this.wrapErrorWithMethod('NFSE_EventosPorChave', error);
    }
  }

  /**
   * Consulta Alíquota
   */
  async ConsultarAliquota(data: NFSeConsultaAliquota) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.ConsultarAliquota(data);
      console.log('Retorno NFSE_ConsultarAliquota');
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultarAliquota' });
      throw this.wrapErrorWithMethod('NFSE_ConsultarAliquota', error);
    }
  }

  /**
   * Consulta Histórico de Alíquotas
   */
  async ConsultarHistoricoAliquotas(data: NFSeConsultaHistoricoAliquotas) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.ConsultarHistoricoAliquotas(data);
      console.log('Retorno NFSE_ConsultarHistoricoAliquotas');
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultarHistoricoAliquotas' });
      throw this.wrapErrorWithMethod('NFSE_ConsultarHistoricoAliquotas', error);
    }
  }

  /**
   * Consulta Benefício Municipal
   */
  async ConsultarBeneficio(data: NFSeConsultaBeneficio) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.ConsultarBeneficio(data);
      console.log('Retorno NFSE_ConsultarBeneficio');
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultarBeneficio' });
      throw this.wrapErrorWithMethod('NFSE_ConsultarBeneficio', error);
    }
  }

  /**
   * Consulta Convênio Municipal
   */
  async ConsultarConvenio(data: NFSeConsultaConvenio) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.ConsultarConvenio(data);
      console.log('Retorno NFSE_ConsultarConvenio');
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultarConvenio' });
      throw this.wrapErrorWithMethod('NFSE_ConsultarConvenio', error);
    }
  }

  /**
   * Consulta Regimes Especiais
   */
  async ConsultarRegimesEspeciais(data: NFSeConsultaRegimesEspeciais) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.ConsultarRegimesEspeciais(data);
      console.log('Retorno NFSE_ConsultarRegimesEspeciais');
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_ConsultarRegimesEspeciais' });
      throw this.wrapErrorWithMethod('NFSE_ConsultarRegimesEspeciais', error);
    }
  }

  /**
   * Alterar Benefício Municipal
   */
  async AlterarBeneficioMunicipal(data: NFSeAlteracaoBeneficioMunicipal) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.AlterarBeneficioMunicipal(data);
      console.log('Retorno NFSE_AlterarBeneficioMunicipal');
      console.log(`   Sucesso: ${response.sucesso}`);
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_AlterarBeneficioMunicipal' });
      throw this.wrapErrorWithMethod('NFSE_AlterarBeneficioMunicipal', error);
    }
  }

  /**
   * Alterar Retenções
   */
  async AlterarRetencoes(data: NFSeAlteracaoRetencoes) {
    await this.loadEnvironmentPromise;
    try {
      const service = new NFSeParametrosMunicipaisService(this.environment, this.utility, this.xmlBuilder, this.axios, this.saveFiles, this.gerarConsulta);
      const operation = new NFSeParametrosMunicipais(service);
      const response = await operation.AlterarRetencoes(data);
      console.log('Retorno NFSE_AlterarRetencoes');
      console.log(`   Sucesso: ${response.sucesso}`);
      console.log(`   Mensagem: ${response.mensagem || 'N/A'}`);
      console.log('===================================');
      return response;
    } catch (error: any) {
      logger.error(``, error, { context: 'NFSE_AlterarRetencoes' });
      throw this.wrapErrorWithMethod('NFSE_AlterarRetencoes', error);
    }
  }

  /**
   * Valida um XML contra o schema XSD do método fiscal informado.
   * O `environment` é injetado automaticamente a partir da configuração da lib.
   *
   * @param xml      - String XML a ser validada.
   * @param metodo   - Nome do método/operação fiscal (ex.: `'NFSeAutorizacao'`).
   * @param validator - Força um validador específico. Se omitido, usa
   *                    `lib.useForSchemaValidation` do config; caso não definido,
   *                    usa `'validateSchemaJsBased'` como padrão.
   */
  async NFSe_SchemaValidate(xml: string, metodo: SchemaValidateMethod, validator?: 'validateSchemaJsBased' | 'validateSchemaJavaBased') {
    await this.loadEnvironmentPromise;
    try {
      const response = await NFE_SchemaValidate(xml, metodo, { validator, environment: this.environment });

      console.log(response.report);
      console.table(response.tableRows);

      return response;
    } catch (error: any) {
      if (error && typeof error === 'object' && 'errors' in error && 'report' in error) {
        console.log(error.report);
        console.table(error.tableRows);
        logger.error('', { message: error.message, errors: error.errors }, { context: 'NFSe_SchemaValidate' });
        const err = new Error(`NFSe_SchemaValidate: ${error.message}`);
        (err as any).errors = error.errors;
        (err as any).report = error.report;
        (err as any).tableRows = error.tableRows;
        throw err;
      }
      logger.error('', error, { context: 'NFSe_SchemaValidate' });
      throw new Error(`NFSe_SchemaValidate: ${error?.message ?? error}`);
    }
  }
}
