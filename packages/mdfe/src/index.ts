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

/**
 * NFeWizard MDF-e - Manifesto Eletrônico de Documentos Fiscais (modelo 58)
 * @module @nfewizard/mdfe
 * @license GPL-3.0-or-later
 */

export { MDFEWizard } from './MDFEWizard.js';
export { MDFEWizard as default } from './MDFEWizard.js';

// Serviços e operações
export { MDFEAutorizacaoService } from './services/MDFEAutorizacao/MDFEAutorizacaoService.js';
export type { MDFeMontado } from './services/MDFEAutorizacao/MDFEAutorizacaoService.js';
export { MDFEStatusServicoService } from './services/MDFEStatusServico/MDFEStatusServicoService.js';
export { MDFEConsultaProtocoloService } from './services/MDFEConsultaProtocolo/MDFEConsultaProtocoloService.js';
export { MDFEConsultaNaoEncerradosService } from './services/MDFEConsultaNaoEncerrados/MDFEConsultaNaoEncerradosService.js';
export { MDFEDistribuicaoDFeService } from './services/MDFEDistribuicaoDFe/MDFEDistribuicaoDFeService.js';
export { MDFERecepcaoEventoService } from './services/MDFERecepcaoEvento/MDFERecepcaoEventoService.js';

// Utilitários (chave de acesso, QR Code, contingência)
export {
    calcularDVChaveMDFe, montarChaveMDFe, validarChaveMDFe, chaveMDFeValida, partesChaveMDFe,
} from './services/util/MDFeChaveAcesso.js';
export { gerarQrCodeMDFe } from './services/util/MDFeQrCode.js';
export { TP_EMIS, PRAZO_CONTINGENCIA_HORAS } from './services/util/MDFeContingencia.js';
export { MDFE_VERSAO } from './services/util/MDFeBaseService.js';

// Tipos
export type * from '@nfewizard/types/mdfe';
