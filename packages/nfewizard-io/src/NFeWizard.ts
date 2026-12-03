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
import {
    EventoNFe,
    ConsultaCadastroData,
    ConsultaNFe,
    NFe,
    InutilizacaoData,
    DFePorChaveNFe,
    DFePorUltimoNSU,
    DFePorNSU,
    Cancelamento,
    CienciaDaOperacao,
    ConfirmacaoDaOperacao,
    OperacaoNaoRealizada,
    CartaDeCorrecao,
    DesconhecimentoDaOperacao,
    EPEC,
    EmailParams,
    VinculacaoPagamento,
    AtualizacaoDataPrevisaoEntrega,
    CancelamentoEvento,
} from '@nfewizard/types/nfe';
import { NFeWizardServiceImpl, NFeWizardImpl, NFeWizardProps, SchemaValidateMethod } from '@nfewizard/types/shared';
import NFeWizardService from './nfe/services/NFeWizard/NFeWizardService.js';

export class NFeWizard implements NFeWizardImpl {
    private nfeWizardService: NFeWizardServiceImpl;

    constructor() {
        this.nfeWizardService = new NFeWizardService();
    }

    async NFE_LoadEnvironment({ config }: { config: NFeWizardProps }) {
        await this.nfeWizardService.NFE_LoadEnvironment({ config });
    }

    /**
     * Status Serviço
     */
    async NFE_ConsultaStatusServico() {
        return await this.nfeWizardService.NFE_ConsultaStatusServico();
    }

    /**
     * Consulta Protocolo
     */
    async NFE_ConsultaProtocolo(chave: string) {
        return this.nfeWizardService.NFE_ConsultaProtocolo(chave);
    }

    /**
     * Consulta Cadastro de Contribuintes do ICMS (por CNPJ, CPF ou IE)
     */
    async NFE_ConsultaCadastro(data: ConsultaCadastroData) {
        return this.nfeWizardService.NFE_ConsultaCadastro(data);
    }

    /**
     * Recepção de Eventos
     */
    async NFE_RecepcaoEvento(evento: EventoNFe) {
        return await this.nfeWizardService.NFE_RecepcaoEvento(evento);
    }
    async NFE_EventoPrevioDeEmissaoEmContingencia(evento: EPEC) {
        return await this.nfeWizardService.NFE_EventoPrevioDeEmissaoEmContingencia(evento);
    }
    async NFE_Cancelamento(evento: Cancelamento) {
        return await this.nfeWizardService.NFE_Cancelamento(evento);
    }
    async NFE_CienciaDaOperacao(evento: CienciaDaOperacao) {
        return await this.nfeWizardService.NFE_CienciaDaOperacao(evento);
    }
    async NFE_ConfirmacaoDaOperacao(evento: ConfirmacaoDaOperacao) {
        return await this.nfeWizardService.NFE_ConfirmacaoDaOperacao(evento);
    }
    async NFE_OperacaoNaoRealizada(evento: OperacaoNaoRealizada) {
        return await this.nfeWizardService.NFE_OperacaoNaoRealizada(evento);
    }
    async NFE_CartaDeCorrecao(evento: CartaDeCorrecao) {
        return await this.nfeWizardService.NFE_CartaDeCorrecao(evento);
    }
    async NFE_DesconhecimentoDaOperacao(evento: DesconhecimentoDaOperacao) {
        return await this.nfeWizardService.NFE_DesconhecimentoDaOperacao(evento);
    }
    async NFE_VinculacaoPagamento(evento: VinculacaoPagamento) {
        return await this.nfeWizardService.NFE_VinculacaoPagamento(evento);
    }
    async NFE_AtualizacaoDataPrevisaoEntrega(evento: AtualizacaoDataPrevisaoEntrega) {
        return await this.nfeWizardService.NFE_AtualizacaoDataPrevisaoEntrega(evento);
    }
    async NFE_CancelamentoEvento(evento: CancelamentoEvento) {
        return await this.nfeWizardService.NFE_CancelamentoEvento(evento);
    }

    /**
     * Distribuição DFe
     */
    async NFE_DistribuicaoDFe(data: ConsultaNFe) {
        return await this.nfeWizardService.NFE_DistribuicaoDFe(data);
    }
    async NFE_DistribuicaoDFePorUltNSU(data: DFePorUltimoNSU) {
        return await this.nfeWizardService.NFE_DistribuicaoDFePorUltNSU(data);
    }
    async NFE_DistribuicaoDFePorNSU(data: DFePorNSU) {
        return await this.nfeWizardService.NFE_DistribuicaoDFePorNSU(data);
    }
    async NFE_DistribuicaoDFePorChave(data: DFePorChaveNFe) {
        return await this.nfeWizardService.NFE_DistribuicaoDFePorChave(data);
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/cte diretamente
     * @example
     * import { CTEWizard } from '@nfewizard/cte';
     * const cteWizard = new CTEWizard();
     * await cteWizard.NFE_LoadEnvironment({ config });
     * await cteWizard.CTE_DistribuicaoDFe(data);
     */
    async CTE_DistribuicaoDFe(_data: any) {
        console.warn('\n╔═══════════════════════════════════════════════════════════════════╗');
        console.warn('║  ⚠️  MÉTODO MOVIDO - CTE_DistribuicaoDFe                         ║');
        console.warn('╠═══════════════════════════════════════════════════════════════════╣');
        console.warn('║  Este método foi movido para o pacote @nfewizard/cte            ║');
        console.warn('║                                                                   ║');
        console.warn('║  📦 Instalação:                                                  ║');
        console.warn('║     pnpm add @nfewizard/cte                                      ║');
        console.warn('║                                                                   ║');
        console.warn('║  📖 Exemplo de uso:                                              ║');
        console.warn('║     import CTeWizard from "@nfewizard/cte"                       ║');
        console.warn('║     const cte = new CTeWizard();                                 ║');
        console.warn('║     await cte.CTE_DistribuicaoDFe(data);                         ║');
        console.warn('╚═══════════════════════════════════════════════════════════════════╝\n');
        throw new Error('CTE_DistribuicaoDFe não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/cte');
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/cte diretamente
     * @example
     * import { CTEWizard } from '@nfewizard/cte';
     * const cteWizard = new CTEWizard();
     * await cteWizard.NFE_LoadEnvironment({ config });
     * await cteWizard.CTE_DistribuicaoDFePorUltNSU(data);
     */
    async CTE_DistribuicaoDFePorUltNSU(_data: any) {
        console.warn('\n╔═══════════════════════════════════════════════════════════════════╗');
        console.warn('║  ⚠️  MÉTODO MOVIDO - CTE_DistribuicaoDFePorUltNSU               ║');
        console.warn('╠═══════════════════════════════════════════════════════════════════╣');
        console.warn('║  Este método foi movido para o pacote @nfewizard/cte            ║');
        console.warn('║                                                                   ║');
        console.warn('║  📦 Instalação:                                                  ║');
        console.warn('║     pnpm add @nfewizard/cte                                      ║');
        console.warn('║                                                                   ║');
        console.warn('║  📖 Exemplo de uso:                                              ║');
        console.warn('║     import CTeWizard from "@nfewizard/cte"                       ║');
        console.warn('║     const cte = new CTeWizard();                                 ║');
        console.warn('║     await cte.CTE_DistribuicaoDFePorUltNSU(data);                ║');
        console.warn('╚═══════════════════════════════════════════════════════════════════╝\n');
        throw new Error('CTE_DistribuicaoDFePorUltNSU não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/cte');
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/cte diretamente
     * @example
     * import { CTEWizard } from '@nfewizard/cte';
     * const cteWizard = new CTEWizard();
     * await cteWizard.NFE_LoadEnvironment({ config });
     * await cteWizard.CTE_DistribuicaoDFePorNSU(data);
     */
    async CTE_DistribuicaoDFePorNSU(_data: any) {
        console.warn('\n╔═══════════════════════════════════════════════════════════════════╗');
        console.warn('║  ⚠️  MÉTODO MOVIDO - CTE_DistribuicaoDFePorNSU                  ║');
        console.warn('╠═══════════════════════════════════════════════════════════════════╣');
        console.warn('║  Este método foi movido para o pacote @nfewizard/cte            ║');
        console.warn('║                                                                   ║');
        console.warn('║  📦 Instalação:                                                  ║');
        console.warn('║     pnpm add @nfewizard/cte                                      ║');
        console.warn('║                                                                   ║');
        console.warn('║  📖 Exemplo de uso:                                              ║');
        console.warn('║     import CTeWizard from "@nfewizard/cte"                       ║');
        console.warn('║     const cte = new CTeWizard();                                 ║');
        console.warn('║     await cte.CTE_DistribuicaoDFePorNSU(data);                   ║');
        console.warn('╚═══════════════════════════════════════════════════════════════════╝\n');
        throw new Error('CTE_DistribuicaoDFePorNSU não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/cte');
    }

    /**
     * Autorização NFe
     */
    /**
     * Autoriza uma NFe.
     *
     * @param data Dados da NFe em JSON do padrão da lib (`NFe`) ou um XML
     * de envio (`enviNFe` / `NFe` solo) em string. Quando string, o XML é
     * convertido para JSON antes de seguir o fluxo normal.
     */
    async NFE_Autorizacao(data: NFe | string) {
        return await this.nfeWizardService.NFE_Autorizacao(data);
    }

    /**
     * Retransmite uma NFe emitida em contingência para obtenção de autorização.
     * Aceita apenas tpEmis 4 (EPEC), 5 (FS-DA) e 9 (Off-line, com tpImp 6).
     */
    async NFE_TransmitirContingencia(data: NFe | string) {
        return await this.nfeWizardService.NFE_TransmitirContingencia(data);
    }

    /**
     * Monta e assina o XML da NFe sem transmitir à SEFAZ.
     *
     * Usa a mesma montagem do `NFE_Autorizacao` (chave de acesso, cDV, hashCSRT,
     * nItem, CPF/CNPJ e assinatura), mas não valida o schema, não chama o
     * webservice e não grava arquivos. Serve para prévia do DANFE, validação com
     * `NFE_SchemaValidate`, gravação do XML antes do envio e contingência.
     *
     * Para transmitir depois, passe o `xmlEnviNFe` retornado para `NFE_Autorizacao`
     * ou `NFE_TransmitirContingencia`: a chave de acesso é preservada.
     *
     * @param data Mesmo contrato de `NFE_Autorizacao`: dados da NFe em JSON do
     * padrão da lib (`NFe`) ou um XML de envio (`enviNFe` / `NFe` solo) em string.
     * @returns `xmlEnviNFe` com o envelope completo e `nfes` com a chave de acesso
     * (`chNFe`) e o XML assinado (`xmlAssinado`) de cada NF-e do lote.
     */
    async NFE_GerarXml(data: NFe | string) {
        return await this.nfeWizardService.NFE_GerarXml(data);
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
        return await this.nfeWizardService.NFE_SchemaValidate(xml, metodo, validator);
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/nfce diretamente
     * @example
     * import { NFCEWizard } from '@nfewizard/nfce';
     * const nfceWizard = new NFCEWizard();
     * await nfceWizard.NFE_LoadEnvironment({ config });
     * await nfceWizard.NFCE_Autorizacao(data);
     */
    async NFCE_Autorizacao(_data: any) {
        console.warn('\n╔═══════════════════════════════════════════════════════════════════╗');
        console.warn('║  ⚠️  MÉTODO MOVIDO - NFCE_Autorizacao                           ║');
        console.warn('╠═══════════════════════════════════════════════════════════════════╣');
        console.warn('║  Este método foi movido para o pacote @nfewizard/nfce           ║');
        console.warn('║                                                                   ║');
        console.warn('║  📦 Instalação:                                                  ║');
        console.warn('║     pnpm add @nfewizard/nfce                                     ║');
        console.warn('║                                                                   ║');
        console.warn('║  📖 Exemplo de uso:                                              ║');
        console.warn('║     import NFCeWizard from "@nfewizard/nfce"                     ║');
        console.warn('║     const nfce = new NFCeWizard();                               ║');
        console.warn('║     await nfce.NFCE_Autorizacao(data);                           ║');
        console.warn('╚═══════════════════════════════════════════════════════════════════╝\n');
        throw new Error('NFCE_Autorizacao não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/nfce');
    }

    /**
     * Inutilização
     */
    async NFE_Inutilizacao(data: InutilizacaoData) {
        return await this.nfeWizardService.NFE_Inutilizacao(data);
    }


    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/danfe diretamente
     * @example
     * import { NFeGerarDanfe } from '@nfewizard/danfe';
     * const danfe = new NFeGerarDanfe(data);
     * await danfe.generatePDF();
     */
    async NFE_GerarDanfe(_data: any) {
        console.warn('\n╔═══════════════════════════════════════════════════════════════════╗');
        console.warn('║  ⚠️  MÉTODO MOVIDO - NFE_GerarDanfe                             ║');
        console.warn('╠═══════════════════════════════════════════════════════════════════╣');
        console.warn('║  Este método foi movido para o pacote @nfewizard/danfe          ║');
        console.warn('║                                                                   ║');
        console.warn('║  📦 Instalação:                                                  ║');
        console.warn('║     pnpm add @nfewizard/danfe                                    ║');
        console.warn('║                                                                   ║');
        console.warn('║  📖 Exemplo de uso:                                              ║');
        console.warn('║     import { NFeGerarDanfe } from "@nfewizard/danfe"             ║');
        console.warn('║     const danfe = new NFeGerarDanfe(data);                       ║');
        console.warn('║     await danfe.generatePDF();                                   ║');
        console.warn('╚═══════════════════════════════════════════════════════════════════╝\n');
        throw new Error('NFE_GerarDanfe não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/danfe');
    }

    /**
     * @deprecated A partir da v1.0.0, use o pacote @nfewizard/danfe diretamente
     * @example
     * import { NFCeGerarDanfe } from '@nfewizard/danfe';
     * const danfe = new NFCeGerarDanfe(data);
     * await danfe.generatePDF();
     */
    async NFCE_GerarDanfe(_data: any) {
        console.warn('\n╔═══════════════════════════════════════════════════════════════════╗');
        console.warn('║  ⚠️  MÉTODO MOVIDO - NFCE_GerarDanfe                            ║');
        console.warn('╠═══════════════════════════════════════════════════════════════════╣');
        console.warn('║  Este método foi movido para o pacote @nfewizard/danfe          ║');
        console.warn('║                                                                   ║');
        console.warn('║  📦 Instalação:                                                  ║');
        console.warn('║     pnpm add @nfewizard/danfe                                    ║');
        console.warn('║                                                                   ║');
        console.warn('║  📖 Exemplo de uso:                                              ║');
        console.warn('║     import { NFCeGerarDanfe } from "@nfewizard/danfe"            ║');
        console.warn('║     const danfe = new NFCeGerarDanfe(data);                      ║');
        console.warn('║     await danfe.generatePDF();                                   ║');
        console.warn('╚═══════════════════════════════════════════════════════════════════╝\n');
        throw new Error('NFCE_GerarDanfe não está mais disponível no nfewizard-io v1.0.0+. Use @nfewizard/danfe');
    }

    /**
     * Método para envio de e-mail
     * @param {EmailParams} mailParams - Mensagem de texto (aceita html)
     */
    NFE_EnviaEmail(mailParams: EmailParams) {
        return this.nfeWizardService.NFE_EnviaEmail(mailParams);
    }
}

export default NFeWizard;